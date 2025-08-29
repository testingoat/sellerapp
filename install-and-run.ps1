# Seller App Emulator Installation and Testing Script
# ================================================================
# This script installs and runs the Seller App on Android emulator
# Run this script in PowerShell as Administrator for best results
# ================================================================

Write-Host "🚀 Seller App Emulator Installation Script" -ForegroundColor Green
Write-Host "=============================================" -ForegroundColor Green

# Step 1: Environment Check
Write-Host "📋 Step 1: Environment Verification" -ForegroundColor Cyan
Write-Host "Current Directory: $(Get-Location)" -ForegroundColor Gray

# Check Node.js
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js not found. Please install Node.js 18+" -ForegroundColor Red
    exit 1
}

# Check Android SDK
if ($env:ANDROID_HOME) {
    Write-Host "✅ Android SDK: $env:ANDROID_HOME" -ForegroundColor Green
} else {
    Write-Host "⚠️ ANDROID_HOME not set. Please set Android SDK path." -ForegroundColor Yellow
    Write-Host "   Example: set ANDROID_HOME=C:\Users\YourUser\AppData\Local\Android\Sdk" -ForegroundColor Gray
}

# Step 2: Check for Connected Devices/Emulators
Write-Host "`n📱 Step 2: Android Device Check" -ForegroundColor Cyan
try {
    $devices = adb devices
    $deviceLines = $devices -split "`n" | Where-Object { $_ -match "device$" }
    
    if ($deviceLines.Count -gt 0) {
        Write-Host "✅ Found $($deviceLines.Count) connected device(s):" -ForegroundColor Green
        foreach ($device in $deviceLines) {
            Write-Host "   - $device" -ForegroundColor Gray
        }
    } else {
        Write-Host "❌ No Android devices/emulators found" -ForegroundColor Red
        Write-Host "💡 Please start an Android emulator first:" -ForegroundColor Yellow
        Write-Host "   1. Open Android Studio" -ForegroundColor Gray
        Write-Host "   2. Go to Tools > AVD Manager" -ForegroundColor Gray
        Write-Host "   3. Start an existing virtual device or create a new one" -ForegroundColor Gray
        Write-Host "   4. Wait for emulator to fully boot" -ForegroundColor Gray
        Write-Host "`n⏳ Once emulator is ready, run this script again." -ForegroundColor Cyan
        exit 1
    }
} catch {
    Write-Host "❌ ADB not found. Please check Android SDK installation." -ForegroundColor Red
    exit 1
}

# Step 3: Navigate to SellerApp Directory
Write-Host "`n📂 Step 3: Navigating to SellerApp" -ForegroundColor Cyan
if (Test-Path "SellerApp") {
    Set-Location "SellerApp"
    Write-Host "✅ Changed to SellerApp directory" -ForegroundColor Green
} else {
    Write-Host "❌ SellerApp directory not found in current location" -ForegroundColor Red
    Write-Host "💡 Please ensure you're in the project root directory" -ForegroundColor Yellow
    exit 1
}

# Step 4: Install Dependencies (if needed)
Write-Host "`n📦 Step 4: Dependency Check" -ForegroundColor Cyan
if (Test-Path "node_modules") {
    Write-Host "✅ Dependencies already installed" -ForegroundColor Green
} else {
    Write-Host "📥 Installing dependencies..." -ForegroundColor Yellow
    npm install --legacy-peer-deps
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Dependency installation failed" -ForegroundColor Red
        exit 1
    }
    Write-Host "✅ Dependencies installed" -ForegroundColor Green
}

# Step 5: Clean Previous Builds
Write-Host "`n🧹 Step 5: Cleaning Previous Builds" -ForegroundColor Cyan
Write-Host "Cleaning Android build cache..." -ForegroundColor Yellow
Set-Location "android"
try {
    .\gradlew clean
    Write-Host "✅ Android build cleaned" -ForegroundColor Green
} catch {
    Write-Host "⚠️ Gradle clean failed, continuing..." -ForegroundColor Yellow
}
Set-Location ".."

# Step 6: Start Metro Bundler
Write-Host "`n⚡ Step 6: Starting Metro Bundler" -ForegroundColor Cyan
Write-Host "Starting Metro bundler in background..." -ForegroundColor Yellow

# Start Metro in a new PowerShell window
$metroJob = Start-Process PowerShell -ArgumentList "-Command", "cd '$PWD'; npx react-native start --reset-cache; Read-Host 'Press Enter to close Metro bundler'" -WindowStyle Normal -PassThru
Start-Sleep -Seconds 10

Write-Host "✅ Metro bundler started (Process ID: $($metroJob.Id))" -ForegroundColor Green
Write-Host "🔄 Waiting for Metro to initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 15

# Step 7: Install App on Emulator
Write-Host "`n📲 Step 7: Installing Seller App" -ForegroundColor Cyan
Write-Host "Building and installing app on emulator..." -ForegroundColor Yellow

try {
    # Method 1: Use React Native CLI
    Write-Host "Attempting React Native CLI installation..." -ForegroundColor Gray
    npx react-native run-android
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ App installed successfully via React Native CLI" -ForegroundColor Green
    } else {
        # Method 2: Direct APK installation
        Write-Host "React Native CLI failed, trying direct APK installation..." -ForegroundColor Yellow
        $apkPath = "android\app\build\outputs\apk\debug\app-debug.apk"
        
        if (Test-Path $apkPath) {
            adb install -r $apkPath
            if ($LASTEXITCODE -eq 0) {
                Write-Host "✅ App installed successfully via APK" -ForegroundColor Green
            } else {
                Write-Host "❌ APK installation failed" -ForegroundColor Red
            }
        } else {
            Write-Host "❌ APK not found. Building APK..." -ForegroundColor Red
            Set-Location "android"
            .\gradlew assembleDebug
            Set-Location ".."
            
            if (Test-Path $apkPath) {
                adb install -r $apkPath
                Write-Host "✅ App built and installed" -ForegroundColor Green
            } else {
                Write-Host "❌ Build failed" -ForegroundColor Red
                exit 1
            }
        }
    }
} catch {
    Write-Host "❌ Installation process failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Step 8: Launch App
Write-Host "`n🚀 Step 8: Launching Seller App" -ForegroundColor Cyan
try {
    adb shell am start -n com.sellerapp/.MainActivity
    Write-Host "✅ Seller App launched on emulator" -ForegroundColor Green
} catch {
    Write-Host "⚠️ Auto-launch failed. Please manually open the app on emulator." -ForegroundColor Yellow
    Write-Host "   Look for 'Seller Dashboard' or 'SellerApp' in the app drawer" -ForegroundColor Gray
}

# Step 9: Verification
Write-Host "`n✅ Step 9: Installation Complete!" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host "🎉 Seller App Installation Summary:" -ForegroundColor Cyan
Write-Host "   📱 App installed on emulator" -ForegroundColor Gray
Write-Host "   ⚡ Metro bundler running" -ForegroundColor Gray
Write-Host "   🔗 App configured for cloud backend" -ForegroundColor Gray
Write-Host "`n🔍 Next Steps:" -ForegroundColor Yellow
Write-Host "   1. Check the emulator screen for the Seller App" -ForegroundColor Gray
Write-Host "   2. Test the app by trying to log in" -ForegroundColor Gray
Write-Host "   3. If login fails, check backend server status" -ForegroundColor Gray
Write-Host "   4. Monitor Metro bundler for any errors" -ForegroundColor Gray

Write-Host "`n📊 Troubleshooting:" -ForegroundColor Yellow
Write-Host "   • If app crashes: Check Metro bundler logs" -ForegroundColor Gray
Write-Host "   • If login fails: Verify backend server is running" -ForegroundColor Gray
Write-Host "   • If build fails: Try cleaning and rebuilding" -ForegroundColor Gray
Write-Host "   • For permission issues: Check emulator network settings" -ForegroundColor Gray

Write-Host "`n🔧 Backend Server Info:" -ForegroundColor Yellow
Write-Host "   API URL: https://api.goatgoat.xyz/api" -ForegroundColor Gray
Write-Host "   App Type: Seller Dashboard" -ForegroundColor Gray
Write-Host "   Package: com.sellerapp" -ForegroundColor Gray

Write-Host "`nPress any key to exit..." -ForegroundColor Cyan
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")