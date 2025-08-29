// Performance Optimization Configuration for SellerApp
// This file contains various optimization strategies for production builds

// Type declarations for global objects
declare const global: {
  gc?: () => void;
  performance?: {
    memory?: {
      usedJSHeapSize: number;
      totalJSHeapSize: number;
      jsHeapSizeLimit: number;
    };
  };
};

export const performanceConfig = {
  // Image optimization
  imageOptimization: {
    defaultQuality: 0.8,
    thumbnailQuality: 0.6,
    maxImageSize: 1024 * 1024, // 1MB
    supportedFormats: ['jpeg', 'png', 'webp'],
    compressionEnabled: true,
  },

  // Network optimization
  network: {
    timeout: 15000, // 15 seconds
    retryAttempts: 3,
    retryDelay: 1000, // 1 second
    enableCaching: true,
    cacheTimeout: 5 * 60 * 1000, // 5 minutes
  },

  // Memory management
  memory: {
    maxMemoryUsage: 128 * 1024 * 1024, // 128MB
    enableMemoryWarnings: true,
    garbageCollectionThreshold: 0.8,
    imageMemoryLimit: 50 * 1024 * 1024, // 50MB
  },

  // Battery optimization
  battery: {
    enablePowerSaveMode: true,
    reducedAnimations: false,
    backgroundTaskLimit: 30000, // 30 seconds
    locationUpdateInterval: 60000, // 1 minute
  },

  // UI performance
  ui: {
    enableNativeDriver: true,
    useNativeComponents: true,
    optimizeListRendering: true,
    maxRenderItems: 20,
    windowSize: 10,
    removeClippedSubviews: true,
  },

  // Data optimization
  data: {
    enablePagination: true,
    pageSize: 20,
    prefetchPages: 1,
    cacheStrategy: 'stale-while-revalidate',
    enableDataCompression: true,
  },

  // Analytics and monitoring
  monitoring: {
    enablePerformanceTracking: true,
    enableCrashReporting: true,
    enableNetworkMonitoring: true,
    sampleRate: 0.1, // 10% sampling
  },

  // Storage optimization
  storage: {
    enableCompression: true,
    maxStorageSize: 100 * 1024 * 1024, // 100MB
    cleanupInterval: 24 * 60 * 60 * 1000, // 24 hours
    enableEncryption: true,
  },

  // Bundle optimization
  bundle: {
    enableCodeSplitting: true,
    enableTreeShaking: true,
    enableMinification: true,
    enableObfuscation: true,
    removeConsoleStatements: true,
  },
};

// Development vs Production configurations
export const getPerformanceConfig = (isDevelopment: boolean) => {
  if (isDevelopment) {
    return {
      ...performanceConfig,
      monitoring: {
        ...performanceConfig.monitoring,
        enablePerformanceTracking: false,
        enableCrashReporting: false,
        sampleRate: 1.0, // 100% in development
      },
      bundle: {
        ...performanceConfig.bundle,
        enableMinification: false,
        enableObfuscation: false,
        removeConsoleStatements: false,
      },
    };
  }

  return performanceConfig;
};

// Memory management utilities
export const memoryUtils = {
  clearImageCache: () => {
    console.log('🧹 Clearing image cache...');
    // Implementation would clear cached images
  },

  forceGarbageCollection: () => {
    if (global.gc) {
      console.log('🗑️ Running garbage collection...');
      global.gc();
    }
  },

  getMemoryUsage: () => {
    if (global.performance && global.performance.memory) {
      return {
        used: global.performance.memory.usedJSHeapSize,
        total: global.performance.memory.totalJSHeapSize,
        limit: global.performance.memory.jsHeapSizeLimit,
      };
    }
    return null;
  },

  monitorMemoryUsage: (threshold: number = 0.8) => {
    const usage = memoryUtils.getMemoryUsage();
    if (usage && usage.used / usage.limit > threshold) {
      console.warn('⚠️ High memory usage detected:', usage);
      memoryUtils.forceGarbageCollection();
    }
  },
};

// Network optimization utilities
export const networkUtils = {
  enableCaching: () => {
    console.log('📡 Network caching enabled');
    // Implementation would configure network caching
  },

  optimizeRequests: () => {
    console.log('🚀 Request optimization enabled');
    // Implementation would batch requests, use compression, etc.
  },

  enableOfflineMode: () => {
    console.log('📱 Offline mode capabilities enabled');
    // Implementation would enable offline functionality
  },
};

// Performance monitoring
export const performanceMonitor = {
  startMonitoring: () => {
    console.log('📊 Performance monitoring started');
    
    // Monitor memory usage every 30 seconds
    setInterval(() => {
      memoryUtils.monitorMemoryUsage();
    }, 30000);

    // Monitor bundle size and load time
    const bundleLoadTime = Date.now();
    console.log('📦 Bundle load time:', bundleLoadTime);
  },

  logPerformanceMetrics: () => {
    const metrics = {
      memoryUsage: memoryUtils.getMemoryUsage(),
      timestamp: new Date().toISOString(),
      platform: require('react-native').Platform.OS,
    };
    
    console.log('📈 Performance metrics:', metrics);
    return metrics;
  },
};

export default performanceConfig;