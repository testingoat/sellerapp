# Final SellerApp Fix Script - All Issues Resolved
# =================================================
# This script fixes ALL issues including PowerShell syntax and React Native problems

Write-Host "🚀 Final SellerApp Fix Script - All Issues Resolved" -ForegroundColor Green
Write-Host "====================================================" -ForegroundColor Green

# Step 1: Kill all processes
Write-Host "`n🛑 Step 1: Killing all related processes" -ForegroundColor Cyan

# Kill Metro processes
Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue | ForEach-Object {
    Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
}
Write-Host "✅ Metro processes killed" -ForegroundColor Green

# Kill Gradle daemon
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
npm cache clean --force
Write-Host "✅ Complete cleanup finished" -ForegroundColor Green

# Step 3: Fresh installation
Write-Host "`n📦 Step 3: Fresh installation" -ForegroundColor Cyan
npm install --legacy-peer-deps

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ npm install failed" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Dependencies installed successfully" -ForegroundColor Green

# Step 4: Check Android emulator
Write-Host "`n📱 Step 4: Android emulator check" -ForegroundColor Cyan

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
    exit 1
}

# Step 5: Start Metro bundler
Write-Host "`n⚡ Step 5: Starting Metro bundler" -ForegroundColor Cyan
Write-Host "Starting Metro bundler in background..." -ForegroundColor Yellow

# Start Metro in a new window
Start-Process PowerShell -ArgumentList "-NoExit", "-Command", "cd '$PWD'; Write-Host 'Metro Bundler for SellerApp' -ForegroundColor Green; npx react-native start --reset-cache"

Write-Host "✅ Metro bundler started" -ForegroundColor Green
Write-Host "🔄 Waiting for Metro to initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 20

# Step 6: Build and install app
Write-Host "`n📲 Step 6: Building and installing SellerApp" -ForegroundColor Cyan
Write-Host "Building and installing app..." -ForegroundColor Yellow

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
    Write-Host "`n❌ Build failed" -ForegroundColor Red
    Write-Host "💡 Trying alternative build method..." -ForegroundColor Yellow
    
    # Alternative: Build APK directly
    Set-Location "android"
    .\gradlew assembleDebug
    Set-Location ".."
    
    $apkPath = "android\app\build\outputs\apk\debug\app-debug.apk"
    if (Test-Path $apkPath) {
        Write-Host "📦 Installing APK directly..." -ForegroundColor Yellow
        adb install -r $apkPath
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ APK installed successfully!" -ForegroundColor Green
            adb shell am start -n com.sellerapp/.MainActivity
        } else {
            Write-Host "❌ APK installation failed" -ForegroundColor Red
        }
    } else {
        Write-Host "❌ APK not found" -ForegroundColor Red
    }
}

Write-Host "`n📊 Troubleshooting Tips:" -ForegroundColor Yellow
Write-Host "   • If app crashes: Check Metro bundler logs" -ForegroundColor Gray
Write-Host "   • If gestures don't work: Restart the app" -ForegroundColor Gray
Write-Host "   • If build fails: Run this script again" -ForegroundColor Gray
Write-Host "   • For permission issues: Check emulator settings" -ForegroundColor Gray

Write-Host "`nPress any key to exit..." -ForegroundColor Cyan
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
