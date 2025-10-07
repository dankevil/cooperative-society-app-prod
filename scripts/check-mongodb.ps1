# Quick MongoDB Status Check Script

Write-Host "`n📊 MongoDB Status Check" -ForegroundColor Cyan
Write-Host "=====================`n" -ForegroundColor Cyan

# Check MongoDB Service
$mongoService = Get-Service -Name MongoDB -ErrorAction SilentlyContinue

if ($null -eq $mongoService) {
    Write-Host "❌ MongoDB service not installed" -ForegroundColor Red
    Write-Host "`nInstall MongoDB from: https://www.mongodb.com/try/download/community`n" -ForegroundColor Yellow
    exit 1
}

Write-Host "Service Status:" -ForegroundColor Yellow
Write-Host "  Name:    $($mongoService.Name)" -ForegroundColor White
Write-Host "  Status:  $($mongoService.Status)" -ForegroundColor $(if ($mongoService.Status -eq 'Running') {'Green'} else {'Red'})
Write-Host "  Display: $($mongoService.DisplayName)`n" -ForegroundColor White

# Check if port 27017 is listening
$port27017 = netstat -ano | findstr ":27017.*LISTENING"

if ($port27017) {
    Write-Host "✅ MongoDB is listening on port 27017" -ForegroundColor Green
} else {
    Write-Host "⚠️  MongoDB is not listening on port 27017" -ForegroundColor Yellow
}

# Check database connection
Write-Host "`nTesting database connection..." -ForegroundColor Yellow

Set-Location -Path "$PSScriptRoot\..\backend"

try {
    $output = node -e "const mongoose = require('mongoose'); mongoose.connect('mongodb://localhost:27017/cooperative_society', {serverSelectionTimeoutMS: 3000}).then(() => { console.log('✅ Connection successful'); process.exit(0); }).catch(err => { console.error('❌ Connection failed:', err.message); process.exit(1); });"
    
    Write-Host $output -ForegroundColor $(if ($LASTEXITCODE -eq 0) {'Green'} else {'Red'})
} catch {
    Write-Host "❌ Connection test failed" -ForegroundColor Red
}

Write-Host ""

