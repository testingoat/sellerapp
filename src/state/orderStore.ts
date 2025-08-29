import {create} from 'zustand';

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  image?: string;
}

export interface OrderAddress {
  name: string;
  phone: string;
  address: string;
  coordinates?: [number, number];
}

export interface Order {
  _id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  sellerId: string;
  deliveryPersonId?: string;
  
  items: OrderItem[];
  
  pricing: {
    subtotal: number;
    deliveryFee: number;
    tax: number;
    discount: number;
    total: number;
  };
  
  addresses: {
    pickup: OrderAddress;
    delivery: OrderAddress;
  };
  
  status: 'pending' | 'confirmed' | 'preparing' | 'ready_for_pickup' | 
          'picked_up' | 'in_transit' | 'delivered' | 'cancelled';
  
  timeline: Array<{
    status: string;
    timestamp: string;
    updatedBy?: string;
    notes?: string;
  }>;
  
  payment: {
    method: 'cod' | 'online' | 'wallet';
    status: 'pending' | 'completed' | 'failed' | 'refunded';
    transactionId?: string;
    paidAt?: string;
  };
  
  delivery: {
    estimatedTime?: string;
    actualTime?: string;
    instructions?: string;
    otp?: string;
  };
  
  createdAt: string;
  updatedAt: string;
}

interface OrderStore {
  orders: Order[];
  pendingOrders: Order[];
  selectedOrder: Order | null;
  loading: boolean;
  error: string | null;
  
  // Actions
  setOrders: (orders: Order[]) => void;
  addOrder: (order: Order) => void;
  updateOrder: (id: string, updates: Partial<Order>) => void;
  updateOrderStatus: (id: string, status: Order['status'], notes?: string) => void;
  removeOrder: (id: string) => void;
  setSelectedOrder: (order: Order | null) => void;
  setPendingOrders: (orders: Order[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  
  // Computed values
  getTodayOrders: () => Order[];
  getOrdersByStatus: (status: Order['status']) => Order[];
  getTodayRevenue: () => number;
  getOrderById: (id: string) => Order | undefined;
}

export const useOrderStore = create<OrderStore>((set, get) => ({
  orders: [],
  pendingOrders: [],
  selectedOrder: null,
  loading: false,
  error: null,

  setOrders: (orders) => set({orders}),
  
  addOrder: (order) => set((state) => ({
    orders: [order, ...state.orders],
    pendingOrders: order.status === 'pending' 
      ? [order, ...state.pendingOrders] 
      : state.pendingOrders,
  })),
  
  updateOrder: (id, updates) => set((state) => ({
    orders: state.orders.map((order) =>
      order._id === id ? {...order, ...updates} : order
    ),
    pendingOrders: state.pendingOrders.map((order) =>
      order._id === id ? {...order, ...updates} : order
    ),
  })),
  
  updateOrderStatus: (id, status, notes) => {
    const timestamp = new Date().toISOString();
    set((state) => ({
      orders: state.orders.map((order) => {
        if (order._id === id) {
          const updatedOrder = {
            ...order,
            status,
            timeline: [
              ...order.timeline,
              {
                status,
                timestamp,
                notes,
              },
            ],
            updatedAt: timestamp,
          };
          return updatedOrder;
        }
        return order;
      }),
      pendingOrders: status === 'pending' 
        ? state.pendingOrders 
        : state.pendingOrders.filter((order) => order._id !== id),
    }));
  },
  
  removeOrder: (id) => set((state) => ({
    orders: state.orders.filter((order) => order._id !== id),
    pendingOrders: state.pendingOrders.filter((order) => order._id !== id),
  })),
  
  setSelectedOrder: (order) => set({selectedOrder: order}),
  
  setPendingOrders: (orders) => set({pendingOrders: orders}),
  
  setLoading: (loading) => set({loading}),
  
  setError: (error) => set({error}),
  
  // Computed values
  getTodayOrders: () => {
    const {orders} = get();
    const today = new Date().toDateString();
    return orders.filter((order) => {
      const orderDate = new Date(order.createdAt).toDateString();
      return orderDate === today;
    });
  },
  
  getOrdersByStatus: (status) => {
    const {orders} = get();
    return orders.filter((order) => order.status === status);
  },
  
  getTodayRevenue: () => {
    const todayOrders = get().getTodayOrders();
    return todayOrders.reduce((total, order) => {
      if (order.status === 'delivered') {
        return total + order.pricing.total;
      }
      return total;
    }, 0);
  },
  
  getOrderById: (id) => {
    const {orders} = get();
    return orders.find((order) => order._id === id);
  },
}));