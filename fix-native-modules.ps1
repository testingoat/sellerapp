# React Native Native Modules Fix Script
# =====================================
# This script fixes common React Native native module linking issues
# Specifically addresses RNGestureHandlerModule and RNCSafeAreaProvider errors

Write-Host "🔧 React Native Native Modules Fix Script" -ForegroundColor Green
Write-Host "===========================================" -ForegroundColor Green

# Step 1: Environment Check
Write-Host "`n📋 Step 1: Environment Check" -ForegroundColor Cyan
$currentDir = Get-Location
Write-Host "Current Directory: $currentDir" -ForegroundColor Gray

# Verify we're in the SellerApp directory
if (-not (Test-Path "package.json")) {
    Write-Host "❌ package.json not found. Please run this script from the SellerApp directory." -ForegroundColor Red
    exit 1
}

# Check if this is a React Native project
$packageJson = Get-Content "package.json" | ConvertFrom-Json
if (-not $packageJson.dependencies."react-native") {
    Write-Host "❌ This doesn't appear to be a React Native project." -ForegroundColor Red
    exit 1
}

Write-Host "✅ React Native project detected" -ForegroundColor Green

# Step 2: Stop Metro and clear processes
Write-Host "`n🛑 Step 2: Stopping Metro and clearing processes" -ForegroundColor Cyan
Write-Host "Killing Metro processes on port 8081..." -ForegroundColor Yellow

Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue | ForEach-Object {
    $processId = $_.OwningProcess
    Write-Host "Killing process $processId" -ForegroundColor Gray
    Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
}

# Kill any node processes that might be running Metro
Get-Process -Name "node" -ErrorAction SilentlyContinue | Where-Object {
    $_.CommandLine -like "*metro*" -or $_.CommandLine -like "*react-native*"
} | ForEach-Object {
    Write-Host "Killing Metro process: $($_.Id)" -ForegroundColor Gray
    Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
}

Write-Host "✅ Processes cleared" -ForegroundColor Green

# Step 3: Clean Metro cache
Write-Host "`n🧹 Step 3: Cleaning Metro cache" -ForegroundColor Cyan
Write-Host "Clearing Metro bundler cache..." -ForegroundColor Yellow

try {
    npx react-native start --reset-cache --port 8081 &
    Start-Sleep -Seconds 3
    Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue | ForEach-Object {
        Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
    }
    Write-Host "✅ Metro cache cleared" -ForegroundColor Green
} catch {
    Write-Host "⚠️ Metro cache clear failed, continuing..." -ForegroundColor Yellow
}

# Step 4: Clean node_modules and reinstall
Write-Host "`n📦 Step 4: Cleaning and reinstalling dependencies" -ForegroundColor Cyan
Write-Host "Removing node_modules..." -ForegroundColor Yellow

if (Test-Path "node_modules") {
    Remove-Item -Recurse -Force "node_modules" -ErrorAction SilentlyContinue
    Write-Host "✅ node_modules removed" -ForegroundColor Green
} else {
    Write-Host "✅ node_modules already clean" -ForegroundColor Green
}

if (Test-Path "package-lock.json") {
    Remove-Item -Force "package-lock.json" -ErrorAction SilentlyContinue
    Write-Host "✅ package-lock.json removed" -ForegroundColor Green
}

Write-Host "Installing dependencies with legacy peer deps..." -ForegroundColor Yellow
npm install --legacy-peer-deps

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ npm install failed" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Dependencies installed" -ForegroundColor Green

# Step 5: Clean Android build
Write-Host "`n🧹 Step 5: Cleaning Android build" -ForegroundColor Cyan
Write-Host "Cleaning Android build cache..." -ForegroundColor Yellow

if (Test-Path "android") {
    Set-Location "android"
    
    # Clean Gradle cache
    try {
        .\gradlew clean
        Write-Host "✅ Gradle clean completed" -ForegroundColor Green
    } catch {
        Write-Host "⚠️ Gradle clean failed, continuing..." -ForegroundColor Yellow
    }
    
    # Remove build directories
    if (Test-Path "app\build") {
        Remove-Item -Recurse -Force "app\build" -ErrorAction SilentlyContinue
        Write-Host "✅ Android app build directory removed" -ForegroundColor Green
    }
    
    if (Test-Path "build") {
        Remove-Item -Recurse -Force "build" -ErrorAction SilentlyContinue
        Write-Host "✅ Android build directory removed" -ForegroundColor Green
    }
    
    Set-Location ".."
} else {
    Write-Host "⚠️ Android directory not found" -ForegroundColor Yellow
}

# Step 6: Clear React Native cache
Write-Host "`n🧹 Step 6: Clearing React Native cache" -ForegroundColor Cyan
Write-Host "Clearing React Native cache..." -ForegroundColor Yellow

# Clear npm cache
npm cache clean --force

# Clear React Native cache directories
$tempDir = $env:TEMP
$cacheDirectories = @(
    "$env:APPDATA\npm-cache",
    "$tempDir\react-native-*",
    "$tempDir\metro-*",
    "$env:LOCALAPPDATA\Temp\react-native-*"
)

foreach ($dir in $cacheDirectories) {
    if (Test-Path $dir) {
        Remove-Item -Recurse -Force $dir -ErrorAction SilentlyContinue
        Write-Host "Cleared cache: $dir" -ForegroundColor Gray
    }
}

Write-Host "✅ React Native cache cleared" -ForegroundColor Green

Write-Host "`n✅ Native Modules Fix Complete!" -ForegroundColor Green
Write-Host "===============================" -ForegroundColor Green
Write-Host "🎉 All cleaning and fixing steps completed!" -ForegroundColor Cyan
Write-Host "`n🔍 Next Steps:" -ForegroundColor Yellow
Write-Host "   1. Run: npx react-native run-android" -ForegroundColor Gray
Write-Host "   2. If issues persist, restart your computer" -ForegroundColor Gray
Write-Host "   3. Make sure Android emulator is running" -ForegroundColor Gray
Write-Host "   4. Check that ANDROID_HOME is properly set" -ForegroundColor Gray

Write-Host "`nPress any key to exit..." -ForegroundColor Cyan
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
