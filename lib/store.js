// 共享 Redis 存储层：零依赖最小 RESP 客户端 + redis-context 数据读写。
// 数据格式与 redis-context MCP 一致：
//   <prefix>:e:<namespace>:<key>  Hash
//   <prefix>:ns:<namespace>       Set
//   <prefix>:namespaces           Set
import net from 'node:net'

export class StoreError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'StoreError'
    this.code = code
  }
}

class RedisReplyError extends Error {}

function parseRedisUrl(raw) {
  try {
    const u = new URL(raw)
    return {
      host: u.hostname || '127.0.0.1',
      port: Number(u.port) || 6379,
      username: u.username ? decodeURIComponent(u.username) : '',
      password: u.password ? decodeURIComponent(u.password) : '',
      db: u.pathname && u.pathname.length > 1 ? Number(u.pathname.slice(1)) || 0 : 0,
    }
  } catch {
    return { host: '127.0.0.1', port: 6379, username: '', password: '', db: 0 }
  }
}

function encodeCommand(args) {
  let out = `*${args.length}\r\n`
  for (const arg of args) {
    const s = String(arg)
    out += `$${Buffer.byteLength(s, 'utf8')}\r\n${s}\r\n`
  }
  return out
}

function parseReply(buf, off) {
  if (off >= buf.length) return null
  const type = buf[off]
  const lineEnd = buf.indexOf('\r\n', off)
  if (lineEnd === -1) return null
  const line = buf.toString('utf8', off + 1, lineEnd)
  if (type === 43) return { value: line, next: lineEnd + 2 } // +
  if (type === 45) return { value: new RedisReplyError(line), next: lineEnd + 2 } // -
  if (type === 58) return { value: Number(line), next: lineEnd + 2 } // :
  if (type === 36) { // $
    const len = Number(line)
    if (len === -1) return { value: null, next: lineEnd + 2 }
    const start = lineEnd + 2
    const end = start + len
    if (buf.length < end + 2) return null
    return { value: buf.toString('utf8', start, end), next: end + 2 }
  }
  if (type === 42) { // *
    const count = Number(line)
    if (count === -1) return { value: null, next: lineEnd + 2 }
    let cur = lineEnd + 2
    const arr = []
    for (let i = 0; i < count; i += 1) {
      const r = parseReply(buf, cur)
      if (!r) return null
      arr.push(r.value)
      cur = r.next
    }
    return { value: arr, next: cur }
  }
  throw new Error('Redis 返回了无法识别的数据')
}

function execRedis(redisUrl, commands) {
  return new Promise((resolve, reject) => {
    const target = parseRedisUrl(redisUrl)
    const socket = net.createConnection({ host: target.host, port: target.port })
    const all = []
    if (target.password) all.push(target.username ? ['AUTH', target.username, target.password] : ['AUTH', target.password])
    if (target.db > 0) all.push(['SELECT', String(target.db)])
    all.push(...commands)
    const offset = all.length - commands.length
    let buffer = Buffer.alloc(0)
    let settled = false
    const timer = setTimeout(() => finish(new Error('连接 Redis 超时')), 4000)
    function finish(err, value) {
      if (settled) return
      settled = true
      clearTimeout(timer)
      try { socket.destroy() } catch {}
      if (err) reject(err)
      else resolve(value)
    }
    socket.on('error', (err) => finish(new Error(`连接 Redis 失败：${err?.message || err}`)))
    socket.on('close', () => { if (!settled) finish(new Error('Redis 连接已关闭')) })
    socket.on('connect', () => {
      try {
        socket.write(all.map(encodeCommand).join(''))
      } catch (err) {
        finish(err)
      }
    })
    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk])
      try {
        let cur = 0
        const replies = []
        while (replies.length < all.length) {
          const r = parseReply(buffer, cur)
          if (!r) break
          replies.push(r.value)
          cur = r.next
        }
        if (replies.length === all.length) {
          const result = replies.slice(offset)
          const err = result.find((x) => x instanceof RedisReplyError)
          if (err) finish(new Error(`Redis 操作失败：${err.message}`))
          else finish(null, result)
        }
      } catch (err) {
        finish(err)
      }
    })
  })
}

function parseEntry(flat, ttl) {
  if (!Array.isArray(flat) || flat.length === 0) return null
  const obj = {}
  for (let i = 0; i + 1 < flat.length; i += 2) obj[String(flat[i])] = flat[i + 1]
  if (!obj.key && !obj.namespace && !obj.content) return null
  let tags = []
  try {
    const parsed = JSON.parse(obj.tags || '[]')
    if (Array.isArray(parsed)) tags = parsed.filter((t) => typeof t === 'string')
  } catch {}
  return {
    namespace: obj.namespace || '',
    key: obj.key || '',
    content: obj.content || '',
    tags,
    importance: Number(obj.importance) || 3,
    createdAt: obj.createdAt || null,
    updatedAt: obj.updatedAt || null,
    ttlSeconds: typeof ttl === 'number' ? ttl : -1,
  }
}

export function createStore(config) {
  const redisUrl = config.redisUrl
  const prefix = config.prefix
  const enc = (v) => encodeURIComponent(String(v))
  const entryKey = (ns, key) => `${prefix}:e:${enc(ns)}:${enc(key)}`
  const nsKey = (ns) => `${prefix}:ns:${enc(ns)}`
  const namespacesKey = `${prefix}:namespaces`
  const exec = (commands) => execRedis(redisUrl, commands)

  async function loadEntry(namespace, key) {
    const replies = await exec([
      ['HGETALL', entryKey(namespace, key)],
      ['TTL', entryKey(namespace, key)],
    ])
    return parseEntry(replies[0], replies[1])
  }

  async function loadAll() {
    const [nsRaw] = await exec([['SMEMBERS', namespacesKey]])
    const namespaces = Array.isArray(nsRaw) ? nsRaw.filter((x) => typeof x === 'string') : []
    const entries = []
    const liveNamespaces = []
    for (const ns of namespaces.sort()) {
      const [keysRaw] = await exec([['SMEMBERS', nsKey(ns)]])
      const keys = Array.isArray(keysRaw) ? keysRaw.filter((x) => typeof x === 'string') : []
      if (keys.length === 0) {
        await exec([['SREM', namespacesKey, ns]])
        continue
      }
      const commands = []
      for (const k of keys) {
        commands.push(['HGETALL', entryKey(ns, k)])
        commands.push(['TTL', entryKey(ns, k)])
      }
      const replies = await exec(commands)
      let alive = 0
      for (let i = 0; i < keys.length; i += 1) {
        const entry = parseEntry(replies[i * 2], replies[i * 2 + 1])
        if (entry) {
          entries.push(entry)
          alive += 1
        }
      }
      if (alive > 0) liveNamespaces.push(ns)
    }
    return { entries, namespaces: liveNamespaces }
  }

  /**
   * 保存记录。
   * - originalNamespace/originalKey 同时给出 = 编辑（可改名/移动分区）。
   * - ttlSeconds: undefined = 编辑时保留原 TTL / 新建不过期；null 或 0 = 永久；正数 = 过期秒数。
   * - overwrite: true 时允许覆盖已存在的同名记录。
   */
  async function saveEntry(params) {
    const {
      namespace, key, content, tags = [], importance = 3,
      ttlSeconds, originalNamespace, originalKey, overwrite = false,
    } = params
    const isEdit = Boolean(originalNamespace && originalKey)
    const isRename = isEdit && (originalNamespace !== namespace || originalKey !== key)
    const targetKey = entryKey(namespace, key)
    const now = new Date().toISOString()
    let createdAt = now
    let oldTtl = -1
    let wasExisting = false

    if (isEdit) {
      const old = await loadEntry(originalNamespace, originalKey)
      if (!old) throw new StoreError('not_found', '要编辑的记录已不存在，请刷新后重试')
      wasExisting = true
      createdAt = old.createdAt || now
      oldTtl = old.ttlSeconds
    } else {
      const existing = await loadEntry(namespace, key)
      if (existing) {
        if (!overwrite) throw new StoreError('already_exists', '相同 namespace + key 的记录已存在')
        wasExisting = true
        createdAt = existing.createdAt || now
        oldTtl = existing.ttlSeconds
      }
    }
    if (isRename && !overwrite) {
      const conflict = await loadEntry(namespace, key)
      if (conflict) throw new StoreError('already_exists', '目标 namespace + key 已存在')
    }

    const commands = [
      [
        'HSET', targetKey,
        'namespace', namespace,
        'key', key,
        'content', content,
        'tags', JSON.stringify(tags),
        'importance', String(importance),
        'createdAt', createdAt,
        'updatedAt', now,
      ],
    ]
    if (ttlSeconds === null || ttlSeconds === 0) {
      commands.push(['PERSIST', targetKey])
    } else if (typeof ttlSeconds === 'number' && ttlSeconds > 0) {
      commands.push(['EXPIRE', targetKey, String(ttlSeconds)])
    } else if (isRename && oldTtl > 0) {
      commands.push(['EXPIRE', targetKey, String(oldTtl)])
    }
    commands.push(['SADD', nsKey(namespace), key])
    commands.push(['SADD', namespacesKey, namespace])
    if (isRename) {
      commands.push(['DEL', entryKey(originalNamespace, originalKey)])
      commands.push(['SREM', nsKey(originalNamespace), originalKey])
    }
    await exec(commands)
    if (isRename) {
      const [left] = await exec([['SCARD', nsKey(originalNamespace)]])
      if (!left) await exec([['SREM', namespacesKey, originalNamespace]])
    }

    let effectiveTtl = -1
    if (ttlSeconds === null || ttlSeconds === 0) effectiveTtl = -1
    else if (typeof ttlSeconds === 'number' && ttlSeconds > 0) effectiveTtl = ttlSeconds
    else if (isRename && oldTtl > 0) effectiveTtl = oldTtl
    else if (wasExisting && oldTtl > 0) effectiveTtl = oldTtl

    return {
      saved: true,
      created: !wasExisting,
      replaced: wasExisting,
      renamed: isRename,
      entry: {
        namespace,
        key,
        content,
        tags,
        importance: Number(importance) || 3,
        createdAt,
        updatedAt: now,
        ttlSeconds: effectiveTtl,
      },
    }
  }

  async function deleteEntry(namespace, key) {
    const [removed] = await exec([
      ['DEL', entryKey(namespace, key)],
      ['SREM', nsKey(namespace), key],
    ])
    const [left] = await exec([['SCARD', nsKey(namespace)]])
    if (!left) await exec([['SREM', namespacesKey, namespace]])
    return { deleted: removed > 0, namespace, key }
  }

  async function ping() {
    try {
      const [reply] = await exec([['PING']])
      return reply === 'PONG'
    } catch {
      return false
    }
  }

  return { redisUrl, prefix, loadEntry, loadAll, saveEntry, deleteEntry, ping }
}
