# Development Startup Script for Windows
# This script clears ports and starts the development environment

Write-Host "`nStarting Development Environment" -ForegroundColor Cyan
Write-Host "=================================`n" -ForegroundColor Cyan

# Get the script directory
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $ScriptDir

# Change to project root
Set-Location $ProjectRoot

# Step 1: Clear ports
Write-Host "1. Clearing ports..." -ForegroundColor Yellow
& "$ScriptDir\clear-ports.ps1"

# Step 2: Wait for ports to be fully cleared
Write-Host "`n2. Waiting for ports to clear..." -ForegroundColor Yellow
Start-Sleep -Seconds 3

# Step 3: Check if dependencies are installed
Write-Host "`n3. Checking dependencies..." -ForegroundColor Yellow

if (-not (Test-Path "node_modules")) {
    Write-Host "   Installing frontend dependencies..." -ForegroundColor Yellow
    pnpm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "   ERROR: Frontend dependency installation failed!" -ForegroundColor Red
        exit 1
    }
}

if (-not (Test-Path "backend\node_modules")) {
    Write-Host "   Installing backend dependencies..." -ForegroundColor Yellow
    Set-Location backend
    pnpm install
    Set-Location ..
    if ($LASTEXITCODE -ne 0) {
        Write-Host "   ERROR: Backend dependency installation failed!" -ForegroundColor Red
        exit 1
    }
}

Write-Host "   SUCCESS: Dependencies ready!" -ForegroundColor Green

# Step 4: Start the development environment
Write-Host "`n4. Starting development servers..." -ForegroundColor Yellow
Write-Host "`n   Frontend: " -ForegroundColor Cyan -NoNewline
Write-Host "http://localhost:8080" -ForegroundColor White
Write-Host "   Backend:  " -ForegroundColor Cyan -NoNewline
Write-Host "http://localhost:3001" -ForegroundColor White
Write-Host "   Health:   " -ForegroundColor Cyan -NoNewline
Write-Host "http://localhost:3001/health" -ForegroundColor White
Write-Host "   API Docs: " -ForegroundColor Cyan -NoNewline
Write-Host "http://localhost:3001/api/v1/docs" -ForegroundColor White

Write-Host "`n   Press Ctrl+C to stop all services`n" -ForegroundColor Gray

# Start the development environment
try {
    pnpm run dev:full
} catch {
    Write-Host "`nERROR: Development startup failed: $_" -ForegroundColor Red
    exit 1
}