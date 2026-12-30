$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
$files = @('--env-file','.local/p1-takeover/.env','--env-file','.local/https/facebook.env')
foreach ($provider in 'youtube','tiktok') {
    $file = ".local/https/$provider.env"
    if (Test-Path $file) { $files += @('--env-file',$file) }
}
$overlays = @('-f', 'compose.yaml', '-f', 'compose.local-https.yaml')
if (Test-Path -LiteralPath '.local/ai/enabled') {
    $overlays += @('-f', 'compose.ai.yaml')
}
$editorial = '.local/p1-takeover/editorial.workspace'
if ((Test-Path -LiteralPath $editorial) -and (Test-Path -LiteralPath '.local/p1-takeover/editorial.yaml')) {
    $overlays += @('-f', '.local/p1-takeover/editorial.yaml')
}
docker info --format '{{.ServerVersion}}' | Out-Null
if ($LASTEXITCODE) {
    docker desktop start --timeout 120
    if ($LASTEXITCODE) { throw 'Docker Desktop unavailable' }
}
docker compose @files @overlays -p ns-p1-takeover up -d --wait --wait-timeout 240
if ($LASTEXITCODE) { throw 'NextSocial startup failed' }
if (Test-Path -LiteralPath $editorial) {
    try { & "$PSScriptRoot/start-cli.ps1" } catch { Write-Warning 'CLI accounts unavailable.' }
    try {
        $workspace = (Get-Content -LiteralPath $editorial -Raw).Trim()
        & "$PSScriptRoot/start-editorial.ps1" -WorkspaceId $workspace -Background
    } catch { Write-Warning "Editorial host unavailable. Run scripts/start-editorial.ps1 -WorkspaceId <id> to diagnose." }
}
if (Test-Path -LiteralPath "$env:LOCALAPPDATA\NextSocial-Flow-Check\venv\Scripts\python.exe") {
    try { & "$PSScriptRoot\start-gflow.ps1" } catch { Write-Warning "Flow local unavailable. Run scripts/start-gflow.ps1 to diagnose." }
}
Start-Process 'https://localhost:44409/workspaces'
