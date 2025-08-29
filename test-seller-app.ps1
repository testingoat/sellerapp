# Seller App Comprehensive Testing Script
# PowerShell script for testing the React Native Seller App

param(
    [Parameter(Mandatory=$false)]
    [ValidateSet("basic", "full", "emulator", "build")]
    [string]$TestType = "basic",
    
    [Parameter(Mandatory=$false)]
    [switch]$ResetCache,
    
    [Parameter(Mandatory=$false)]
    [switch]$CleanBuild
)

Write-Host "🚀 Seller App Testing Protocol" -ForegroundColor Green
Write-Host "=============================" -ForegroundColor Green
Write-Host "Test Type: $TestType" -ForegroundColor Yellow
Write-Host "Reset Cache: $ResetCache" -ForegroundColor Yellow
Write-Host "Clean Build: $CleanBuild" -ForegroundColor Yellow
Write-Host ""

function Test-Prerequisites {
    Write-Host "🔍 Checking Prerequisites..." -ForegroundColor Blue
    
    # Check Node.js
    try {
        $nodeVersion = node --version
        Write-Host "✅ Node.js: $nodeVersion" -ForegroundColor Green
    } catch {
        Write-Host "❌ Node.js not found" -ForegroundColor Red
        return $false
    }
    
    # Check React Native CLI
    try {
        $rnVersion = npx react-native --version
        Write-Host "✅ React Native CLI available" -ForegroundColor Green
    } catch {
        Write-Host "❌ React Native CLI not found" -ForegroundColor Red
        return $false
    }
    
    # Check Android SDK
    if ($env:ANDROID_HOME) {
        Write-Host "✅ Android SDK: $env:ANDROID_HOME" -ForegroundColor Green
    } else {
        Write-Host "⚠️  ANDROID_HOME not set" -ForegroundColor Yellow
    }
    
    return $true
}

function Test-Dependencies {
    Write-Host "📦 Testing Dependencies..." -ForegroundColor Blue
    
    # Check if node_modules exists
    if (Test-Path "node_modules") {
        Write-Host "✅ Dependencies installed" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Dependencies not installed. Installing..." -ForegroundColor Yellow
        npm install --legacy-peer-deps
        if ($LASTEXITCODE -ne 0) {
            Write-Host "❌ Dependency installation failed" -ForegroundColor Red
            return $false
        }
        Write-Host "✅ Dependencies installed successfully" -ForegroundColor Green
    }
    
    return $true
}

function Test-TypeScript {
    Write-Host "🔧 Testing TypeScript Compilation..." -ForegroundColor Blue
    
    npx tsc --noEmit
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ TypeScript compilation successful" -ForegroundColor Green
        return $true
    } else {
        Write-Host "❌ TypeScript compilation failed" -ForegroundColor Red
        return $false
    }
}

function Test-ESLint {
    Write-Host "🔍 Running ESLint..." -ForegroundColor Blue
    
    npx eslint src/ --ext .ts,.tsx --format compact
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ ESLint passed" -ForegroundColor Green
        return $true
    } else {
        Write-Host "⚠️  ESLint found issues (non-blocking)" -ForegroundColor Yellow
        return $true
    }
}

function Test-MetroBundler {
    Write-Host "⚡ Testing Metro Bundler..." -ForegroundColor Blue
    
    if ($ResetCache) {
        Write-Host "🧹 Resetting Metro cache..." -ForegroundColor Yellow
        npx react-native start --reset-cache --no-interactive &
    } else {
        npx react-native start --no-interactive &
    }
    
    $metroJob = Get-Job | Where-Object {$_.Command -like "*react-native start*"} | Select-Object -Last 1
    
    if ($metroJob) {
        Write-Host "✅ Metro bundler started (Job ID: $($metroJob.Id))" -ForegroundColor Green
        Start-Sleep -Seconds 5
        
        # Stop Metro for now
        Stop-Job $metroJob.Id
        Remove-Job $metroJob.Id
        return $true
    } else {
        Write-Host "❌ Metro bundler failed to start" -ForegroundColor Red
        return $false
    }
}

function Test-AndroidBuild {
    Write-Host "🔨 Testing Android Build..." -ForegroundColor Blue
    
    Push-Location "android"
    
    try {
        if ($CleanBuild) {
            Write-Host "🧹 Cleaning Android build..." -ForegroundColor Yellow
            .\gradlew clean
        }
        
        Write-Host "📱 Building debug APK..." -ForegroundColor Blue
        .\gradlew assembleDebug
        
        if ($LASTEXITCODE -eq 0) {
            $apkPath = "app\build\outputs\apk\debug\app-debug.apk"
            if (Test-Path $apkPath) {
                $apkSize = (Get-Item $apkPath).Length / 1MB
                Write-Host "✅ Debug APK built successfully ($($apkSize.ToString("0.00")) MB)" -ForegroundColor Green
                return $true
            } else {
                Write-Host "❌ APK file not found" -ForegroundColor Red
                return $false
            }
        } else {
            Write-Host "❌ Android build failed" -ForegroundColor Red
            return $false
        }
    } finally {
        Pop-Location
    }
}

function Test-EmulatorConnection {
    Write-Host "📱 Testing Emulator Connection..." -ForegroundColor Blue
    
    # Check ADB devices
    $devices = adb devices
    $connectedDevices = $devices | Select-String "device$" | Measure-Object
    
    if ($connectedDevices.Count -gt 0) {
        Write-Host "✅ Found $($connectedDevices.Count) connected device(s)" -ForegroundColor Green
        
        # Check if emulator is fully booted
        $bootComplete = adb shell getprop sys.boot_completed 2>$null
        $devBootComplete = adb shell getprop dev.bootcomplete 2>$null
        
        if ($bootComplete -eq "1" -and $devBootComplete -eq "1") {
            Write-Host "✅ Emulator is fully booted and ready" -ForegroundColor Green
            return $true
        } else {
            Write-Host "⚠️  Emulator is connected but not fully booted" -ForegroundColor Yellow
            Write-Host "   sys.boot_completed: $bootComplete" -ForegroundColor Gray
            Write-Host "   dev.bootcomplete: $devBootComplete" -ForegroundColor Gray
            return $false
        }
    } else {
        Write-Host "❌ No connected devices found" -ForegroundColor Red
        Write-Host "💡 Please start an Android emulator or connect a device" -ForegroundColor Cyan
        return $false
    }
}

function Test-AppInstallation {
    Write-Host "📲 Testing App Installation..." -ForegroundColor Blue
    
    # Start Metro bundler
    Write-Host "⚡ Starting Metro bundler..." -ForegroundColor Blue
    Start-Process PowerShell -ArgumentList "-Command", "cd '$PWD'; npx react-native start --reset-cache" -WindowStyle Minimized
    Start-Sleep -Seconds 10
    
    # Install app on emulator
    Write-Host "📱 Installing app on emulator..." -ForegroundColor Blue
    npx react-native run-android
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ App installation successful" -ForegroundColor Green
        Write-Host "💡 Check your emulator to verify app is running" -ForegroundColor Cyan
        return $true
    } else {
        Write-Host "❌ App installation failed" -ForegroundColor Red
        return $false
    }
}

function Show-TestSummary {
    param($results)
    
    Write-Host ""
    Write-Host "📋 Test Summary" -ForegroundColor Green
    Write-Host "===============" -ForegroundColor Green
    
    $passed = 0
    $total = $results.Count
    
    foreach ($result in $results) {
        $status = if ($result.Passed) { "✅ PASS" } else { "❌ FAIL" }
        Write-Host "$status - $($result.Test)" -ForegroundColor $(if ($result.Passed) { "Green" } else { "Red" })
        if ($result.Passed) { $passed++ }
    }
    
    Write-Host ""
    Write-Host "Results: $passed/$total tests passed" -ForegroundColor $(if ($passed -eq $total) { "Green" } else { "Yellow" })
    
    if ($passed -eq $total) {
        Write-Host "🎉 All tests passed! Seller App is ready for development." -ForegroundColor Green
    } else {
        Write-Host "⚠️  Some tests failed. Please review the issues above." -ForegroundColor Yellow
    }
}

# Main execution
try {
    $results = @()
    
    # Prerequisites check
    $results += @{Test="Prerequisites"; Passed=(Test-Prerequisites)}
    
    if (-not $results[-1].Passed) {
        Write-Host "❌ Prerequisites check failed. Please install missing tools." -ForegroundColor Red
        exit 1
    }
    
    # Dependencies
    if ($TestType -in @("basic", "full", "emulator", "build")) {
        $results += @{Test="Dependencies"; Passed=(Test-Dependencies)}
    }
    
    # TypeScript
    if ($TestType -in @("basic", "full", "build")) {
        $results += @{Test="TypeScript"; Passed=(Test-TypeScript)}
    }
    
    # ESLint
    if ($TestType -in @("full", "build")) {
        $results += @{Test="ESLint"; Passed=(Test-ESLint)}
    }
    
    # Metro bundler
    if ($TestType -in @("basic", "full", "emulator")) {
        $results += @{Test="Metro Bundler"; Passed=(Test-MetroBundler)}
    }
    
    # Android build
    if ($TestType -in @("full", "build")) {
        $results += @{Test="Android Build"; Passed=(Test-AndroidBuild)}
    }
    
    # Emulator
    if ($TestType -in @("emulator", "full")) {
        $results += @{Test="Emulator Connection"; Passed=(Test-EmulatorConnection)}
        
        if ($results[-1].Passed) {
            $results += @{Test="App Installation"; Passed=(Test-AppInstallation)}
        }
    }
    
    Show-TestSummary $results
    
} catch {
    Write-Host "❌ Test execution failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}