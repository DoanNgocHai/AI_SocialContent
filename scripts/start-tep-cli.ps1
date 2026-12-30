param([switch]$AccountsOnly)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
    $workspace = (Get-Content -LiteralPath '.local/tep-test/editorial.workspace' -Raw).Trim()
    if ($workspace -notmatch '^[a-zA-Z0-9_-]{3,100}$') { throw 'Invalid workspace' }
    $node = (Resolve-Path '.local/tep-tools/node_modules/node/bin/node.exe').Path
    if (!(Get-Command codex.exe -ErrorAction SilentlyContinue)) {
        $codex = Get-ChildItem "$env:USERPROFILE\.vscode\extensions\openai.chatgpt-*-win32-x64\bin\windows-x86_64\codex.exe" -File |
            Sort-Object LastWriteTime -Descending | Select-Object -First 1
        if (!$codex) { throw 'Install Codex CLI first.' }
        $env:Path = $codex.DirectoryName + ';' + $env:Path
    }
    function Start-TepCliService([string]$name,[string[]]$options) {
        $log = ".local/tep-test/$name"
        $process = Start-Process -FilePath $node -WorkingDirectory $root -WindowStyle Hidden -PassThru -ArgumentList $options -RedirectStandardOutput "$log.log" -RedirectStandardError "$log.err"
        for ($attempt = 0; $attempt -lt 15; $attempt++) {
            Start-Sleep -Milliseconds 800
            if ($process.HasExited) { break }
            if ($name -eq 'cli-accounts') {
                $ready = Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort 44412 -State Listen -OwningProcess $process.Id -ErrorAction SilentlyContinue
            } else {
                $ready = (docker exec ns-tep-test-redis-1 redis-cli exists "editorial:multi:host:$workspace") -eq '1'
            }
            if ($ready) { Write-Output "$name ready (PID $($process.Id))"; return }
        }
        throw "$name not ready. Check $log.err"
    }
    $listener=Get-NetTCPConnection -LocalPort 44412 -State Listen -ErrorAction SilentlyContinue
    if (!$listener) {
        Start-TepCliService 'cli-accounts' @('scripts/cli-accounts.mjs',$workspace,'--tep')
    } else {
        $existing=Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
        if ($listener.LocalAddress -ne '127.0.0.1' -or !$existing.CommandLine.Contains("scripts/cli-accounts.mjs $workspace --tep")) { throw 'Port 44412 in use by another service' }
        Write-Output 'CLI accounts already running.'
    }
    if (!$AccountsOnly) {
        $active=docker exec ns-tep-test-redis-1 redis-cli exists "editorial:multi:host:$workspace"
        if ($LASTEXITCODE) { throw 'Start TEP Docker first.' }
        if ($active -eq '1') { Write-Output 'Editorial host already running.'; return }
        Start-TepCliService 'editorial-host' @('--env-file=.local/tep-test/.env','scripts/editorial-host.mjs',$workspace)
    }
} finally { Pop-Location }
