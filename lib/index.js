// dsh-redis-context：一个插件包同时提供
//   1) DSH Web UI 的「Redis 记忆」管理面板（Cordis 客户端 + 宿主 HTTP 路由）
//   2) dsh-go 手机 App 的原生侧边栏 / 面板（ctx.dshGo）
// 数据格式与 redis-context MCP 一致（默认前缀 dshctx），Redis 访问由 ./store.js 共享。
import { createStore, StoreError } from './store.js'
import { provisionRedis } from './provision.js'

export const name = 'dsh-redis-context'
export const inject = []

const MAX_CONTENT = 20000
const MAX_TTL = 31536000
const MAX_ENTRIES = 2000
const NATIVE_CONTENT_LIMIT = 2000
const DISPLAY_CONTENT_LIMIT = 6000
const LIST_LIMIT = 40
const GRID_LIMIT = 12
const PANEL_ID = 'redis-memory'

const RUNTIME = { store: null, config: null, ready: Promise.resolve({ ok: true }) }

/* ------------------------------------------------------------------ */
/* Web 宿主：校验、配置与 HTTP 处理                                     */
/* ------------------------------------------------------------------ */

class AppError extends Error {
  constructor(code, message, status = 200) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.status = status
  }
}

function jsonResponse(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { 'cache-control': 'no-store' },
  })
}

function ok(value) {
  return jsonResponse({ ok: true, value })
}

function fail(code, message, status = 200) {
  return jsonResponse({ ok: false, error: { code, message } }, status)
}

function resolveConfig(config) {
  const source = config && typeof config === 'object' ? config : {}
  return {
    redisUrl: String(
      source.redisUrl || process.env.DSH_REDIS_URL || process.env.REDIS_URL || 'redis://127.0.0.1:6379',
    ),
    prefix: String(source.prefix || process.env.DSH_REDIS_PREFIX || process.env.REDIS_PREFIX || 'dshctx'),
    defaultNamespace: String(
      source.defaultNamespace || process.env.DSH_CONTEXT_NAMESPACE || 'global',
    ).trim() || 'global',
  }
}

function publicRedisUrl(raw) {
  try {
    const url = new URL(raw)
    if (url.username || url.password) {
      url.username = ''
      url.password = ''
    }
    return url.toString()
  } catch {
    return raw
  }
}

function validateNamespace(value, defaultNamespace) {
  const namespace = String(value ?? defaultNamespace ?? '').trim()
  if (!namespace) throw new AppError('invalid_namespace', 'namespace 不能为空')
  if (namespace.length > 64) throw new AppError('invalid_namespace', 'namespace 最长 64 个字符')
  return namespace
}

function validateKey(value) {
  const key = String(value ?? '').trim()
  if (!key) throw new AppError('invalid_key', 'key 不能为空')
  if (key.length > 128) throw new AppError('invalid_key', 'key 最长 128 个字符')
  return key
}

function validateContent(value) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError('invalid_content', '正文不能为空')
  }
  if (value.length > MAX_CONTENT) {
    throw new AppError('invalid_content', `正文最长 ${MAX_CONTENT} 个字符`)
  }
  return value
}

function validateTags(value) {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) throw new AppError('invalid_tags', 'tags 必须是字符串数组')
  const tags = []
  for (const raw of value) {
    if (typeof raw !== 'string') throw new AppError('invalid_tags', 'tags 必须是字符串数组')
    const tag = raw.trim()
    if (!tag) continue
    if (tag.length > 32) throw new AppError('invalid_tags', '单个标签最长 32 个字符')
    if (!tags.includes(tag)) tags.push(tag)
  }
  if (tags.length > 20) throw new AppError('invalid_tags', '标签最多 20 个')
  return tags
}

function validateImportance(value) {
  if (value === undefined || value === null || value === '') return 3
  const importance = Number(value)
  if (!Number.isInteger(importance) || importance < 1 || importance > 5) {
    throw new AppError('invalid_importance', '重要度必须是 1 到 5 的整数')
  }
  return importance
}

function validateTtl(value) {
  if (value === undefined) return undefined
  if (value === null || value === '' || value === 0) return null
  const ttl = Number(value)
  if (!Number.isInteger(ttl) || ttl < 1 || ttl > MAX_TTL) {
    throw new AppError('invalid_ttl', `TTL 必须是 1 到 ${MAX_TTL} 秒的整数`)
  }
  return ttl
}

async function readJson(request) {
  const text = await request.text()
  if (!text.trim()) return {}
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new AppError('bad_request', '请求体不是合法 JSON')
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new AppError('bad_request', '请求体必须是 JSON 对象')
  }
  return data
}

function sortByUpdatedDesc(a, b) {
  return String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')) || a.key.localeCompare(b.key)
}

function buildOverview(rawEntries, namespaces, config) {
  const total = rawEntries.length
  const sorted = [...rawEntries].sort(sortByUpdatedDesc)
  const entries = sorted.slice(0, MAX_ENTRIES).map((entry) => ({
    ...entry,
    ttlSeconds: entry.ttlSeconds > 0 ? entry.ttlSeconds : null,
  }))
  return {
    entries,
    total,
    truncated: total > entries.length,
    namespaces,
    fetchedAt: new Date().toISOString(),
    redis: {
      url: publicRedisUrl(config.redisUrl),
      prefix: config.prefix,
      defaultNamespace: config.defaultNamespace,
    },
  }
}

async function handleOverview(request, context) {
  const ready = await context.ready
  if (!ready.ok && ready.reason) throw new Error(ready.reason)
  const data = await context.store.loadAll()
  return ok(buildOverview(data.entries, data.namespaces, context.config))
}

async function handleSave(request, context) {
  const ready = await context.ready
  if (!ready.ok && ready.reason) throw new Error(ready.reason)
  const body = await readJson(request)
  const namespace = validateNamespace(body.namespace, context.config.defaultNamespace)
  const key = validateKey(body.key)
  const content = validateContent(body.content)
  const tags = validateTags(body.tags)
  const importance = validateImportance(body.importance)
  const ttlSeconds = validateTtl(body.ttlSeconds)

  const hasOriginalNamespace = body.originalNamespace !== undefined && body.originalNamespace !== null && body.originalNamespace !== ''
  const hasOriginalKey = body.originalKey !== undefined && body.originalKey !== null && body.originalKey !== ''
  if (hasOriginalNamespace !== hasOriginalKey) {
    throw new AppError('bad_request', 'originalNamespace 与 originalKey 必须同时提供')
  }
  const originalNamespace = hasOriginalNamespace
    ? validateNamespace(body.originalNamespace, context.config.defaultNamespace)
    : undefined
  const originalKey = hasOriginalKey ? validateKey(body.originalKey) : undefined

  try {
    const saved = await context.store.saveEntry({
      namespace,
      key,
      content,
      tags,
      importance,
      ttlSeconds,
      originalNamespace,
      originalKey,
      overwrite: body.overwrite === true,
    })
    saved.entry.ttlSeconds = saved.entry.ttlSeconds > 0 ? saved.entry.ttlSeconds : null
    return ok(saved)
  } catch (error) {
    if (error instanceof StoreError) throw new AppError(error.code, error.message)
    throw error
  }
}

async function handleDelete(request, context) {
  const ready = await context.ready
  if (!ready.ok && ready.reason) throw new Error(ready.reason)
  const body = await readJson(request)
  const namespace = validateNamespace(body.namespace, context.config.defaultNamespace)
  const key = validateKey(body.key)
  const result = await context.store.deleteEntry(namespace, key)
  return ok(result)
}

function errorResponse(error) {
  if (error instanceof AppError) {
    return fail(error.code, error.message, error.status)
  }
  if (error instanceof StoreError) {
    return fail(error.code, error.message)
  }
  return fail('redis/unavailable', error?.message || String(error))
}

/* ------------------------------------------------------------------ */
/* 状态与格式化                                                        */
/* ------------------------------------------------------------------ */

const states = new Map()

function defaultFilter() {
  return { query: '', namespace: '', sort: 'updated' }
}

function getState(scope) {
  const key = scope?.sessionId || 'global'
  let state = states.get(key)
  if (!state) {
    state = {
      mode: 'list',
      filter: defaultFilter(),
      selected: null,
      form: null,
    }
    states.set(key, state)
  }
  return state
}

function relTime(iso) {
  if (!iso) return '未知时间'
  const time = new Date(iso).getTime()
  if (Number.isNaN(time)) return String(iso)
  const diff = Date.now() - time
  if (diff < 60000) return '刚刚'
  const minutes = Math.floor(diff / 60000)
  if (minutes < 60) return `${minutes} 分钟前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} 小时前`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} 天前`
  const d = new Date(time)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function absTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleString('zh-CN', { hour12: false })
}

function ttlText(ttl) {
  if (ttl === -1) return '永久'
  if (ttl === -2) return '已过期'
  if (typeof ttl !== 'number' || ttl <= 0) return '已过期'
  const days = Math.floor(ttl / 86400)
  const hours = Math.floor((ttl % 86400) / 3600)
  const minutes = Math.floor((ttl % 3600) / 60)
  if (days > 0) return `${days} 天${hours > 0 ? ` ${hours} 小时` : ''}`
  if (hours > 0) return `${hours} 小时${minutes > 0 ? ` ${minutes} 分` : ''}`
  if (minutes > 0) return `${minutes} 分钟`
  return `${ttl} 秒`
}

function splitTags(text) {
  const seen = new Set()
  const tags = []
  for (const raw of String(text || '').split(/[,，\n]/)) {
    const tag = raw.trim()
    if (!tag || seen.has(tag)) continue
    seen.add(tag)
    tags.push(tag)
  }
  return tags
}

function cleanNamespace(v) {
  const s = String(v ?? '').trim()
  if (!s || s.length > 64) return null
  return s
}

function cleanKey(v) {
  const s = String(v ?? '').trim()
  if (!s || s.length > 128) return null
  return s
}

function clip(s, max) {
  const str = String(s || '')
  return str.length > max ? `${str.slice(0, max - 1)}…` : str
}

function formValues(event) {
  const value = event?.value
  let raw = {}
  if (value && typeof value === 'object') {
    if (value.values && typeof value.values === 'object' && !Array.isArray(value.values)) raw = value.values
    else if (value.bind && 'value' in value) raw = { [value.bind]: value.value }
    else raw = value
  }
  const out = {}
  for (const [k, v] of Object.entries(raw)) {
    const key = String(k).startsWith('data.') ? String(k).slice(5) : String(k)
    out[key] = v
  }
  return out
}

function argValue(event) {
  const v = event?.value
  if (v && typeof v === 'object') {
    if (v.args && typeof v.args === 'object') return v.args
    return v
  }
  return {}
}

/* ------------------------------------------------------------------ */
/* 视图                                                                */
/* ------------------------------------------------------------------ */

/** 生成一张紧凑卡片（约 1/3 屏宽）。 */
function gridCard(e) {
  const preview = String(e.content || '').replace(/\s+/g, ' ').trim()
  return {
    type: 'stack',
    style: { card: 'outlined', padding: 'S', gap: 'S' },
    children: [
      { type: 'text', text: clip(e.key, 30), style: { size: 'body', weight: 'semibold', maxLines: 1 } },
      { type: 'text', text: preview ? clip(preview, 34) : '（空正文）', tone: 'muted', style: { size: 'caption', maxLines: 1 } },
      { type: 'text', text: clip(`${e.namespace} · ${relTime(e.updatedAt)}`, 30), tone: 'muted', style: { size: 'caption', maxLines: 1 } },
      { type: 'text', text: `重要${e.importance} · ${ttlText(e.ttlSeconds)}`, tone: 'muted', style: { size: 'caption', maxLines: 1 } },
      { type: 'actions', items: [{ label: '查看', action: { id: 'open', args: { ns: e.namespace, key: e.key } }, icon: 'document' }] },
    ],
  }
}

/** 静态三列宫格视图：view 函数每次被调用时重新读取 Redis，按 3 列拆成多个 row。 */
async function listView(scope) {
  const state = getState(scope)
  const filter = state.filter
  let rows = []
  let note = '正在读取 Redis…'
  try {
    const { entries, namespaces } = await RUNTIME.store.loadAll()
    const query = String(filter.query || '').trim().toLowerCase()
    const list = entries.filter((e) => {
      if (!query) return true
      return (
        e.key.toLowerCase().includes(query) ||
        e.content.toLowerCase().includes(query) ||
        e.namespace.toLowerCase().includes(query) ||
        e.tags.some((t) => t.toLowerCase().includes(query))
      )
    })
    const sort = filter.sort || 'updated'
    list.sort((a, b) => {
      if (sort === 'importance') return b.importance - a.importance || String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
      if (sort === 'key') return a.key.localeCompare(b.key)
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')) || a.key.localeCompare(b.key)
    })
    const cards = list.slice(0, GRID_LIMIT).map(gridCard)
    for (let i = 0; i < cards.length; i += 3) {
      rows.push({ type: 'row', style: { columns: 'equal', gap: 'S' }, children: cards.slice(i, i + 3) })
    }
    const ttlCount = entries.filter((e) => e.ttlSeconds > 0).length
    note = `共 ${entries.length} 条 · ${namespaces.length} 分区 · ${ttlCount} TTL${list.length > cards.length ? ` · 仅列前 ${GRID_LIMIT} 条` : ''}`
  } catch (err) {
    note = `Redis 读取失败：${clip(err?.message || err, 90)}`
  }
  return {
    v: 2,
    type: 'stack',
    title: 'Redis 记忆',
    accent: 'app',
    children: [
      {
        type: 'form',
        submit: 'search',
        submitLabel: '筛选',
        children: [
          {
            type: 'textField',
            label: '搜索 key / 正文 / 标签 / 分区',
            bind: 'data.filter.query',
            placeholder: '输入关键词，留空显示全部',
            maxLength: 100,
          },
        ],
      },
      {
        type: 'actions',
        items: [
          { label: '刷新', action: 'refresh', icon: 'refresh' },
          { label: '新建', action: 'new', icon: 'add' },
        ],
      },
      { type: 'text', text: note, tone: 'muted', style: { size: 'caption', maxLines: 1 } },
      ...rows,
    ],
  }
}

function detailView(mode) {
  const children = [
    { type: 'text', text: { $: 'data.title' }, style: { size: 'title', weight: 'semibold' } },
    { type: 'text', text: { $: 'data.subtitle' }, tone: 'muted', style: { size: 'caption' } },
    { type: 'keyValue', items: { $: 'data.meta' } },
    { type: 'text', text: '正文', style: { size: 'subtitle', weight: 'medium' } },
    { type: 'codeBlock', code: { $: 'data.content' }, language: 'text' },
    { type: 'callout', text: { $: 'data.notice' }, tone: 'info' },
    {
      type: 'actions',
      items: [
        { label: '返回', action: 'back', icon: 'reply' },
        { label: '复制正文', action: 'copy', icon: 'copy' },
        { label: '编辑', action: 'edit', icon: 'edit' },
        { label: '删除', action: 'deleteAsk', icon: 'delete' },
      ],
    },
  ]
  if (mode === 'confirm') {
    children.push({ type: 'confirm', id: 'confirmDelete', confirmLabel: '确认删除', cancelLabel: '取消' })
  }
  return { v: 2, type: 'stack', title: '记录详情', accent: 'app', children }
}

function editView(mode) {
  const creating = mode === 'create'
  return {
    v: 2,
    type: 'stack',
    title: creating ? '新建记录' : '编辑记录',
    accent: 'app',
    children: [
      {
        type: 'callout',
        text: '修改分区或 key 会移动记录；TTL 填 0 表示永久。正文最多 2000 字。',
        tone: 'info',
      },
      {
        type: 'form',
        submit: 'save',
        submitLabel: creating ? '创建记录' : '保存修改',
        children: [
          { type: 'textField', label: '分区 namespace', bind: 'data.form.namespace', required: true, maxLength: 64 },
          { type: 'textField', label: 'Key', bind: 'data.form.key', required: true, maxLength: 128 },
          {
            type: 'textField',
            label: '正文（最多 2000 字）',
            bind: 'data.form.content',
            required: true,
            multiline: true,
            maxLines: 8,
            maxLength: NATIVE_CONTENT_LIMIT,
          },
          { type: 'textField', label: '标签（逗号分隔）', bind: 'data.form.tags', maxLength: 600, placeholder: 'project, todo' },
          {
            type: 'select',
            label: '重要度',
            bind: 'data.form.importance',
            options: [
              { label: '1 · 很低', value: '1' },
              { label: '2 · 低', value: '2' },
              { label: '3 · 普通', value: '3' },
              { label: '4 · 高', value: '4' },
              { label: '5 · 核心', value: '5' },
            ],
          },
          { type: 'number', label: 'TTL 秒（0 = 永久）', bind: 'data.form.ttlSeconds', min: 0, max: MAX_TTL, step: 1 },
        ],
      },
      {
        type: 'actions',
        items: [{ label: '取消', action: 'cancel', icon: 'reply' }],
      },
    ],
  }
}

/* ------------------------------------------------------------------ */
/* 数据函数                                                            */
/* ------------------------------------------------------------------ */

const feeds = new Map() // stateKey -> Set<emit>

function stateKeyOf(scope) {
  return scope?.sessionId || 'global'
}

function addFeed(scope, emit) {
  const key = stateKeyOf(scope)
  let set = feeds.get(key)
  if (!set) {
    set = new Set()
    feeds.set(key, set)
  }
  set.add(emit)
  return () => {
    set.delete(emit)
    if (set.size === 0) feeds.delete(key)
  }
}

async function computeList(scope) {
  const state = getState(scope)
  const filter = state.filter
  try {
    const ready = await RUNTIME.ready
    if (!ready.ok && ready.reason) throw new Error(ready.reason)
    const { entries, namespaces } = await RUNTIME.store.loadAll()
    const query = String(filter.query || '').trim().toLowerCase()
    const nsFilter = String(filter.namespace || '').trim()
    let list = entries.filter((e) => {
      if (nsFilter && e.namespace !== nsFilter) return false
      if (!query) return true
      return (
        e.key.toLowerCase().includes(query) ||
        e.content.toLowerCase().includes(query) ||
        e.namespace.toLowerCase().includes(query) ||
        e.tags.some((t) => t.toLowerCase().includes(query))
      )
    })
    const sort = filter.sort || 'updated'
    list.sort((a, b) => {
      if (sort === 'importance') {
        return b.importance - a.importance || String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
      }
      if (sort === 'key') return a.key.localeCompare(b.key)
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')) || a.key.localeCompare(b.key)
    })
    const ttlCount = entries.filter((e) => e.ttlSeconds > 0).length
    const cards = list.slice(0, GRID_LIMIT).map((e) => {
      const preview = e.content.replace(/\s+/g, ' ').trim()
      const tags = e.tags.length ? `#${e.tags.slice(0, 3).join(' #')}` : '无标签'
      return {
        type: 'stack',
        style: { card: 'outlined', padding: 'S', gap: 'S' },
        children: [
          { type: 'text', text: clip(e.key, 42), style: { size: 'body', weight: 'semibold', maxLines: 2 } },
          { type: 'text', text: preview ? clip(preview, 36) : '（空正文）', tone: 'muted', style: { size: 'caption', maxLines: 1 } },
          { type: 'text', text: clip(tags, 28), tone: 'muted', style: { size: 'caption', maxLines: 1 } },
          {
            type: 'text',
            text: clip(`${e.namespace} · ${relTime(e.updatedAt)} · 重要${e.importance} · ${ttlText(e.ttlSeconds)}`, 42),
            tone: 'muted',
            style: { size: 'caption', maxLines: 1 },
          },
          { type: 'actions', items: [{ label: '查看', action: { id: 'open', args: { ns: e.namespace, key: e.key } }, icon: 'document' }] },
        ],
      }
    })
    const host = RUNTIME.config.redisUrl.replace(/^rediss?:\/\//, '')
    return {
      filter: { query: String(filter.query || ''), namespace: nsFilter, sort },
      cards,
      note: `共 ${entries.length} 条 · ${namespaces.length} 分区 · ${ttlCount} TTL · ${clip(host, 24)} · ${RUNTIME.config.prefix}:*${list.length > cards.length ? ` · 仅列前 ${GRID_LIMIT} 条` : ''}`,
    }
  } catch (err) {
    return {
      filter: { query: String(filter.query || ''), namespace: String(filter.namespace || ''), sort: filter.sort || 'updated' },
      cards: [],
      note: `Redis 读取失败：${clip(err?.message || err, 100)}`,
    }
  }
}

async function computeDetail(scope) {
  const state = getState(scope)
  try {
    const ready = await RUNTIME.ready
    if (!ready.ok && ready.reason) throw new Error(ready.reason)
    const selected = state.selected
    const entry = selected ? await RUNTIME.store.loadEntry(selected.ns, selected.key) : null
    if (!entry) {
      return {
        title: '记录不存在',
        subtitle: selected ? `${selected.ns} / ${selected.key}` : '',
        meta: [['状态', '可能已删除或已过期']],
        content: '记录不存在或已过期。',
        notice: '返回列表刷新后再试。',
      }
    }
    const content = entry.content.length > DISPLAY_CONTENT_LIMIT
      ? `${entry.content.slice(0, DISPLAY_CONTENT_LIMIT)}…`
      : entry.content
    return {
      title: entry.key,
      subtitle: `${entry.namespace} · 更新于 ${relTime(entry.updatedAt)}`,
      meta: [
        ['分区', entry.namespace],
        ['重要度', `${entry.importance} / 5`],
        ['TTL', ttlText(entry.ttlSeconds)],
        ['标签', entry.tags.length ? entry.tags.join('、') : '无'],
        ['创建时间', absTime(entry.createdAt)],
        ['更新时间', absTime(entry.updatedAt)],
      ],
      content,
      notice: entry.content.length > DISPLAY_CONTENT_LIMIT
        ? `正文共 ${entry.content.length} 字，仅显示前 ${DISPLAY_CONTENT_LIMIT} 字；完整内容请在网页版查看。`
        : `共 ${entry.content.length} 字`,
    }
  } catch (err) {
    return {
      title: '读取失败',
      subtitle: '',
      meta: [],
      content: clip(err?.message || err, 500),
      notice: '请确认 Redis 连接正常。',
    }
  }
}

function computeForm(scope) {
  const state = getState(scope)
  const form = state.form || {}
  return {
    form: {
      namespace: String(form.namespace || 'global'),
      key: String(form.key || ''),
      content: String(form.content || ''),
      tags: String(form.tags || ''),
      importance: String(form.importance || '3'),
      ttlSeconds: Number.isFinite(Number(form.ttlSeconds)) ? Number(form.ttlSeconds) : 0,
    },
  }
}

async function computeCurrent(scope) {
  const state = getState(scope)
  if (state.mode === 'detail' || state.mode === 'confirm') return computeDetail(scope)
  if (state.mode === 'edit' || state.mode === 'create') return computeForm(scope)
  return computeList(scope)
}

/** 把当前状态对应的最新数据推给该会话所有在线面板。 */
async function pushData(scope) {
  const set = feeds.get(stateKeyOf(scope))
  if (!set || set.size === 0) return
  const data = await computeCurrent(scope)
  for (const emit of [...set]) {
    try { emit(data) } catch {}
  }
}

/** 推完数据后等桥接的 4Hz 节流刷新落盘，再让 App 重新拉视图，避免拿到上一屏的旧数据。 */
async function sync(scope) {
  await pushData(scope)
  await new Promise((resolve) => setTimeout(resolve, 320))
}

/* ------------------------------------------------------------------ */
/* 动作                                                                */
/* ------------------------------------------------------------------ */

const actions = {
  async refresh(scope) {
    await sync(scope)
    return { refresh: true }
  },

  async reset(scope) {
    const state = getState(scope)
    state.filter = defaultFilter()
    state.mode = 'list'
    state.selected = null
    await sync(scope)
    return { refresh: true }
  },

  async search(scope, event) {
    const state = getState(scope)
    const vals = formValues(event)
    const query = vals['filter.query']
    const namespace = vals['filter.namespace']
    const sort = vals['filter.sort']
    if (typeof query === 'string') state.filter.query = query.slice(0, 100)
    if (typeof namespace === 'string') state.filter.namespace = namespace.trim().slice(0, 64)
    if (sort === 'updated' || sort === 'importance' || sort === 'key') state.filter.sort = sort
    state.mode = 'list'
    await sync(scope)
    return { refresh: true }
  },

  async new(scope) {
    const state = getState(scope)
    state.mode = 'create'
    state.selected = null
    state.form = {
      originalNamespace: null,
      originalKey: null,
      namespace: state.filter.namespace || 'global',
      key: '',
      content: '',
      tags: '',
      importance: '3',
      ttlSeconds: 0,
    }
    await sync(scope)
    return { refresh: true }
  },

  async open(scope, event) {
    const args = argValue(event)
    const ns = typeof args.ns === 'string' ? args.ns : ''
    const key = typeof args.key === 'string' ? args.key : ''
    if (!ns || !key) return { toast: '记录参数无效' }
    const state = getState(scope)
    state.selected = { ns, key }
    state.mode = 'detail'
    state.form = null
    await sync(scope)
    return { refresh: true }
  },

  async back(scope) {
    const state = getState(scope)
    state.mode = 'list'
    state.selected = null
    state.form = null
    await sync(scope)
    return { refresh: true }
  },

  async edit(scope) {
    const state = getState(scope)
    if (!state.selected) return { toast: '没有选中记录' }
    try {
      const ready = await RUNTIME.ready
      if (!ready.ok && ready.reason) return { toast: clip(ready.reason, 36) }
      const entry = await RUNTIME.store.loadEntry(state.selected.ns, state.selected.key)
      if (!entry) return { toast: '记录已不存在，请刷新' }
      if (entry.content.length > NATIVE_CONTENT_LIMIT) {
        return { toast: '正文超过 2000 字，请在网页版编辑' }
      }
      state.form = {
        originalNamespace: entry.namespace,
        originalKey: entry.key,
        namespace: entry.namespace,
        key: entry.key,
        content: entry.content,
        tags: entry.tags.join(', '),
        importance: String(entry.importance),
        ttlSeconds: entry.ttlSeconds > 0 ? entry.ttlSeconds : 0,
      }
      state.mode = 'edit'
      await sync(scope)
      return { refresh: true }
    } catch (err) {
      return { toast: `读取失败：${clip(err?.message || err, 24)}` }
    }
  },

  async cancel(scope) {
    const state = getState(scope)
    state.mode = state.selected ? 'detail' : 'list'
    state.form = null
    await sync(scope)
    return { refresh: true }
  },

  async save(scope, event) {
    const state = getState(scope)
    const base = state.form || {}
    const vals = formValues(event)
    const pick = (key, fallback) => (vals[key] !== undefined ? vals[key] : fallback)
    const namespace = cleanNamespace(pick('form.namespace', base.namespace))
    const key = cleanKey(pick('form.key', base.key))
    const content = String(pick('form.content', base.content) ?? '')
    const tags = splitTags(pick('form.tags', base.tags))
    const importanceNum = Number(pick('form.importance', base.importance ?? 3))
    const ttlNum = Number(pick('form.ttlSeconds', base.ttlSeconds ?? 0))
    if (!namespace) return { toast: '分区不能为空，最长 64 字' }
    if (!key) return { toast: 'Key 不能为空，最长 128 字' }
    if (!content.trim()) return { toast: '正文不能为空' }
    if (content.length > NATIVE_CONTENT_LIMIT) return { toast: '正文超过 2000 字，请在网页版编辑' }
    if (tags.length > 20 || tags.some((t) => t.length > 32)) return { toast: '标签最多 20 个，每个最长 32 字' }
    if (!Number.isInteger(importanceNum) || importanceNum < 1 || importanceNum > 5) return { toast: '重要度需为 1 到 5' }
    if (!Number.isInteger(ttlNum) || ttlNum < 0 || ttlNum > MAX_TTL) return { toast: 'TTL 需为 0 到 31536000 的整数秒' }
    const isEdit = Boolean(base.originalNamespace && base.originalKey)
    try {
      const ready = await RUNTIME.ready
      if (!ready.ok && ready.reason) throw new Error(ready.reason)
      await RUNTIME.store.saveEntry({
        namespace,
        key,
        content,
        tags,
        importance: importanceNum,
        ttlSeconds: ttlNum === 0 ? null : ttlNum,
        originalNamespace: isEdit ? base.originalNamespace : undefined,
        originalKey: isEdit ? base.originalKey : undefined,
        overwrite: false,
      })
      state.selected = { ns: namespace, key }
      state.mode = 'detail'
      state.form = null
      await sync(scope)
      return { refresh: true, toast: isEdit ? '已保存修改' : '已新建记录' }
    } catch (err) {
      const message = err instanceof StoreError ? err.message : `保存失败：${clip(err?.message || err, 26)}`
      return { toast: message }
    }
  },

  async deleteAsk(scope) {
    const state = getState(scope)
    if (!state.selected) return { toast: '没有选中记录' }
    state.mode = 'confirm'
    await sync(scope)
    return { refresh: true }
  },

  async confirmDelete(scope, event) {
    const state = getState(scope)
    const confirmed = event?.value?.confirmed === true
    if (!confirmed) {
      state.mode = 'detail'
      await sync(scope)
      return { refresh: true }
    }
    if (!state.selected) return { toast: '没有选中记录' }
    try {
      const ready = await RUNTIME.ready
      if (!ready.ok && ready.reason) throw new Error(ready.reason)
      const { ns, key } = state.selected
      const result = await RUNTIME.store.deleteEntry(ns, key)
      state.mode = 'list'
      state.selected = null
      state.form = null
      await sync(scope)
      return { refresh: true, toast: result.deleted ? '已删除记录' : '记录已不存在' }
    } catch (err) {
      return { toast: `删除失败：${clip(err?.message || err, 26)}` }
    }
  },

  async copy(scope) {
    const state = getState(scope)
    if (!state.selected) return { toast: '没有选中记录' }
    try {
      const ready = await RUNTIME.ready
      if (!ready.ok && ready.reason) return { toast: clip(ready.reason, 36) }
      const entry = await RUNTIME.store.loadEntry(state.selected.ns, state.selected.key)
      if (!entry) return { toast: '记录已不存在' }
      return { copy: entry.content.slice(0, 8000), toast: '已复制正文' }
    } catch (err) {
      return { toast: `复制失败：${clip(err?.message || err, 24)}` }
    }
  },
}

/* ------------------------------------------------------------------ */
/* 插件入口：Web 路由 + dsh-go 原生面板                                */
/* ------------------------------------------------------------------ */

export function apply(ctx, rawConfig) {
  const config = resolveConfig(rawConfig)
  const store = createStore({ redisUrl: config.redisUrl, prefix: config.prefix })
  RUNTIME.store = store
  RUNTIME.config = config
  RUNTIME.ready = provisionRedis(config, ctx.logger, () => store.ping())
    .then((result) => {
      if (result.ok) {
        const how = result.already ? '' : result.installed ? '（已自动安装并启动）' : result.started ? '（已自动启动）' : ''
        ctx.logger?.info?.(`[dsh-redis-context] Redis 已就绪${how}`)
      } else {
        ctx.logger?.warn?.(`[dsh-redis-context] ${result.reason || 'Redis 未就绪'}`)
      }
      return result
    })
    .catch((err) => {
      const reason = `Redis 自动配置失败：${err?.message || err}`
      ctx.logger?.warn?.(`[dsh-redis-context] ${reason}`)
      return { ok: false, reason }
    })
  const context = { config, store, ready: RUNTIME.ready }

  ctx.effect(() => () => {
    if (RUNTIME.store === store) {
      RUNTIME.store = null
      RUNTIME.config = null
      RUNTIME.ready = Promise.resolve({ ok: true })
    }
  }, 'dsh-redis-context: store')

  ctx.inject(['connection'], (inner) => {
    const connection = inner.get('connection')
    if (!connection || typeof connection.fetch?.register !== 'function') return

    const register = (path, handler) => {
      inner.effect(
        () =>
          connection.fetch.register({
            path,
            methods: ['POST'],
            requestBody: 'buffered',
            fetch: async (request) => {
              try {
                return await handler(request)
              } catch (error) {
                return errorResponse(error)
              }
            },
          }),
        `dsh-redis-context: ${path}`,
      )
    }

    register('/api/dsh-redis-context/overview', (request) => handleOverview(request, context))
    register('/api/dsh-redis-context/save', (request) => handleSave(request, context))
    register('/api/dsh-redis-context/delete', (request) => handleDelete(request, context))
  })

  ctx.inject(['dshGo'], (inner) => {
    inner.dshGo.panel(PANEL_ID, {
      async view(scope, caps) {
        const state = getState(scope)
        if (state.mode === 'detail' || state.mode === 'confirm') return detailView(state.mode)
        if (state.mode === 'edit' || state.mode === 'create') return editView(state.mode)
        return listView(scope)
      },
      data(scope, emit) {
        let cancelled = false
        const remove = addFeed(scope, (data) => { if (!cancelled) emit(data) })
        computeCurrent(scope)
          .then((data) => { if (!cancelled) emit(data) })
          .catch(() => {})
        return () => {
          cancelled = true
          remove()
        }
      },
      actions,
    })
  })
}
