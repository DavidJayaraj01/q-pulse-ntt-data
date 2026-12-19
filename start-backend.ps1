$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location (Join-Path $scriptDir "backend")
if (-not (Test-Path ".venv\Scripts\uvicorn.exe")) {
    Write-Error "Virtual environment missing. Run: cd backend; python -m venv .venv; .\.venv\Scripts\pip.exe install -r requirements.txt"
}
Write-Host "Starting Q-Pulse FastAPI Backend on http://127.0.0.1:8000 ..." -ForegroundColor Cyan
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000
