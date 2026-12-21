// 自动准备本机 Redis：插件首次加载或面板首次读取时，如果本机 Redis 不可用，
// 先尝试启动已安装的 redis-server；没有安装则在 Debian/Ubuntu（root）下用 apt-get 安装，
// 然后按配置的端口启动守护进程并把数据落在 DSH_HOME/storages/redis-context。
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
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
    if (u.pathname && u.pathname !== '/' && u.pathname !== '/0') {
      // 其他 db 编号也支持，Redis 默认有 16 个库；这里不阻止
    }
    return {
      host: u.hostname === 'localhost' ? '127.0.0.1' : u.hostname,
      port: Number(u.port) || 6379,
      password: u.password ? decodeURIComponent(u.password) : '',
    }
  } catch {
    return null
  }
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
  mkdirSync(dataDir, { recursive: true })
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
 * 确保本机 Redis 可用。返回 { ok, already?, started?, installed?, skipped?, reason? }。
 * 远程 Redis 地址只做连通性检查，不会在本机安装。
 */
export async function provisionRedis(config, logger, pingFn) {
  if (await pingFn()) return { ok: true, already: true }
  const target = localTarget(config.redisUrl)
  if (!target) {
    return { ok: false, skipped: true, reason: `无法连接远程 Redis：${config.redisUrl}` }
  }
  const dataDir = config.dataDir || path.join(dshHome(), 'storages', 'redis-context')

  if (await commandExists('redis-server')) {
    logger?.info?.(`[dsh-redis-context] 正在启动本机 Redis（端口 ${target.port}）`)
    startServer(target, dataDir)
    if (await waitPing(pingFn)) return { ok: true, started: true }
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
      if (await waitPing(pingFn)) return { ok: true, installed: true }
    }
    logger?.warn?.(`[dsh-redis-context] 自动安装 Redis 失败：${result.output.slice(-300)}`)
  }

  return { ok: false, reason: '本机 Redis 未运行且自动安装失败，请手动安装 redis-server 或配置 redisUrl' }
}
