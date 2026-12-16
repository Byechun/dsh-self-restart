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

function quoteWindowsArg(value) {
  return `"${String(value).replace(/"/g, '\\"')}"`
}

function spawnHelper(exePath) {
  return new Promise((resolve, reject) => {
    // The Host runs inside a Windows Job object (the desktop app ties its
    // process tree together). A directly spawned helper inherits that Job and
    // dies together with the Host it is supposed to restart, so "relaunched"
    // never happens. Win32_Process.Create asks WMI (a separate service) to
    // create the helper instead, which puts it outside the Job while staying
    // in the same interactive user session.
    const helperCommand = [
      quoteWindowsArg(powershellPath()),
      '-NoProfile',
      '-NonInteractive',
      '-ExecutionPolicy', 'Bypass',
      '-File', quoteWindowsArg(HELPER_PATH),
      '-ExePath', quoteWindowsArg(exePath),
      '-DelayMs', '2500',
    ].join(' ')
    const wmiScript = [
      "$ErrorActionPreference = 'Stop'",
      `$commandLine = '${helperCommand.replace(/'/g, "''")}'`,
      '$startup = New-Object Microsoft.Management.Infrastructure.CimInstance "Win32_ProcessStartup", "root/cimv2"',
      "$startup.CimInstanceProperties.Add([Microsoft.Management.Infrastructure.CimProperty]::Create('ShowWindow', [uint16]0, [Microsoft.Management.Infrastructure.CimType]::UInt16, [Microsoft.Management.Infrastructure.CimFlags]::None))",
      '$result = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $commandLine; ProcessStartupInformation = $startup }',
      'if ($null -eq $result -or $result.ReturnValue -ne 0) { throw "Win32_Process.Create failed: $($result.ReturnValue)" }',
    ].join('\n')
    const encoded = Buffer.from(wmiScript, 'utf16le').toString('base64')
    const child = spawn(powershellPath(), [
      '-NoProfile',
      '-NonInteractive',
      '-ExecutionPolicy', 'Bypass',
      '-EncodedCommand', encoded,
    ], {
      stdio: ['ignore', 'ignore', 'pipe'],
      windowsHide: true,
    })
    let settled = false
    let stderr = ''
    const finish = (error) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      child.removeListener('error', onError)
      if (error) reject(error)
      else resolve()
    }
    const onError = (error) => finish(error)
    child.once('error', onError)
    child.stderr.on('data', (chunk) => {
      stderr = (stderr + chunk).slice(-2048)
    })
    child.once('exit', (code, signal) => {
      if (code === 0) finish()
      else finish(new Error(`WMI launcher failed (code=${code}, signal=${signal}): ${stderr.trim()}`))
    })
    const timer = setTimeout(() => {
      try { child.kill() } catch {}
      finish(new Error('WMI launcher timed out'))
    }, 15000)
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
