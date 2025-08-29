import {create} from 'zustand';
import {persist, createJSONStorage} from 'zustand/middleware';

// Declare global object for TypeScript
declare const global: typeof globalThis & {
  __SELLER_STORAGE__?: Record<string, string>;
};

// Simple in-memory storage adapter for Zustand (fallback solution)
const memoryStorage = {
  getItem: (name: string) => {
    try {
      const value = global.__SELLER_STORAGE__?.[name];
      console.log(`📦 MemoryStorage getItem: ${name} = ${value ? 'found' : 'not found'}`);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('MemoryStorage getItem error:', error);
      return null;
    }
  },
  setItem: (name: string, value: any) => {
    try {
      if (!global.__SELLER_STORAGE__) {
        global.__SELLER_STORAGE__ = {};
        console.log('📦 MemoryStorage initialized');
      }
      global.__SELLER_STORAGE__[name] = JSON.stringify(value);
      console.log(`📦 MemoryStorage setItem: ${name} saved`);
    } catch (error) {
      console.error('MemoryStorage setItem error:', error);
    }
  },
  removeItem: (name: string) => {
    try {
      if (global.__SELLER_STORAGE__) {
        delete global.__SELLER_STORAGE__[name];
        console.log(`📦 MemoryStorage removeItem: ${name} removed`);
      }
    } catch (error) {
      console.error('MemoryStorage removeItem error:', error);
    }
  },
};

export interface SellerProfile {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  role: 'Seller';
  isActivated: boolean;
  fcmToken?: string;
  sellerProfile: {
    businessName: string;
    businessLicense?: string;
    bankDetails?: object;
    commission: number;
    rating: number;
    isVerified: boolean;
    operatingHours?: object;
    address?: string;
    coordinates?: [number, number];
  };
  createdAt: string;
  updatedAt: string;
}

export interface BusinessMetrics {
  todayRevenue: number;
  todayOrders: number;
  weeklyRevenue: number;
  weeklyOrders: number;
  monthlyRevenue: number;
  monthlyOrders: number;
  averageOrderValue: number;
  totalProducts: number;
  activeProducts: number;
  lowStockProducts: number;
  averageRating: number;
  totalReviews: number;
}

interface AuthStore {
  seller: SellerProfile | null;
  token: string | null;
  refreshToken: string | null;
  businessMetrics: BusinessMetrics | null;
  
  // Actions
  setSeller: (seller: SellerProfile) => void;
  setTokens: (token: string, refreshToken: string) => void;
  setBusinessMetrics: (metrics: BusinessMetrics) => void;
  updateSellerProfile: (updates: Partial<SellerProfile>) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => {
      console.log('✅ SellerApp AuthStore initialized successfully');
      return {
        seller: null,
        token: null,
        refreshToken: null,
        businessMetrics: null,

        setSeller: (seller) => set({seller}),
        
        setTokens: (token, refreshToken) => set({token, refreshToken}),
        
        setBusinessMetrics: (metrics) => set({businessMetrics: metrics}),
        
        updateSellerProfile: (updates) => {
          const currentSeller = get().seller;
          if (currentSeller) {
            set({
              seller: {
                ...currentSeller,
                ...updates,
              },
            });
          }
        },
        
        logout: () => set({
          seller: null,
          token: null,
          refreshToken: null,
          businessMetrics: null,
        }),
      };
    },
    {
      name: 'seller-auth-storage',
      storage: createJSONStorage(() => memoryStorage),
      partialize: (state) => ({
        seller: state.seller,
        token: state.token,
        refreshToken: state.refreshToken,
      }),
    }
  )
);