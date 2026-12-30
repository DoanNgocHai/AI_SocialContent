$ErrorActionPreference = 'Stop'
$profileRoot = Join-Path $env:LOCALAPPDATA 'NextSocial-Flow-Check'
$cli = Join-Path $profileRoot 'venv\Scripts\gflow.exe'
if (!(Test-Path -LiteralPath $cli)) { throw 'Missing private gflow installation.' }
$env:GFLOW_CLI_HOME = Join-Path $profileRoot 'private'
$env:GFLOW_CLI_BROWSER_WINDOW_POSITION = '48,48'
$env:GFLOW_CLI_TELEMETRY = '0'
$env:GFLOW_CLI_UPDATE_CHECK = '0'
$env:DO_NOT_TRACK = '1'
Write-Output 'Close the manual Flow window before starting a Studio job. If a job is running, wait for it to finish.'
Push-Location -LiteralPath $profileRoot
try {
    & $cli auth open --profile ns-check --url https://flow.google.com/
    if ($LASTEXITCODE) { throw 'Cannot open Flow. Check whether the profile is busy.' }
} finally {
    Pop-Location
}
