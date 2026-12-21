// 自动准备本机 Redis：Redis 未运行时，优先复用 redis-context MCP 原有的数据目录启动，
// 避免用空目录覆盖已有记忆；没有安装则在 Debian/Ubuntu（root）下用 apt-get 安装。
import { spawn } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

function dshHome() {
  return process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
}

function localTarget(redisUrl) {
  try {
    const u = new URL(redisUrl)
    if (u.protocol !== 'redis:') return null
    if (!['127.0.0.1', 'localhost', '::1', '[::1]'].includes(u.hostname)) return null
    return {
      host: u.hostname === 'localhost' ? '127.0.0.1' : u.hostname,
      port: Number(u.port) || 6379,
      password: u.password ? decodeURIComponent(u.password) : '',
    }
  } catch {
    return null
  }
}

/** 从 /proc 读取正在运行的 redis-server 的 --dir 参数。 */
function readRunningRedisDir() {
  try {
    for (const pid of readdirSync('/proc')) {
      if (!/^\d+$/.test(pid)) continue
      let cmdline
      try { cmdline = readFileSync(`/proc/${pid}/cmdline`, 'utf8') } catch { continue }
      if (!cmdline.includes('redis-server')) continue
      const parts = cmdline.split('\0')
      const index = parts.indexOf('--dir')
      if (index >= 0 && parts[index + 1]) return parts[index + 1]
    }
  } catch {}
  return null
}

/** 从 profile 的 MCP 配置里找 redis-context 的脚本路径，推出它的数据目录（脚本所在 src 的上一级 data）。 */
function readMcpDataDir() {
  try {
    const root = path.join(dshHome(), 'profiles')
    for (const name of readdirSync(root)) {
      const patch = path.join(root, name, 'cordis.patch.yml')
      let text
      try { text = readFileSync(patch, 'utf8') } catch { continue }
      if (!text.includes('redis-context')) continue
      const matches = text.match(/[^\s"']*redis-context[^\s"']*\.js/g) || []
      for (const raw of matches) {
        const script = raw.replace(/^['"]|['"]$/g, '')
        if (!path.isAbsolute(script)) continue
        const candidate = path.resolve(path.dirname(script), '..', 'data')
        if (existsSync(candidate)) return candidate
      }
    }
  } catch {}
  return null
}

/** 决定 Redis 数据目录：显式配置 > 环境变量 > 运行中实例 > MCP 配置 > 默认新目录。 */
function resolveDataDir(config) {
  if (config.dataDir) return config.dataDir
  if (process.env.DSH_REDIS_DATA_DIR) return process.env.DSH_REDIS_DATA_DIR
  if (process.env.REDIS_DATA_DIR) return process.env.REDIS_DATA_DIR
  const running = readRunningRedisDir()
  if (running && existsSync(running)) return running
  const fromMcp = readMcpDataDir()
  if (fromMcp) return fromMcp
  return path.join(dshHome(), 'storages', 'redis-context')
}

function run(cmd, args, timeoutMs) {
  return new Promise((resolve) => {
    let child
    try {
      child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    } catch (err) {
      resolve({ code: -1, output: String(err?.message || err) })
      return
    }
    let output = ''
    const append = (chunk) => { if (output.length < 8192) output += String(chunk) }
    child.stdout?.on('data', append)
    child.stderr?.on('data', append)
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL') } catch {}
    }, timeoutMs)
    child.on('error', (err) => {
      clearTimeout(timer)
      resolve({ code: -1, output: String(err?.message || err) })
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      resolve({ code: code ?? -1, output })
    })
  })
}

async function commandExists(cmd) {
  const result = await run('sh', ['-c', `command -v ${cmd} >/dev/null 2>&1`], 5000)
  return result.code === 0
}

function startServer(target, dataDir) {
  // 只创建新目录用于空环境；如果目录已存在（含 dump.rdb），Redis 会自动加载原有数据。
  if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true })
  const args = [
    '--daemonize', 'yes',
    '--bind', target.host,
    '--port', String(target.port),
    '--dir', dataDir,
    '--logfile', path.join(dataDir, 'redis.log'),
  ]
  if (target.password) args.push('--requirepass', target.password)
  const child = spawn('redis-server', args, { detached: true, stdio: 'ignore' })
  child.on('error', () => {})
  child.unref()
}

async function waitPing(pingFn, attempts = 40) {
  for (let i = 0; i < attempts; i += 1) {
    if (await pingFn()) return true
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  return false
}

/**
 * 确保本机 Redis 可用。返回 { ok, already?, started?, installed?, skipped?, reason?, dataDir? }。
 * 远程 Redis 地址只做连通性检查，不会在本机安装。
 */
export async function provisionRedis(config, logger, pingFn) {
  if (await pingFn()) return { ok: true, already: true }
  const target = localTarget(config.redisUrl)
  if (!target) {
    return { ok: false, skipped: true, reason: `无法连接远程 Redis：${config.redisUrl}` }
  }
  const dataDir = resolveDataDir(config)
  logger?.info?.(`[dsh-redis-context] Redis 数据目录：${dataDir}`)

  if (await commandExists('redis-server')) {
    logger?.info?.(`[dsh-redis-context] 正在启动本机 Redis（端口 ${target.port}）`)
    startServer(target, dataDir)
    if (await waitPing(pingFn)) return { ok: true, started: true, dataDir }
  }

  const canApt = process.platform === 'linux' && typeof process.getuid === 'function' && process.getuid() === 0
  if (canApt && (await commandExists('apt-get'))) {
    logger?.info?.('[dsh-redis-context] 未找到 redis-server，正在通过 apt-get 安装 redis-server…')
    let result = await run('apt-get', ['install', '-y', '--no-install-recommends', 'redis-server'], 300000)
    if (result.code !== 0) {
      await run('apt-get', ['update'], 300000)
      result = await run('apt-get', ['install', '-y', '--no-install-recommends', 'redis-server'], 300000)
    }
    if (result.code === 0 && (await commandExists('redis-server'))) {
      startServer(target, dataDir)
      if (await waitPing(pingFn)) return { ok: true, installed: true, dataDir }
    }
    logger?.warn?.(`[dsh-redis-context] 自动安装 Redis 失败：${result.output.slice(-300)}`)
  }

  return { ok: false, reason: '本机 Redis 未运行且自动安装失败，请手动安装 redis-server 或配置 redisUrl' }
}
