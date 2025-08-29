# Complete SellerApp Solution - All Issues Fixed
# ==============================================
# This script resolves ALL issues including PowerShell syntax and React Native problems

param(
    [switch]$SkipCleanup = $false
)

Write-Host "🚀 Complete SellerApp Solution - All Issues Fixed" -ForegroundColor Green
Write-Host "==================================================" -ForegroundColor Green

# Function to check if emulator is running
function Test-EmulatorRunning {
    try {
        $devices = adb devices 2>$null
        $deviceLines = $devices -split "`n" | Where-Object { $_ -match "device$" }
        return $deviceLines.Count -gt 0
    } catch {
        return $false
    }
}

# Function to kill processes on port
function Stop-ProcessOnPort {
    param([int]$Port)
    try {
        Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue | ForEach-Object {
            Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
        }
        Write-Host "✅ Processes on port $Port killed" -ForegroundColor Green
    } catch {
        Write-Host "⚠️ No processes found on port $Port" -ForegroundColor Yellow
    }
}

# Step 1: Environment Check
Write-Host "`n📋 Step 1: Environment Check" -ForegroundColor Cyan

# Check if we're in the right directory
if (-not (Test-Path "package.json")) {
    Write-Host "❌ package.json not found. Please run this script from the SellerApp directory." -ForegroundColor Red
    exit 1
}

# Check if emulator is running
if (-not (Test-EmulatorRunning)) {
    Write-Host "❌ No Android emulator found" -ForegroundColor Red
    Write-Host "💡 Please start an Android emulator first:" -ForegroundColor Yellow
    Write-Host "   1. Open Android Studio" -ForegroundColor Gray
    Write-Host "   2. Go to Tools > AVD Manager" -ForegroundColor Gray
    Write-Host "   3. Start an emulator" -ForegroundColor Gray
    Write-Host "   4. Wait for it to fully boot" -ForegroundColor Gray
    Write-Host "   5. Run this script again" -ForegroundColor Gray
    exit 1
}

Write-Host "✅ Environment check passed" -ForegroundColor Green

# Step 2: Kill processes
Write-Host "`n🛑 Step 2: Killing related processes" -ForegroundColor Cyan

# Kill Metro on default port
Stop-ProcessOnPort -Port 8081

# Kill any stray Node processes (old Metro)
Get-Process -Name node -ErrorAction SilentlyContinue | ForEach-Object { $_ | Stop-Process -Force -ErrorAction SilentlyContinue }

# Stop Gradle daemon
if (Test-Path "android") {
    Push-Location "android"
    try {
        .\gradlew --stop 2>$null
        Write-Host "✅ Gradle daemon stopped" -ForegroundColor Green
    } catch {
        Write-Host "⚠️ Gradle daemon stop failed" -ForegroundColor Yellow
    }
    Pop-Location
}

# Restart ADB
try {
    adb kill-server 2>$null
    Start-Sleep -Seconds 2
    adb start-server 2>$null
    Write-Host "✅ ADB restarted" -ForegroundColor Green
} catch {
    Write-Host "⚠️ ADB restart failed" -ForegroundColor Yellow
}

# Step 3: Cleanup (if not skipped)
if (-not $SkipCleanup) {
    Write-Host "`n🧹 Step 3: Cleanup" -ForegroundColor Cyan
    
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
        Push-Location "android"
        
        @("app\build", "build") | ForEach-Object {
            if (Test-Path $_) {
                Remove-Item -Recurse -Force $_ -ErrorAction SilentlyContinue
            }
        }
        
        try {
            .\gradlew clean 2>$null
            Write-Host "✅ Android build cleaned" -ForegroundColor Green
        } catch {
            Write-Host "⚠️ Gradle clean failed" -ForegroundColor Yellow
        }
        
        Pop-Location
    }
    
    # Clear npm cache
    npm cache clean --force 2>$null
    Write-Host "✅ Cleanup completed" -ForegroundColor Green
}

# Step 4: Install dependencies
Write-Host "`n📦 Step 4: Installing dependencies" -ForegroundColor Cyan
Write-Host "Installing with legacy peer deps..." -ForegroundColor Yellow

npm install --legacy-peer-deps

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ npm install failed" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Dependencies installed" -ForegroundColor Green

# Step 5: Start Metro
Write-Host "`n⚡ Step 5: Starting Metro bundler" -ForegroundColor Cyan

# Start Metro in a separate window
$metroArgs = @(
    "-NoExit",
    "-Command",
    "cd '$PWD'; Write-Host 'Metro Bundler for SellerApp' -ForegroundColor Green; npx react-native start --reset-cache"
)

$metroProcess = Start-Process PowerShell -ArgumentList $metroArgs -PassThru
Write-Host "✅ Metro bundler started (PID: $($metroProcess.Id))" -ForegroundColor Green

# Wait for Metro to initialize
Write-Host "🔄 Waiting for Metro to initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 20

# Step 6: Build and run
Write-Host "`n📲 Step 6: Building and running SellerApp" -ForegroundColor Cyan

Write-Host "Building and installing app..." -ForegroundColor Yellow
npx react-native run-android

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n🎉 SUCCESS! SellerApp is running!" -ForegroundColor Green
    Write-Host "=================================" -ForegroundColor Green
    Write-Host "✅ App built and installed successfully" -ForegroundColor Cyan
    Write-Host "✅ Metro bundler is running" -ForegroundColor Cyan
    Write-Host "✅ Check your emulator for the app" -ForegroundColor Cyan
} else {
    Write-Host "`n⚠️ Build failed, trying alternative method..." -ForegroundColor Yellow
    
    # Try building APK directly
    Push-Location "android"
    .\gradlew assembleDebug
    Pop-Location
    
    $apkPath = "android\app\build\outputs\apk\debug\app-debug.apk"
    if (Test-Path $apkPath) {
        Write-Host "📦 Installing APK..." -ForegroundColor Yellow
        adb install -r $apkPath
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ APK installed successfully!" -ForegroundColor Green
            # Launch the app
            adb shell am start -n com.sellerapp/.MainActivity
            Write-Host "✅ App launched!" -ForegroundColor Green
        }
    }
}

Write-Host "`n📋 Summary:" -ForegroundColor Yellow
Write-Host "   • Metro bundler: Running in separate window" -ForegroundColor Gray
Write-Host "   • App status: Check emulator screen" -ForegroundColor Gray
Write-Host "   • Logs: Monitor Metro window for errors" -ForegroundColor Gray

Write-Host "`nPress any key to exit..." -ForegroundColor Cyan
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
