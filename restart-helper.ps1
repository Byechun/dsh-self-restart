param(
  [Parameter(Mandatory = $true)][string]$ExePath,
  [int]$DelayMs = 800,
  [string]$LogPath = ''
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($LogPath)) {
  $LogPath = Join-Path $env:TEMP 'dsh-self-restart-helper.log'
}

function Write-Log([string]$message) {
  try {
    $line = '{0} [{1}] {2}' -f (Get-Date).ToString('yyyy-MM-dd HH:mm:ss'), $PID, $message
    Add-Content -LiteralPath $LogPath -Value $line -Encoding UTF8
  } catch { }
}

try {
  if (-not (Test-Path -LiteralPath $ExePath)) {
    throw "executable not found: $ExePath"
  }
  $procName = [System.IO.Path]::GetFileNameWithoutExtension($ExePath)
  Write-Log "scheduled restart: exe=$ExePath process=$procName delay=${DelayMs}ms"
  Start-Sleep -Milliseconds $DelayMs

  $deadline = (Get-Date).AddSeconds(15)
  while ($true) {
    $targets = @(Get-Process -Name $procName -ErrorAction SilentlyContinue)
    if ($targets.Count -eq 0) { break }
    foreach ($p in $targets) {
      try {
        Stop-Process -Id $p.Id -Force -ErrorAction Stop
        Write-Log "stopped pid=$($p.Id)"
      } catch {
        Write-Log "stop failed pid=$($p.Id): $($_.Exception.Message)"
      }
    }
    if ((Get-Date) -ge $deadline) {
      Write-Log "warning: processes named '$procName' are still running after 15s; relaunching anyway"
      break
    }
    Start-Sleep -Milliseconds 150
  }

  Start-Sleep -Milliseconds 500
  $workDir = Split-Path -Parent $ExePath
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = $ExePath
  $psi.WorkingDirectory = $workDir
  $psi.UseShellExecute = $false
  # The Host runs with ELECTRON_RUN_AS_NODE=1 and children inherit it.
  # Remove it so the relaunched desktop app opens a window instead of running as Node.
  if ($psi.EnvironmentVariables.ContainsKey('ELECTRON_RUN_AS_NODE')) {
    $psi.EnvironmentVariables.Remove('ELECTRON_RUN_AS_NODE')
  }
  [void][System.Diagnostics.Process]::Start($psi)
  Write-Log "relaunched: $ExePath"
  exit 0
} catch {
  Write-Log "helper error: $($_.Exception.Message)"
  exit 1
}
