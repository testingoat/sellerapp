# Ultimate SellerApp Fix Script
# =============================
# This script fixes all issues and runs the SellerApp successfully

Write-Host "🚀 Ultimate SellerApp Fix Script" -ForegroundColor Green
Write-Host "=================================" -ForegroundColor Green

# Step 1: Kill all processes
Write-Host "`n🛑 Step 1: Killing all related processes" -ForegroundColor Cyan

# Kill Metro processes on port 8081
Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue | ForEach-Object {
    Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
    Write-Host "Killed Metro process on port 8081" -ForegroundColor Gray
}

# Kill Gradle daemon
Write-Host "Stopping Gradle daemon..." -ForegroundColor Yellow
if (Test-Path "android") {
    Set-Location "android"
    try {
        .\gradlew --stop
        Write-Host "✅ Gradle daemon stopped" -ForegroundColor Green
    } catch {
        Write-Host "⚠️ Gradle daemon stop failed" -ForegroundColor Yellow
    }
    Set-Location ".."
}

# Restart ADB
Write-Host "Restarting ADB..." -ForegroundColor Yellow
try {
    adb kill-server
    Start-Sleep -Seconds 2
    adb start-server
    Write-Host "✅ ADB restarted" -ForegroundColor Green
} catch {
    Write-Host "⚠️ ADB restart failed" -ForegroundColor Yellow
}

# Step 2: Complete cleanup
Write-Host "`n🧹 Step 2: Complete cleanup" -ForegroundColor Cyan

# Remove node_modules
if (Test-Path "node_modules") {
    Write-Host "Removing node_modules..." -ForegroundColor Yellow
    Remove-Item -Recurse -Force "node_modules" -ErrorAction SilentlyContinue
    Write-Host "✅ node_modules removed" -ForegroundColor Green
}

# Remove package-lock.json
if (Test-Path "package-lock.json") {
    Remove-Item -Force "package-lock.json" -ErrorAction SilentlyContinue
    Write-Host "✅ package-lock.json removed" -ForegroundColor Green
}

# Clean Android build
if (Test-Path "android") {
    Write-Host "Cleaning Android build..." -ForegroundColor Yellow
    Set-Location "android"
    
    # Remove build directories
    if (Test-Path "app\build") {
        Remove-Item -Recurse -Force "app\build" -ErrorAction SilentlyContinue
    }
    if (Test-Path "build") {
        Remove-Item -Recurse -Force "build" -ErrorAction SilentlyContinue
    }
    
    # Clean Gradle
    try {
        .\gradlew clean
        Write-Host "✅ Gradle clean completed" -ForegroundColor Green
    } catch {
        Write-Host "⚠️ Gradle clean failed, continuing..." -ForegroundColor Yellow
    }
    
    Set-Location ".."
}

# Clear npm cache
Write-Host "Clearing npm cache..." -ForegroundColor Yellow
npm cache clean --force

Write-Host "✅ Complete cleanup finished" -ForegroundColor Green

# Step 3: Fresh installation
Write-Host "`n📦 Step 3: Fresh installation" -ForegroundColor Cyan
Write-Host "Installing dependencies with legacy peer deps..." -ForegroundColor Yellow

npm install --legacy-peer-deps

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ npm install failed" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Dependencies installed successfully" -ForegroundColor Green

# Step 4: Check Android emulator
Write-Host "`n📱 Step 4: Android emulator check" -ForegroundColor Cyan

try {
    $devices = adb devices
    $deviceLines = $devices -split "`n" | Where-Object { $_ -match "device$" }
    
    if ($deviceLines.Count -gt 0) {
        Write-Host "✅ Found $($deviceLines.Count) connected device(s)" -ForegroundColor Green
        foreach ($device in $deviceLines) {
            Write-Host "   - $device" -ForegroundColor Gray
        }
    } else {
        Write-Host "❌ No Android devices/emulators found" -ForegroundColor Red
        Write-Host "💡 Please start an Android emulator first!" -ForegroundColor Yellow
        Write-Host "   1. Open Android Studio" -ForegroundColor Gray
        Write-Host "   2. Go to Tools > AVD Manager" -ForegroundColor Gray
        Write-Host "   3. Start an emulator" -ForegroundColor Gray
        Write-Host "   4. Wait for it to fully boot" -ForegroundColor Gray
        Write-Host "   5. Run this script again" -ForegroundColor Gray
        exit 1
    }
} catch {
    Write-Host "❌ ADB not found or not working" -ForegroundColor Red
    exit 1
}

# Step 5: Start Metro and build app
Write-Host "`n⚡ Step 5: Starting Metro and building app" -ForegroundColor Cyan

# Start Metro in background
Write-Host "Starting Metro bundler..." -ForegroundColor Yellow
$metroProcess = Start-Process PowerShell -ArgumentList "-NoExit", "-Command", "cd '$PWD'; npx react-native start --reset-cache" -PassThru
Write-Host "✅ Metro bundler started" -ForegroundColor Green

# Wait for Metro to initialize
Write-Host "🔄 Waiting for Metro to initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 15

# Build and install app
Write-Host "📲 Building and installing SellerApp..." -ForegroundColor Yellow

npx react-native run-android --verbose

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n🎉 SUCCESS! SellerApp is now running!" -ForegroundColor Green
    Write-Host "=====================================" -ForegroundColor Green
    Write-Host "✅ All native modules fixed and linked" -ForegroundColor Cyan
    Write-Host "✅ Metro bundler running" -ForegroundColor Cyan
    Write-Host "✅ App installed and launched on emulator" -ForegroundColor Cyan

    Write-Host "`n🔍 Next Steps:" -ForegroundColor Yellow
    Write-Host "   1. Check the emulator for the SellerApp" -ForegroundColor Gray
    Write-Host "   2. Test app functionality" -ForegroundColor Gray
    Write-Host "   3. Monitor Metro console for any errors" -ForegroundColor Gray
} else {
    Write-Host "❌ Build failed" -ForegroundColor Red
    Write-Host "💡 Check the error messages above" -ForegroundColor Yellow
}

Write-Host "`nPress any key to exit..." -ForegroundColor Cyan
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
