param([switch]$PrepareOnly)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
$dir = Join-Path $PWD '.local/https'
$openssl = 'C:\Program Files\Git\usr\bin\openssl.exe'
if (!(Test-Path $dir)) {
    New-Item -ItemType Directory -Path $dir | Out-Null
    $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
    icacls.exe $dir /inheritance:r /grant:r "*${sid}:(OI)(CI)F" | Out-Null
    if ($LASTEXITCODE) { throw 'Cannot protect local credentials' }
}
$crt = Join-Path $dir 'localhost.crt'
$key = Join-Path $dir 'localhost.key'
if (!(Test-Path $crt) -and !(Test-Path $key)) {
    & $openssl req -x509 -newkey rsa:2048 -nodes -days 90 -subj '/CN=localhost' -addext 'subjectAltName=DNS:localhost' -addext 'basicConstraints=critical,CA:FALSE' -addext 'extendedKeyUsage=serverAuth' -keyout $key -out $crt
    if ($LASTEXITCODE) { throw 'Cannot generate TLS certificate' }
}
& $openssl x509 -in $crt -noout -checkend 0
if ($LASTEXITCODE) { throw 'Check local certificate expiry' }
$envFile = Join-Path $dir 'facebook.env'
if (!(Test-Path $envFile)) {
    $tokenKey = & $openssl rand -hex 32
    if ($LASTEXITCODE -or $tokenKey -notmatch '^[a-f0-9]{64}$') { throw 'Cannot generate token key' }
    @('OAUTH_FACEBOOK_CLIENT_ID=1859999531907581',"OAUTH_FACEBOOK_TOKEN_KEY=$tokenKey",'OAUTH_FACEBOOK_ENABLED=false','OAUTH_FACEBOOK_CLIENT_SECRET=') | Set-Content $envFile -Encoding ascii
}
if ($PrepareOnly) { return }
$cert = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2($crt)
if (!(Test-Path "Cert:\CurrentUser\Root\$($cert.Thumbprint)")) {
    Write-Host "NextSocial localhost - 90 days - $($cert.Thumbprint)"
    if ((Read-Host 'Trust this localhost certificate for your Windows user? Type YES') -cne 'YES') { return }
    Import-Certificate -FilePath $crt -CertStoreLocation Cert:\CurrentUser\Root | Out-Null
    if (!(Test-Path "Cert:\CurrentUser\Root\$($cert.Thumbprint)")) { throw 'Certificate trust was cancelled' }
}
$lines = Get-Content $envFile
if (!($lines -match '^OAUTH_FACEBOOK_CLIENT_SECRET=.+')) {
    $secret = Read-Host 'Meta App Secret (hidden)' -AsSecureString
    $plain = [Net.NetworkCredential]::new('', $secret).Password.Trim()
    if ($plain -notmatch '^[A-Za-z0-9_-]{16,128}$') { throw 'Check App Secret' }
    $updated = $lines -replace '^OAUTH_FACEBOOK_CLIENT_SECRET=.*$',"OAUTH_FACEBOOK_CLIENT_SECRET=$plain" -replace '^OAUTH_FACEBOOK_ENABLED=false$','OAUTH_FACEBOOK_ENABLED=true'
    $updated | Set-Content $envFile -Encoding ascii
}
& "$PSScriptRoot/start-local-https.ps1"
