param(
 [Parameter(Mandatory=$true)]
 [ValidatePattern('^[a-zA-Z0-9_-]{3,100}$')]
 [string]$WorkspaceId,
 [switch]$Background
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$node = Join-Path $root '.local\tools\node_modules\node\bin\node.exe'
if (!(Test-Path -LiteralPath $node)) { $node = (Get-Command node.exe).Source }
if (!(Get-Command codex.exe -ErrorAction SilentlyContinue)) {
 $codex = Get-ChildItem "$env:USERPROFILE\.vscode\extensions\openai.chatgpt-*-win32-x64\bin\windows-x86_64\codex.exe" -File |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
 if (!$codex) { throw 'Install Codex CLI first.' }
 $env:Path = $codex.DirectoryName + ';' + $env:Path
}
Push-Location $root
try {
 if ($Background) {
    $key = "editorial:multi:host:$WorkspaceId"
    $active = docker exec ns-p1-takeover-redis-1 redis-cli exists $key
    if ($LASTEXITCODE) { throw 'Cannot check editorial host.' }
    if ($active -eq '1') { Write-Output 'Editorial host is already running.'; return }
    $out = Join-Path $root ".local/p1-takeover/editorial-$(Get-Date -Format yyyyMMddHHmmss)"
    $proc = Start-Process -FilePath $node -WorkingDirectory $root -WindowStyle Hidden -PassThru -ArgumentList '--env-file=.local/p1-takeover/.env','scripts/editorial-host.mjs',$WorkspaceId -RedirectStandardOutput "$out.log" -RedirectStandardError "$out.err"
    for ($attempt = 0; $attempt -lt 15; $attempt++) {
        Start-Sleep -Seconds 1
        if ($proc.HasExited) { break }
        if ((docker exec ns-p1-takeover-redis-1 redis-cli exists $key) -eq '1') {
            Write-Output "Editorial host ready (PID $($proc.Id))."
            return
        }
    }
    throw "Host did not start. Check $out.err"
 }
 & $node --env-file=.local/p1-takeover/.env scripts/editorial-host.mjs $WorkspaceId
 if ($LASTEXITCODE) { throw 'Editorial host stopped.' }
} finally {
 Pop-Location
}
