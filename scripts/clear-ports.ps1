# PowerShell script to clear ports 3001 and 8080/8081
# This script kills any processes using these ports to prevent conflicts

Write-Host "Clearing ports for development..." -ForegroundColor Yellow

# Function to kill process on a specific port
function Clear-Port {
    param([int]$Port)
    
    try {
        Write-Host "   Checking port $Port..." -ForegroundColor Cyan
        
        # Method 1: Use Get-NetTCPConnection (modern approach)
        $connections = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
        $processes = $connections | Select-Object -ExpandProperty OwningProcess -Unique
        
        # Method 2: Fallback to netstat (legacy approach)
        if (-not $processes) {
            $netstatOutput = netstat -ano | findstr ":$Port "
            if ($netstatOutput) {
                $processes = $netstatOutput -split "`n" | ForEach-Object {
                    if ($_ -match '\s+(\d+)\s*$') {
                        $matches[1]
                    }
                } | Where-Object { $_ -and $_ -ne 0 }
            }
        }
        
        if ($processes) {
            foreach ($processId in $processes) {
                if ($processId -gt 0) {
                    $processInfo = Get-Process -Id $processId -ErrorAction SilentlyContinue
                    if ($processInfo) {
                        Write-Host "   Found process on port $Port : $($processInfo.ProcessName) (PID: $processId)" -ForegroundColor Red
                        try {
                            Stop-Process -Id $processId -Force -ErrorAction Stop
                            Write-Host "   SUCCESS: Killed process $processId on port $Port" -ForegroundColor Green
                        } catch {
                            Write-Host "   WARNING: Could not kill process $processId - $($_.Exception.Message)" -ForegroundColor Yellow
                        }
                    }
                }
            }
        } else {
            Write-Host "   SUCCESS: No process found on port $Port" -ForegroundColor Green
        }
    } catch {
        Write-Host "   ERROR: Error clearing port $Port - $($_.Exception.Message)" -ForegroundColor Red
    }
}

# Kill any lingering node/nodemon processes
Write-Host "`nKilling any lingering node/nodemon processes..." -ForegroundColor Cyan
$nodeProcesses = Get-Process -Name node,nodemon -ErrorAction SilentlyContinue
if ($nodeProcesses) {
    $nodeProcesses | ForEach-Object {
        Write-Host "   Killing $($_.ProcessName) (PID: $($_.Id))" -ForegroundColor Red
        try {
            Stop-Process -Id $_.Id -Force -ErrorAction Stop
            Write-Host "   SUCCESS: Killed $($_.ProcessName) (PID: $($_.Id))" -ForegroundColor Green
        } catch {
            Write-Host "   WARNING: Could not kill $($_.ProcessName) (PID: $($_.Id))" -ForegroundColor Yellow
        }
    }
} else {
    Write-Host "   SUCCESS: No lingering node processes found" -ForegroundColor Green
}

# Additional cleanup - kill any processes that might be holding ports
Write-Host "`nAdditional cleanup for common development processes..." -ForegroundColor Cyan
$processNames = @("node", "nodemon", "npm", "pnpm", "concurrently")
foreach ($processName in $processNames) {
    $processes = Get-Process -Name $processName -ErrorAction SilentlyContinue
    if ($processes) {
        $processes | ForEach-Object {
            Write-Host "   Killing $($_.ProcessName) (PID: $($_.Id))" -ForegroundColor Red
            try {
                Stop-Process -Id $_.Id -Force -ErrorAction Stop
            } catch {
                # Ignore errors for processes that might not exist
            }
        }
    }
}

# Clear backend port (3001)
Write-Host "`nClearing backend port 3001..." -ForegroundColor Cyan
Clear-Port -Port 3001

# Clear frontend ports (8080 and 8081)
Write-Host "`nClearing frontend ports 8080 and 8081..." -ForegroundColor Cyan
Clear-Port -Port 8080
Clear-Port -Port 8081

# Additional cleanup for common development ports
Write-Host "`nClearing additional development ports..." -ForegroundColor Cyan
Clear-Port -Port 3000  # Common React dev port
Clear-Port -Port 5173  # Vite default port

# Wait for processes to fully terminate
Write-Host "`nWaiting for processes to fully terminate..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

# Final verification - check if ports are actually free
Write-Host "`nVerifying ports are free..." -ForegroundColor Cyan
$portsToCheck = @(3001, 8080, 8081, 3000, 5173)
$allPortsFree = $true

foreach ($port in $portsToCheck) {
    $connections = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
    if ($connections) {
        Write-Host "   WARNING: Port $port is still in use" -ForegroundColor Yellow
        $allPortsFree = $false
    } else {
        Write-Host "   SUCCESS: Port $port is free" -ForegroundColor Green
    }
}

if ($allPortsFree) {
    Write-Host "`nSUCCESS: All ports cleared successfully!" -ForegroundColor Green
} else {
    Write-Host "`nWARNING: Some ports may still be in use" -ForegroundColor Yellow
}

Write-Host "You can now run 'pnpm run dev' safely." -ForegroundColor Yellow