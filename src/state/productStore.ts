import {create} from 'zustand';

export interface Product {
  _id: string;
  name: string;
  description: string;
  category: string;
  subcategory?: string;
  images: string[];
  price: number;
  discountPrice?: number;
  unit: string; // kg, piece, liter, etc.
  stock: number;
  lowStockAlert: number;
  sellerId: string;
  isActive: boolean;
  rating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductAnalytics {
  productId: string;
  salesCount: number;
  revenue: number;
  views: number;
  conversionRate: number;
  stockTurns: number;
  profitMargin: number;
}

interface ProductStore {
  products: Product[];
  selectedProduct: Product | null;
  productAnalytics: ProductAnalytics[];
  loading: boolean;
  error: string | null;
  
  // Actions
  setProducts: (products: Product[]) => void;
  addProduct: (product: Product) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  removeProduct: (id: string) => void;
  setSelectedProduct: (product: Product | null) => void;
  setProductAnalytics: (analytics: ProductAnalytics[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  
  // Computed values
  getActiveProducts: () => Product[];
  getLowStockProducts: () => Product[];
  getOutOfStockProducts: () => Product[];
  getProductById: (id: string) => Product | undefined;
  getTotalInventoryValue: () => number;
  updateProductStock: (id: string, newStock: number, metadata?: any) => Promise<void>;
}

export const useProductStore = create<ProductStore>((set, get) => ({
  products: [],
  selectedProduct: null,
  productAnalytics: [],
  loading: false,
  error: null,

  setProducts: (products) => set({products}),
  
  addProduct: (product) => set((state) => ({
    products: [...state.products, product],
  })),
  
  updateProduct: (id, updates) => set((state) => ({
    products: state.products.map((product) =>
      product._id === id ? {...product, ...updates} : product
    ),
  })),
  
  removeProduct: (id) => set((state) => ({
    products: state.products.filter((product) => product._id !== id),
  })),
  
  setSelectedProduct: (product) => set({selectedProduct: product}),
  
  setProductAnalytics: (analytics) => set({productAnalytics: analytics}),
  
  setLoading: (loading) => set({loading}),
  
  setError: (error) => set({error}),
  
  // Computed values
  getActiveProducts: () => {
    const {products} = get();
    return products.filter((product) => product.isActive);
  },
  
  getLowStockProducts: () => {
    const {products} = get();
    return products.filter((product) => product.stock <= product.lowStockAlert);
  },
  
  getProductById: (id) => {
    const {products} = get();
    return products.find((product) => product._id === id);
  },
  
  getOutOfStockProducts: () => {
    const {products} = get();
    return products.filter((product) => product.stock === 0);
  },
  
  getTotalInventoryValue: () => {
    const {products} = get();
    return products.reduce((total, product) => {
      const price = product.discountPrice || product.price;
      return total + (price * product.stock);
    }, 0);
  },
  
  updateProductStock: async (id, newStock, metadata) => {
    try {
      set({loading: true});
      // Update local state immediately for optimistic updates
      set((state) => ({
        products: state.products.map((product) =>
          product._id === id ? {...product, stock: newStock} : product
        ),
      }));
      
      // You can add API call here if needed
      // await apiService.updateStock(id, newStock, metadata.type, metadata.reason);
    } catch (error: any) {
      set({error: error.message});
      // Revert optimistic update on error
      throw error;
    } finally {
      set({loading: false});
    }
  },
}));