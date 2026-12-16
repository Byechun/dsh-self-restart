import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'dsh-self-restart'
export const inject = ['connection']

const RESTART_PATH = '/api/dsh-self-restart/restart'
const ALIVE_PATH = '/api/dsh-self-restart/alive'
const HERE = dirname(fileURLToPath(import.meta.url))
const HELPER_PATH = join(HERE, 'restart-helper.ps1')

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

function resolveDesktopExecutable() {
  const electron = typeof process.versions?.electron === 'string' && process.versions.electron.length > 0
  const candidates = [process.env.DSH_DESKTOP_NODE_EXECUTABLE]
  if (electron) candidates.push(process.execPath)
  for (const raw of candidates) {
    if (typeof raw !== 'string' || raw.length === 0) continue
    if (!/\.exe$/i.test(raw)) continue
    if (!existsSync(raw)) continue
    return raw
  }
  return undefined
}

function powershellPath() {
  const root = process.env.SystemRoot || 'C:\\Windows'
  const full = join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  return existsSync(full) ? full : 'powershell.exe'
}

function spawnHelper(exePath) {
  return new Promise((resolve, reject) => {
    const args = [
      '-NoProfile',
      '-NonInteractive',
      '-ExecutionPolicy', 'Bypass',
      '-File', HELPER_PATH,
      '-ExePath', exePath,
      '-DelayMs', '2500',
    ]
    const child = spawn(powershellPath(), args, {
      // Do not use detached:true here. On Windows with Node's detached mode
      // PowerShell exits immediately (code 0) before running the script, so
      // the helper never starts. A normal child with ignored stdio survives
      // the Host being stopped by the helper itself on Windows.
      detached: false,
      stdio: 'ignore',
      windowsHide: true,
    })
    let settled = false
    const settle = (error) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      child.removeListener('error', onError)
      child.on('error', () => {})
      child.unref()
      if (error) reject(error)
      else resolve()
    }
    const onError = (error) => settle(error)
    child.once('error', onError)
    child.once('exit', (code, signal) => {
      settle(new Error(`helper exited early (code=${code}, signal=${signal})`))
    })
    // A helper that parses and starts normally stays alive at least DelayMs.
    // Give PowerShell enough time to fail fast on a bad script/param so the
    // request can report an error instead of leaving the UI waiting for 45s.
    const timer = setTimeout(() => settle(), 350)
  })
}

async function handleRestart(request) {
  let payload
  try {
    const text = await request.text()
    payload = text ? JSON.parse(text) : {}
  } catch {
    return json(400, { ok: false, error: 'invalid-json' })
  }
  if (payload?.confirm !== true) {
    return json(400, { ok: false, error: 'confirm-required' })
  }
  if (process.platform !== 'win32') {
    return json(501, { ok: false, error: 'unsupported-platform', platform: process.platform })
  }
  const exePath = resolveDesktopExecutable()
  if (!exePath) {
    return json(501, { ok: false, error: 'desktop-executable-not-found', platform: process.platform })
  }
  if (!existsSync(HELPER_PATH)) {
    return json(500, { ok: false, error: 'helper-missing' })
  }
  if (payload?.dryRun === true) {
    return json(200, {
      ok: true,
      dryRun: true,
      pid: process.pid,
      exePath,
      processName: basename(exePath, '.exe'),
      helperPath: HELPER_PATH,
    })
  }
  try {
    await spawnHelper(exePath)
  } catch (error) {
    return json(500, { ok: false, error: 'spawn-failed', detail: String(error?.message ?? error) })
  }
  return json(200, { ok: true, pid: process.pid })
}

function handleAlive() {
  const exePath = resolveDesktopExecutable()
  return json(200, {
    ok: true,
    pid: process.pid,
    platform: process.platform,
    desktop: typeof exePath === 'string',
    startedAt: Date.now() - Math.round(process.uptime() * 1000),
  })
}

export function apply(ctx) {
  ctx.effect(() => ctx.connection.fetch.register({
    path: RESTART_PATH,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: handleRestart,
  }), `dsh-self-restart: ${RESTART_PATH}`)

  ctx.effect(() => ctx.connection.fetch.register({
    path: ALIVE_PATH,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: handleAlive,
  }), `dsh-self-restart: ${ALIVE_PATH}`)
}
