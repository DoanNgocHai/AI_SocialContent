$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
$dir = Join-Path $PWD '.local/https'
if (!(Test-Path "$dir/facebook.env")) { throw 'Run Bat-Facebook-Local.cmd first for HTTPS' }
$acl = Get-Acl $dir
$sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
if (!$acl.AreAccessRulesProtected -or ($acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]) | Where-Object { $_.IdentityReference -ne $sid })) {
    throw 'Check permissions on .local/https before saving credentials'
}
Write-Host 'NextSocial - YouTube / TikTok - local HTTPS'
Write-Host 'Press Enter to skip a platform or keep its existing settings.'
Write-Host 'Credentials are stored in .local/https on this computer.'
foreach ($provider in 'youtube','tiktok') {
    $file = Join-Path $dir "$provider.env"
    $prefix = "OAUTH_$($provider.ToUpperInvariant())"
    $callback = "https://localhost:44409/api/v1/integrations/$provider/callback"
    Write-Host "Redirect URI: $callback"
    $label = if ($provider -eq 'youtube') { 'YouTube Client ID (Web)' } else { 'TikTok Client Key' }
    $client = (Read-Host $label).Trim()
    if (!$client) { continue }
    if ($client -cnotmatch '^[a-zA-Z0-9._-]{5,256}$' -or ($provider -eq 'youtube' -and !$client.EndsWith('.apps.googleusercontent.com'))) { throw "Check $label" }
    $existing = Test-Path $file
    if ($existing) {
        if ((Read-Host "Replace $provider credentials? Type YES") -cne 'YES') { continue }
        $keys = @(Get-Content $file | Where-Object { $_ -cmatch "^${prefix}_TOKEN_KEY=[a-f0-9]{64}$" })
        if ($keys.Count -ne 1) { throw 'Missing original encryption key. Restore local configuration.' }
        $keyLine = $keys[0]
    } else {
        $bytes = New-Object byte[] 32
        $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
        $keyLine = "${prefix}_TOKEN_KEY=" + [BitConverter]::ToString($bytes).Replace('-','').ToLowerInvariant()
    }
    $secure = Read-Host "$provider Client Secret (hidden)" -AsSecureString
    $plain = [Net.NetworkCredential]::new('', $secure).Password.Trim()
    if ($plain -cnotmatch '^[a-zA-Z0-9._-]{8,512}$') { throw "Check $provider Client Secret" }
    $tmp = Join-Path $dir ([guid]::NewGuid().ToString())
    try {
        @("${prefix}_CLIENT_ID=$client","${prefix}_CLIENT_SECRET=$plain",$keyLine,"${prefix}_REDIRECT_URI=$callback","${prefix}_ENABLED=true") | Set-Content -LiteralPath $tmp -Encoding ascii
        if ($existing) { [IO.File]::Replace($tmp,$file,[System.Management.Automation.Language.NullString]::Value) } else { [IO.File]::Move($tmp,$file) }
    } finally {
        $plain = $null
        $secure.Dispose()
        if (Test-Path -LiteralPath $tmp) { Remove-Item -LiteralPath $tmp }
    }
    Write-Host "Saved $provider"
}
& "$PSScriptRoot/start-local-https.ps1"
