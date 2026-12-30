$ErrorActionPreference='Stop'
$root = Split-Path -Parent $PSScriptRoot
$workspace = (Get-Content -LiteralPath "$root\.local\p1-takeover\editorial.workspace" -Raw).Trim()
if ($workspace -notmatch '^[a-zA-Z0-9_-]{3,100}$') { throw 'Invalid workspace' }
if (Get-NetTCPConnection -LocalPort 44411 -State Listen -ErrorAction SilentlyContinue) {
    Write-Output 'Port 44411 already listening.'
    return
}
$node = Join-Path $root '.local\tools\node_modules\node\bin\node.exe'
if (!(Test-Path -LiteralPath $node)) { $node = (Get-Command node.exe).Source }
if (!(Get-Command codex.exe -ErrorAction SilentlyContinue)) {
 $codex = Get-ChildItem "$env:USERPROFILE\.vscode\extensions\openai.chatgpt-*-win32-x64\bin\windows-x86_64\codex.exe" -File |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
 if (!$codex) { throw 'Install Codex CLI first.' }
 $env:Path = $codex.DirectoryName + ';' + $env:Path
}

$proc = Start-Process -FilePath $node -WorkingDirectory $root -WindowStyle Hidden -PassThru -ArgumentList 'scripts/cli-accounts.mjs',$workspace
for ($i=0; $i -lt 15; $i++) {
    Start-Sleep -Milliseconds 500
    if ($proc.HasExited) { break }
    if (Get-NetTCPConnection -LocalPort 44411 -State Listen -OwningProcess $proc.Id -ErrorAction SilentlyContinue) {
        Write-Output "CLI accounts ready (PID $($proc.Id))"
        return
    }
}
throw 'CLI accounts not ready'
