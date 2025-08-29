# SellerApp Native Modules Fix Guide

This guide addresses the React Native native module issues you were experiencing, specifically:
- `RNGestureHandlerModule could not be found`
- `RNCSafeAreaProvider was not found in the UIManager`

## Quick Fix (Recommended)

Run the complete fix script:
```powershell
.\complete-fix-and-run.ps1
```

This script will:
1. ✅ Clean all caches and build files
2. ✅ Reinstall dependencies properly
3. ✅ Fix native module linking
4. ✅ Start Metro bundler
5. ✅ Build and install the app

## Manual Fix Steps

If you prefer to fix manually:

### Step 1: Clean Everything
```powershell
# Kill Metro processes
Get-NetTCPConnection -LocalPort 8081 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }

# Clean project
Remove-Item -Recurse -Force node_modules
Remove-Item -Force package-lock.json
npm cache clean --force
```

### Step 2: Clean Android Build
```powershell
cd android
.\gradlew clean
.\gradlew --stop
Remove-Item -Recurse -Force app\build
Remove-Item -Recurse -Force build
cd ..
```

### Step 3: Reinstall Dependencies
```powershell
npm install --legacy-peer-deps
```

### Step 4: Clear Metro Cache and Run
```powershell
npx react-native start --reset-cache
# In another terminal:
npx react-native run-android
```

## What Was Fixed

### 1. Gesture Handler Import
- ✅ Added `import 'react-native-gesture-handler';` to `index.js`
- ✅ This must be the FIRST import in the entry file

### 2. Safe Area Context
- ✅ Proper SafeAreaProvider wrapping in App.tsx
- ✅ Error handling for missing native modules

### 3. Native Module Linking
- ✅ React Native 0.73.6 uses autolinking
- ✅ Clean reinstall ensures proper linking
- ✅ Gradle clean removes stale native code

### 4. Metro Cache Issues
- ✅ Complete cache clearing
- ✅ Fresh Metro bundler start
- ✅ Reset cache flag used

## Common Issues and Solutions

### Issue: "Metro bundler won't start"
**Solution:**
```powershell
# Kill all Metro processes
Get-NetTCPConnection -LocalPort 8081 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
# Start fresh
npx react-native start --reset-cache
```

### Issue: "Build fails with native module errors"
**Solution:**
```powershell
cd android
.\gradlew clean
.\gradlew --stop
cd ..
Remove-Item -Recurse -Force node_modules
npm install --legacy-peer-deps
```

### Issue: "App crashes on startup"
**Solution:**
1. Check Metro bundler logs
2. Ensure emulator is fully booted
3. Restart ADB: `adb kill-server && adb start-server`
4. Try cold boot of emulator

### Issue: "Gestures don't work"
**Solution:**
- Verify `react-native-gesture-handler` is first import in `index.js`
- Ensure GestureHandlerRootView wraps the entire app
- Check that native modules are properly linked

## Verification Steps

After running the fix:

1. ✅ **Metro Bundler**: Should start without errors
2. ✅ **App Installation**: Should install without build errors
3. ✅ **App Launch**: Should open without crashes
4. ✅ **Navigation**: Should work smoothly
5. ✅ **Gestures**: Touch interactions should work
6. ✅ **Safe Areas**: Status bar and notch areas handled correctly

## Prevention

To avoid these issues in the future:

1. **Always use `--legacy-peer-deps`** when installing packages
2. **Clean builds regularly** when adding new native dependencies
3. **Keep React Native and dependencies updated** together
4. **Use the provided scripts** instead of manual commands
5. **Restart Metro bundler** after dependency changes

## Scripts Available

| Script | Purpose |
|--------|---------|
| `complete-fix-and-run.ps1` | Complete fix and run (recommended) |
| `fix-native-modules.ps1` | Fix native modules only |
| `install-and-run-fixed.ps1` | Original install script (updated) |

## Environment Requirements

- ✅ Node.js 18+
- ✅ Java 17+
- ✅ Android SDK with ANDROID_HOME set
- ✅ Android emulator running
- ✅ ADB working properly

## Success Indicators

When everything is working correctly, you should see:
```
✅ SellerApp AuthStore initialized successfully
✅ SellerApp stores loaded successfully
✅ Metro bundler running on port 8081
✅ App installed and launched on emulator
```

## Support

If issues persist:
1. Run `complete-fix-and-run.ps1` again
2. Restart your computer
3. Cold boot the Android emulator
4. Check Android Studio for SDK issues
5. Verify all environment variables are set correctly
