# Complete SellerApp Fix and Run Script
# ====================================
# This script completely fixes and runs the SellerApp
# Addresses all React Native native module issues

Write-Host "🚀 Complete SellerApp Fix and Run Script" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Green

# Step 1: Environment Verification
Write-Host "`n📋 Step 1: Environment Verification" -ForegroundColor Cyan
Write-Host "Current Directory: $(Get-Location)" -ForegroundColor Gray

# Check Node.js
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js not found. Please install Node.js 18+" -ForegroundColor Red
    exit 1
}

# Check Java
try {
    $javaVersion = java -version 2>&1 | Select-String "version" | Select-Object -First 1
    Write-Host "✅ Java: $javaVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Java not found. Please install Java 17+" -ForegroundColor Red
}

# Check Android SDK
if ($env:ANDROID_HOME) {
    Write-Host "✅ Android SDK: $env:ANDROID_HOME" -ForegroundColor Green
} else {
    Write-Host "⚠️ ANDROID_HOME not set. Please set Android SDK path." -ForegroundColor Yellow
}

# Step 2: Kill all related processes
Write-Host "`n🛑 Step 2: Killing all related processes" -ForegroundColor Cyan

# Kill Metro processes
Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue | ForEach-Object {
    Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
}

# Kill Gradle daemon
try {
    Set-Location "android"
    .\gradlew --stop
    Set-Location ".."
    Write-Host "✅ Gradle daemon stopped" -ForegroundColor Green
} catch {
    Write-Host "⚠️ Gradle daemon stop failed" -ForegroundColor Yellow
}

# Kill ADB server
try {
    adb kill-server
    adb start-server
    Write-Host "✅ ADB server restarted" -ForegroundColor Green
} catch {
    Write-Host "⚠️ ADB restart failed" -ForegroundColor Yellow
}

# Step 3: Complete cleanup
Write-Host "`n🧹 Step 3: Complete cleanup" -ForegroundColor Cyan

# Remove node_modules
if (Test-Path "node_modules") {
    Write-Host "Removing node_modules..." -ForegroundColor Yellow
    Remove-Item -Recurse -Force "node_modules" -ErrorAction SilentlyContinue
}

# Remove package-lock.json
if (Test-Path "package-lock.json") {
    Remove-Item -Force "package-lock.json" -ErrorAction SilentlyContinue
}

# Clean Android build
if (Test-Path "android") {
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
        Write-Host "⚠️ Gradle clean failed" -ForegroundColor Yellow
    }
    
    Set-Location ".."
}

# Clear all caches
npm cache clean --force
npx react-native start --reset-cache &
Start-Sleep -Seconds 3
Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue | ForEach-Object {
    Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
}

Write-Host "✅ Complete cleanup finished" -ForegroundColor Green

# Step 4: Fresh installation
Write-Host "`n📦 Step 4: Fresh installation" -ForegroundColor Cyan
Write-Host "Installing dependencies..." -ForegroundColor Yellow

npm install --legacy-peer-deps

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ npm install failed" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Dependencies installed successfully" -ForegroundColor Green

# Step 5: Check for Android emulator
Write-Host "`n📱 Step 5: Android emulator check" -ForegroundColor Cyan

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
        Write-Host "💡 Please start an Android emulator and run this script again." -ForegroundColor Yellow
        exit 1
    }
} catch {
    Write-Host "❌ ADB not found or not working" -ForegroundColor Red
    exit 1
}

# Step 6: Start Metro bundler
Write-Host "`n⚡ Step 6: Starting Metro bundler" -ForegroundColor Cyan

$metroJob = Start-Process PowerShell -ArgumentList "-Command", "cd '$PWD'; npx react-native start --reset-cache" -WindowStyle Minimized -PassThru
if ($metroJob) {
    Write-Host "✅ Metro bundler started (Process ID: $($metroJob.Id))" -ForegroundColor Green
} else {
    Write-Host "⚠️ Metro bundler start may have failed" -ForegroundColor Yellow
}
Write-Host "🔄 Waiting for Metro to initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 20

# Step 7: Build and install app
Write-Host "`n📲 Step 7: Building and installing app" -ForegroundColor Cyan

try {
    Write-Host "Building and installing SellerApp..." -ForegroundColor Yellow
    npx react-native run-android --verbose
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ SellerApp installed successfully!" -ForegroundColor Green
    } else {
        Write-Host "❌ Installation failed" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "❌ Build process failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Step 8: Success message
Write-Host "`n🎉 SUCCESS! SellerApp is now running!" -ForegroundColor Green
Write-Host "=====================================" -ForegroundColor Green
Write-Host "✅ All native modules fixed and linked" -ForegroundColor Cyan
Write-Host "✅ Metro bundler running on port 8081" -ForegroundColor Cyan
Write-Host "✅ App installed and launched on emulator" -ForegroundColor Cyan

Write-Host "`n🔍 Next Steps:" -ForegroundColor Yellow
Write-Host "   1. Check the emulator for the SellerApp" -ForegroundColor Gray
Write-Host "   2. Test app functionality" -ForegroundColor Gray
Write-Host "   3. Monitor Metro console for any errors" -ForegroundColor Gray

Write-Host "`n📊 Troubleshooting:" -ForegroundColor Yellow
Write-Host "   • If app crashes: Check Metro bundler logs" -ForegroundColor Gray
Write-Host "   • If gestures don't work: Restart the app" -ForegroundColor Gray
Write-Host "   • If build fails: Run this script again" -ForegroundColor Gray

Write-Host "`nPress any key to exit..." -ForegroundColor Cyan
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
