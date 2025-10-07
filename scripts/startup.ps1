# Cooperative Society Management System - Startup Script
# This script starts all required services for the application

Write-Host "`n🚀 Cooperative Society Management System - Startup" -ForegroundColor Cyan
Write-Host "============================================`n" -ForegroundColor Cyan

# Function to check if a port is in use
function Test-Port {
    param([int]$Port)
    try {
        $connection = New-Object System.Net.Sockets.TcpClient("localhost", $Port)
        $connection.Close()
        return $true
    } catch {
        return $false
    }
}

# Function to kill process on a port
function Stop-ProcessOnPort {
    param([int]$Port)
    try {
        $processInfo = netstat -ano | findstr ":$Port"
        if ($processInfo) {
            $processInfo -split "`n" | ForEach-Object {
                if ($_ -match '\s+(\d+)\s*$') {
                    $pid = $matches[1]
                    if ($pid -and $pid -ne 0) {
                        try {
                            Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
                            Write-Host "   ✅ Killed process $pid on port $Port" -ForegroundColor Green
                        } catch {
                            Write-Host "   ⚠️  Could not kill process $pid" -ForegroundColor Yellow
                        }
                    }
                }
            }
        }
    } catch {
        Write-Host "   ℹ️  No process found on port $Port" -ForegroundColor Gray
    }
}

# Step 1: Check MongoDB Service
Write-Host "1️⃣  Checking MongoDB service..." -ForegroundColor Yellow
$mongoService = Get-Service -Name MongoDB -ErrorAction SilentlyContinue

if ($null -eq $mongoService) {
    Write-Host "   ❌ MongoDB service not found!" -ForegroundColor Red
    Write-Host "`n   Please install MongoDB:" -ForegroundColor Yellow
    Write-Host "   1. Download from: https://www.mongodb.com/try/download/community" -ForegroundColor White
    Write-Host "   2. Install MongoDB Community Server" -ForegroundColor White
    Write-Host "   3. Ensure 'Install MongoDB as a Service' is checked`n" -ForegroundColor White
    exit 1
} elseif ($mongoService.Status -ne 'Running') {
    Write-Host "   ⚠️  MongoDB service is not running. Starting..." -ForegroundColor Yellow
    try {
        Start-Service -Name MongoDB
        Start-Sleep -Seconds 2
        Write-Host "   ✅ MongoDB service started successfully!" -ForegroundColor Green
    } catch {
        Write-Host "   ❌ Failed to start MongoDB service!" -ForegroundColor Red
        Write-Host "   Try running as Administrator or start manually" -ForegroundColor Yellow
        exit 1
    }
} else {
    Write-Host "   ✅ MongoDB is running!" -ForegroundColor Green
}

# Step 2: Verify MongoDB Database Setup
Write-Host "`n2️⃣  Verifying MongoDB database setup..." -ForegroundColor Yellow
Set-Location -Path "$PSScriptRoot\..\backend"

try {
    $verifyResult = node scripts/verify-mongodb.js
    $verifyExitCode = $LASTEXITCODE
    
    Write-Host $verifyResult
    
    if ($verifyExitCode -ne 0) {
        Write-Host "`n   ⚠️  Database needs setup. Running setup script..." -ForegroundColor Yellow
        node scripts/setup-mongodb.js
        
        if ($LASTEXITCODE -ne 0) {
            Write-Host "   ❌ Database setup failed!" -ForegroundColor Red
            exit 1
        }
        Write-Host "   ✅ Database setup completed!" -ForegroundColor Green
    }
} catch {
    Write-Host "   ❌ Database verification failed: $_" -ForegroundColor Red
    exit 1
}

# Step 3: Clear ports
Write-Host "`n3️⃣  Checking and clearing ports..." -ForegroundColor Yellow
Set-Location -Path $PSScriptRoot\..

# Call the dedicated port clearing script
Write-Host "   Running port clearing script..." -ForegroundColor Yellow
& "$PSScriptRoot\clear-ports.ps1"

# Wait for ports to be fully cleared
Start-Sleep -Seconds 3

# Verify ports are clear
$backendPort = 3001
$frontendPort = 8080

$backendClear = -not (Test-Port -Port $backendPort)
$frontendClear = -not (Test-Port -Port $frontendPort)

if ($backendClear -and $frontendClear) {
    Write-Host "   ✅ All ports cleared successfully!" -ForegroundColor Green
} else {
    Write-Host "   ⚠️  Some ports may still be in use, but continuing..." -ForegroundColor Yellow
}

# Step 4: Install dependencies if needed
Write-Host "`n4️⃣  Checking dependencies..." -ForegroundColor Yellow

if (-not (Test-Path "node_modules")) {
    Write-Host "   Installing frontend dependencies..." -ForegroundColor Yellow
    pnpm install
}

if (-not (Test-Path "backend\node_modules")) {
    Write-Host "   Installing backend dependencies..." -ForegroundColor Yellow
    Set-Location backend
    pnpm install
    Set-Location ..
}

Write-Host "   ✅ Dependencies ready!" -ForegroundColor Green

# Step 5: Start the application
Write-Host "`n5️⃣  Starting application..." -ForegroundColor Yellow
Write-Host "`n" -NoNewline

Write-Host "   📱 Frontend: " -ForegroundColor Cyan -NoNewline
Write-Host "http://localhost:8080" -ForegroundColor White
Write-Host "   🔧 Backend:  " -ForegroundColor Cyan -NoNewline
Write-Host "http://localhost:3001" -ForegroundColor White
Write-Host "   🏥 Health:   " -ForegroundColor Cyan -NoNewline
Write-Host "http://localhost:3001/health" -ForegroundColor White
Write-Host "   📚 API Docs: " -ForegroundColor Cyan -NoNewline
Write-Host "http://localhost:3001/api/v1/docs" -ForegroundColor White

Write-Host "`n   Press Ctrl+C to stop all services`n" -ForegroundColor Gray

# Start with concurrently
try {
    pnpm run dev:full
} catch {
    Write-Host "`n❌ Application startup failed: $_" -ForegroundColor Red
    exit 1
}

