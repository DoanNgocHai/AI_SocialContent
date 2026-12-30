@echo off
cd /d "%~dp0"
docker stop ns-tiktok-tunnel
docker stop ns-tiktok-return
set "OAUTH_TIKTOK_REDIRECT_URI="
docker compose --env-file .local/p1-takeover/.env --env-file .local/https/facebook.env --env-file .local/https/youtube.env --env-file .local/https/tiktok.env -f compose.yaml -f compose.local-https.yaml -p ns-p1-takeover up -d --no-deps --wait --wait-timeout 120 api
if errorlevel 1 pause
