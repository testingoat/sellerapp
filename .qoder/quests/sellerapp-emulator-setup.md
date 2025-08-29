# Sellerapp Emulator Setup Design

## Overview

This document outlines the design for setting up and running the Sellerapp in an Android emulator. The Sellerapp is a React Native application designed for sellers to manage their business operations including order processing, inventory management, and analytics.

## Architecture

### System Components

1. **React Native Application Layer**
   - Cross-platform mobile application built with React Native
   - TypeScript for type safety
   - Component-based architecture

2. **State Management Layer**
   - Zustand for lightweight state management
   - Separate stores for different domains (auth, inventory, orders, products, notifications)

3. **Networking Layer**
   - Axios for HTTP requests
   - Socket.IO for real-time communication
   - Centralized API service

4. **UI Component Layer**
   - Custom UI components
   - Navigation system
   - Charts and data visualization components

5. **Native Modules Layer**
   - React Native Gesture Handler
   - React Native Safe Area Context
   - Platform-specific implementations

### Data Flow

The data flow in the Sellerapp follows a unidirectional pattern where the emulator interacts with the React Native bridge, which communicates with the JavaScript thread. The JavaScript thread manages state, handles API services, and renders UI components, while also interacting with native modules that bridge to the platform-specific implementations.

## Emulator Setup Requirements

### Prerequisites

| Component | Version | Purpose |
|-----------|---------|---------|
| Node.js | 18+ | JavaScript runtime |
| npm | 6+ | Package manager |
| Java JDK | 17+ | Android build requirements |
| Android Studio | Latest | Emulator and SDK management |
| Android SDK | API 34 | Target platform |
| Python | 2.7/3.6+ | Build tool dependency |

### Environment Variables

The following environment variables need to be configured for the Android build process:
- ANDROID_HOME: Points to the Android SDK installation directory
- JAVA_HOME: Points to the Java JDK installation directory

## Setup Process Design

### 1. Environment Preparation

#### Android SDK Setup
- Install Android Studio with default settings
- Configure Android SDK with required platforms (API 34, 33, 30)
- Set up Android Virtual Device (AVD) with:
  - Device: Pixel 4 or similar
  - Target: Android 14 (API 34)
  - ABI: x86_64 for better performance

#### Path Configuration
- Add Android tools to system PATH:
  ```
  $ANDROID_HOME/tools
  $ANDROID_HOME/tools/bin
  $ANDROID_HOME/platform-tools
  ```

### 2. Project Initialization

#### Dependency Installation

The dependency installation process involves cleaning the existing project state and performing a fresh installation of all required packages. This includes removing node_modules directory, clearing the package lock file, cleaning npm cache, and reinstalling dependencies with legacy peer dependencies flag to ensure compatibility.

#### Native Module Configuration
- Ensure react-native-gesture-handler is imported first in the entry point file
- Verify react-native-safe-area-context is properly configured
- Run the React Native config command to verify native module linking

### 3. Build Process

#### Android Build Sequence

The Android build process follows a specific sequence where the development environment is first cleaned, then the APK is built using Gradle. After the APK is generated, the Metro bundler is started to serve the JavaScript bundle, and finally the APK is installed on the emulator and launched.

#### Build Commands

The build process requires executing several commands in sequence:
1. Clean the build environment using Gradle clean command
2. Start the Metro bundler with cache reset option
3. Build and install the application on the connected emulator

### 4. Emulator Configuration

#### AVD Settings
- RAM: 4GB minimum
- Storage: 6GB free space
- Graphics: Automatic (Hardware if available)
- Multi-Core CPU: Enabled

#### Network Configuration
- Enable hardware keyboard
- Use host GPU for better performance
- Set custom DNS if needed for network connectivity

## Error Handling Design

### Common Issues and Solutions

#### Native Module Errors
| Error | Cause | Solution |
|-------|-------|----------|
| RNGestureHandlerModule could not be found | Module not linked properly | Clean install with legacy peer dependencies flag |
| RNCSafeAreaProvider was not found | Safe area context not configured | Check import order and rebuild |

#### Build Failures
| Error | Cause | Solution |
|-------|-------|----------|
| Execution failed for task :app:mergeDebugResources | Resource conflicts | Clean build and check drawable files |
| Could not resolve project :react-native-gesture-handler | Dependency issue | Reinstall with legacy peer dependencies flag |

#### Emulator Issues
| Error | Cause | Solution |
|-------|-------|----------|
| Device not found | ADB not connected | Restart ADB server |
| App crashes on startup | Native module issues | Check Metro logs and rebuild |

## Testing Strategy

### Automated Setup Verification
1. Script execution success
2. Emulator detection
3. APK generation
4. App installation
5. Metro bundler startup

### Manual Testing
1. App launches without crashes
2. Initial screen displays correctly
3. Navigation works
4. Basic functionality accessible

## Performance Optimization

### Development Mode
- Enable Fast Refresh
- Use development build variant
- Monitor bundle size

### Production Preparation
- Generate signed APK
- Enable Proguard/R8
- Optimize images and assets

## Security Considerations

### Data Protection
- Secure storage for authentication tokens
- HTTPS for all API communications
- Input validation for user data

### Emulator Security
- Use isolated AVD for development
- Regular emulator updates
- Disable unnecessary permissions

## Deployment Architecture

### Build Variants

The Sellerapp supports two build variants:

1. Debug (Development)
   - Debug logging enabled
   - Development tools available
   - Local development settings

2. Release (Production)
   - Optimized build
   - Disabled logging
   - Production settings

### Release Process
1. Code review and testing
2. Generate signed APK
3. Test on multiple emulator configurations
4. Deploy to app stores

## Monitoring and Debugging

### Logging Strategy
- Console logs for development
- Error boundaries for UI components
- Centralized error handling service

### Debugging Tools
- React DevTools
- Chrome DevTools
- Android Device Monitor
- Flipper (if configured)

## Success Criteria

The Sellerapp emulator setup is considered successful when:

1. ✅ APK builds without errors
2. ✅ App installs on emulator
3. ✅ App launches and shows UI
4. ✅ Metro bundler runs without critical errors
5. ✅ Basic navigation works
6. ✅ No immediate crashes or fatal errors
7. ✅ Native modules function correctly
8. ✅ Network requests can be made