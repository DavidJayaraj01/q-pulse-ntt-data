$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location (Join-Path $scriptDir "frontend")
Write-Host "Starting Q-Pulse React Frontend on http://localhost:5173 ..." -ForegroundColor Cyan
npm run dev
