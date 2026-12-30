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
$health = 'https://localhost:44410/api/v1/flow-local'
function Test-FlowLocalService {
    $result = '{"check":true}' | curl.exe --silent --max-time 2 --cacert "$root\.local\https\localhost.crt" -H 'Origin: https://localhost:44409' -H 'X-NextSocial: 1' -H 'Content-Type: application/json' --data-binary '@-' $health
    return ($result -eq 'gflow-2')
}
if (Test-FlowLocalService) { Write-Output 'Flow already running'; return }
Set-Location -LiteralPath $homeDir
$env:PYTHONUTF8 = '1'
& $python -I -c "import importlib.metadata as m; assert m.version('gflow-cli')=='0.124.0'"
if ($LASTEXITCODE) { throw 'Unsupported CLI version' }
foreach ($name in 'service.py','generate.py') {
    Copy-Item -LiteralPath "$root\infra\flow-trial\$name" -Destination "$homeDir\$name"
}
foreach ($name in 'localhost.key','localhost.crt') {
    Copy-Item -LiteralPath "$root\.local\https\$name" -Destination "$homeDir\$name"
}
$process = Start-Process -WindowStyle Hidden -FilePath $python -ArgumentList '-I','service.py' -WorkingDirectory $homeDir -PassThru
for ($i = 0; $i -lt 8; $i++) {
    Start-Sleep -Milliseconds 500
    if ($process.HasExited) { break }
    if (Test-FlowLocalService) { Write-Output "Flow ready on localhost:44410 (PID $($process.Id))"; return }
}
throw 'Flow local startup failed'
