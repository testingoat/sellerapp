# Seller App Comprehensive Testing & Validation Guide

## Overview

This document provides a comprehensive testing strategy for the React Native Seller App, ensuring it runs smoothly in development and production environments.

## 🚀 Quick Start Testing

### Prerequisites Checklist

- [ ] Node.js 18+ installed
- [ ] React Native CLI available (`npx react-native --version`)
- [ ] Android Studio with SDK tools
- [ ] Android emulator or physical device
- [ ] ANDROID_HOME environment variable set

### Basic Test Commands

```powershell
# Navigate to Seller App directory
cd SellerApp

# Run basic tests
.\test-seller-app.ps1 -TestType basic

# Run full comprehensive tests
.\test-seller-app.ps1 -TestType full

# Test with cache reset
.\test-seller-app.ps1 -TestType emulator -ResetCache

# Clean build test
.\test-seller-app.ps1 -TestType build -CleanBuild
```

## 🔧 Manual Testing Steps

### Step 1: Environment Setup

```powershell
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Verify TypeScript compilation
npx tsc --noEmit

# 3. Check for linting issues
npx eslint src/ --ext .ts,.tsx --fix
```

### Step 2: Metro Bundler Test

```powershell
# Start Metro with cache reset
npx react-native start --reset-cache

# In another terminal, check bundler health
curl http://localhost:8081/status
```

### Step 3: Android Build Test

```powershell
# Navigate to android directory
cd android

# Clean previous builds
.\gradlew clean

# Build debug APK
.\gradlew assembleDebug

# Check APK output
ls app\build\outputs\apk\debug\
```

### Step 4: Emulator Verification

```powershell
# Check connected devices
adb devices

# Verify emulator boot status
adb shell getprop sys.boot_completed
adb shell getprop dev.bootcomplete

# Both should return "1" for fully booted emulator
```

### Step 5: App Installation & Launch

```powershell
# Install and launch on emulator
npx react-native run-android

# Monitor logs
adb logcat | Select-String "ReactNativeJS"
```

## 🧪 Automated Test Scenarios

### Test Suite 1: Code Quality

| Test | Command | Expected Result |
|------|---------|----------------|
| TypeScript Compilation | `npx tsc --noEmit` | No errors |
| ESLint Validation | `npx eslint src/` | Clean or fixable issues |
| Import Resolution | Check all imports | No missing dependencies |

### Test Suite 2: Build System

| Test | Command | Expected Result |
|------|---------|----------------|
| Metro Configuration | `npx react-native start` | Bundler starts without errors |
| Android Build | `.\gradlew assembleDebug` | APK generated successfully |
| Package Resolution | Check node_modules | All dependencies present |

### Test Suite 3: Runtime Environment

| Test | Check | Expected Result |
|------|-------|----------------|
| Emulator Status | `adb devices` | Device listed as "device" |
| Boot Complete | `adb shell getprop sys.boot_completed` | Returns "1" |
| App Installation | `npx react-native run-android` | App installs and launches |

## 🚨 Common Issues & Solutions

### Issue 1: TypeScript Compilation Errors

**Symptoms:**
- Escaped quotes in JSX attributes (e.g., `name=\"value\"`)
- Type definition missing errors

**Solutions:**
```powershell
# Fix escaped quotes (already resolved in current version)
# Verify tsconfig.json is properly formatted

# Check specific file for issues
npx tsc --noEmit src/screens/auth/LoginScreen.tsx
```

### Issue 2: Metro Bundler Issues

**Symptoms:**
- Port 8081 already in use
- Cache corruption
- Asset resolution failures

**Solutions:**
```powershell
# Kill Metro process
Get-Process | Where-Object {$_.ProcessName -like "*node*"} | Stop-Process

# Reset cache and restart
npx react-native start --reset-cache

# Clear all caches
rm -rf node_modules
rm -rf android/app/build
npm install --legacy-peer-deps
```

### Issue 3: Android Build Failures

**Symptoms:**
- Gradle build errors
- Package name conflicts
- Missing dependencies

**Solutions:**
```powershell
# Clean and rebuild
cd android
.\gradlew clean
.\gradlew assembleDebug

# Check Java/Kotlin versions
java -version
```

### Issue 4: Emulator Connection Problems

**Symptoms:**
- Device not listed in `adb devices`
- App installation fails
- Boot not complete

**Solutions:**
```powershell
# Restart ADB
adb kill-server
adb start-server

# Check emulator status
adb shell getprop | Select-String "boot"

# Wait for complete boot before installation
```

## 📊 Performance Benchmarks

### Build Time Expectations

| Build Type | Expected Time | APK Size |
|------------|---------------|----------|
| Debug Build | 2-5 minutes | 25-35 MB |
| Release Build | 5-10 minutes | 15-25 MB |
| Clean Build | 10-15 minutes | Varies |

### Runtime Performance

| Metric | Target | Measurement |
|--------|---------|-------------|
| App Launch Time | < 3 seconds | Time to login screen |
| Screen Navigation | < 500ms | Screen transition time |
| API Response | < 2 seconds | Login/OTP verification |

## 🔍 Validation Checklist

### Pre-Development Validation

- [ ] All TypeScript files compile without errors
- [ ] ESLint passes or shows only warnings
- [ ] Metro bundler starts successfully
- [ ] Android debug build completes
- [ ] Emulator connects and boots completely

### Development Testing

- [ ] App installs on emulator without errors
- [ ] Login screen loads and displays correctly
- [ ] Navigation between screens works
- [ ] State management stores initialize properly
- [ ] API service configuration is correct

### Pre-Deployment Validation

- [ ] Release build generates successfully
- [ ] APK size is within acceptable limits
- [ ] No console errors in production mode
- [ ] All navigation flows work correctly
- [ ] Socket connections establish properly

## 🛠️ Debugging Tools

### React Native Debugging

```powershell
# Enable debug mode in app
adb shell input keyevent 82  # Opens debug menu

# React Native debugger
npm install -g react-native-debugger

# Flipper (if configured)
npx react-native run-android --variant=debug
```

### Android Debugging

```powershell
# View device logs
adb logcat

# Filter React Native logs
adb logcat | Select-String "ReactNativeJS"

# Check app memory usage
adb shell dumpsys meminfo com.sellerapp
```

### Network Debugging

```powershell
# Test API connectivity
curl https://api.goatgoat.xyz/api/health

# Test local development server
curl http://192.168.1.10:3000/api/health
```

## 📝 Test Results Documentation

### Test Execution Log Template

```
Date: [Date]
Tester: [Name]
Environment: [Development/Staging/Production]
Device: [Emulator/Physical Device Details]

Test Results:
✅ TypeScript Compilation: PASS
✅ ESLint Validation: PASS
✅ Metro Bundler: PASS
✅ Android Build: PASS
✅ Emulator Connection: PASS
✅ App Installation: PASS

Issues Found:
- [List any issues encountered]

Notes:
- [Additional observations]
```

## 🎯 Next Steps

After successful testing:

1. **Development Phase:**
   - Implement additional features
   - Test on different screen sizes
   - Validate API integrations

2. **Production Preparation:**
   - Generate signed APK
   - Test on physical devices
   - Performance optimization

3. **Deployment:**
   - Server-side deployment
   - App store preparation
   - User acceptance testing

## 📞 Support & Troubleshooting

For additional support:

1. Check React Native documentation
2. Review Android development guides
3. Consult TypeScript error documentation
4. Use React Native community resources

---

**Last Updated:** [Current Date]
**Version:** 1.0.0
**Compatibility:** React Native 0.73.6, Android API 24+