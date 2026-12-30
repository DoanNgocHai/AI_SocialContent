param([string]$JobId)
$ErrorActionPreference = "Stop"
$python = Join-Path $env:LOCALAPPDATA "NextSocial-Flow-Check\venv\Scripts\python.exe"
$runner = Join-Path $PSScriptRoot "..\infra\flow-trial\recover_720.py"
$extra = @()
if ($JobId) { $extra = @("--job", ([guid]$JobId).ToString()) }
& $python -E -s -X utf8 $runner @extra
if ($LASTEXITCODE) { throw "Flow 720p export failed. Original unchanged." }
