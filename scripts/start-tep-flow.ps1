$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$homeDir = Join-Path $env:LOCALAPPDATA 'NextSocial-Flow-Check'
$python = Join-Path $homeDir 'venv\Scripts\python.exe'
if (!(Test-Path -LiteralPath $python)) { throw 'Missing isolated gflow 0.124.0 installation.' }
$trusted = @([System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value, 'S-1-5-18', 'S-1-5-32-544')
$acl = Get-Acl -LiteralPath $homeDir
if (!$acl.AreAccessRulesProtected) { throw 'Flow directory must have private permissions.' }
foreach ($rule in $acl.Access) {
    if ($rule.AccessControlType -eq 'Allow' -and $rule.IdentityReference.Translate([System.Security.Principal.SecurityIdentifier]).Value -notin $trusted) {
        throw 'Unexpected Flow directory permissions.'
    }
}
$workspace=(Get-Content -LiteralPath "$root\.local\tep-test\editorial.workspace" -Raw).Trim()
if ($workspace -notmatch '^[a-zA-Z0-9_-]{3,80}$') { throw 'Invalid workspace' }
$listener=Get-NetTCPConnection -LocalPort 44413 -State Listen -ErrorAction SilentlyContinue
if ($listener) {
    $existing=Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
    if ($listener.LocalAddress -ne '127.0.0.1' -or !$existing.CommandLine.Contains("portrait-service.py --tep-portrait $workspace")) { throw 'Port 44413 already in use' }
    Write-Output 'Flow portrait service already running.'
    return
}
& $python -I -c "import importlib.metadata as m; assert m.version('gflow-cli')=='0.124.0'"
if ($LASTEXITCODE) { throw 'Unsupported CLI version' }
Copy-Item -LiteralPath "$root\infra\flow-trial\service.py" -Destination "$homeDir\portrait-service.py"
Copy-Item -LiteralPath "$root\infra\flow-trial\generate.py" -Destination "$homeDir\portrait-generate.py"
$process=Start-Process -WindowStyle Hidden -FilePath $python -ArgumentList '-I','portrait-service.py','--tep-portrait',$workspace -WorkingDirectory $homeDir -PassThru
for ($i=0;$i -lt 12;$i++) {
    Start-Sleep -Milliseconds 500
    if ($process.HasExited) { break }
    $listener=Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort 44413 -State Listen -ErrorAction SilentlyContinue
    if (!$listener) { continue }
    $worker=Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
    if ($worker.ProcessId -eq $process.Id -or $worker.ParentProcessId -eq $process.Id) {
        Write-Output "Flow portrait service ready (PID $($worker.ProcessId))"
        return
    }
}
throw 'Flow portrait startup failed'
