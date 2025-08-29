import {io, Socket} from 'socket.io-client';
import {Platform} from 'react-native';
import {useAuthStore} from '../state/authStore';
import {useOrderStore} from '../state/orderStore';
import {useProductStore} from '../state/productStore';
import {useNotificationStore} from '../state/notificationStore';
import type {Order} from '../state/orderStore';

class SocketService {
  private socket: Socket | null = null;
  private sellerSocket: Socket | null = null;
  private isConnected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  private getSocketURL(): string {
    const USE_CLOUD = true;
    
    if (USE_CLOUD) {
      return 'https://api.goatgoat.xyz';
    }

    // Development URLs
    if (Platform.OS === 'android') {
      return __DEV__ ? 'http://192.168.1.10:3000' : 'http://10.0.2.2:3000';
    }

    return 'http://192.168.1.10:3000';
  }

  connect() {
    if (this.sellerSocket?.connected) {
      console.log('🔌 Seller Socket already connected');
      return;
    }

    const socketURL = this.getSocketURL();
    console.log('🔌 Connecting to Seller Socket.IO server:', socketURL);

    // Connect to seller namespace
    this.sellerSocket = io(`${socketURL}/seller`, {
      transports: ['websocket', 'polling'],
      timeout: 10000,
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    this.setupEventListeners();
  }

  private setupEventListeners() {
    if (!this.sellerSocket) return;

    // Connection events
    this.sellerSocket.on('connect', () => {
      console.log('🟢 Seller Socket connected:', this.sellerSocket?.id);
      this.isConnected = true;
      this.reconnectAttempts = 0;
      this.authenticateAndJoinRooms();
    });

    this.sellerSocket.on('disconnect', (reason) => {
      console.log('🔴 Seller Socket disconnected:', reason);
      this.isConnected = false;
    });

    this.sellerSocket.on('connect_error', (error) => {
      console.error('❌ Seller Socket connection error:', error);
      this.reconnectAttempts++;
      
      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        console.error('🚫 Max reconnection attempts reached');
      }
    });

    // Authentication response
    this.sellerSocket.on('authenticated', (response) => {
      if (response.success) {
        console.log('✅ Seller authenticated successfully');
        this.subscribeToOrderQueue();
      } else {
        console.error('❌ Seller authentication failed:', response.message);
      }
    });

    // Seller-specific events
    this.setupSellerEventListeners();
  }

  private setupSellerEventListeners() {
    if (!this.sellerSocket) return;

    // New order notifications
    this.sellerSocket.on('new_order', (order: Order) => {
      console.log('📬 New order received:', order._id);
      
      const {addOrder} = useOrderStore.getState();
      addOrder(order);
      
      // Show notification
      this.showNotification('New Order', `Order #${order.orderNumber} received`, 'new_order');
    });

    // Order cancellation
    this.sellerSocket.on('order_cancelled', (data: {orderId: string, reason?: string}) => {
      console.log('🚫 Order cancelled:', data.orderId);
      
      const {updateOrderStatus} = useOrderStore.getState();
      updateOrderStatus(data.orderId, 'cancelled', data.reason);
      
      this.showNotification('Order Cancelled', 'A customer cancelled their order', 'order_update');
    });

    // Payment confirmations
    this.sellerSocket.on('payment_received', (data: {orderId: string, amount: number}) => {
      console.log('💰 Payment received:', data);
      
      this.showNotification('Payment Received', `₹${data.amount} payment confirmed`, 'payment');
    });

    // Inventory alerts
    this.sellerSocket.on('inventory_alert', (data: {productId: string, productName: string, alertType: string, currentStock: number}) => {
      console.log('📦 Inventory alert:', data);
      
      const {updateProduct} = useProductStore.getState();
      updateProduct(data.productId, {stock: data.currentStock});
      
      const alertMessages: Record<string, string> = {
        'low_stock': `${data.productName} is running low (${data.currentStock} remaining)`,
        'out_of_stock': `${data.productName} is now out of stock`,
        'expiring_soon': `${data.productName} is expiring soon`
      };
      
      this.showNotification('Inventory Alert', alertMessages[data.alertType] || 'Stock alert', 'low_stock');
    });

    // System notifications
    this.sellerSocket.on('notification', (data: {title: string, message: string, type: string}) => {
      console.log('🔔 System notification:', data);
      this.showNotification(data.title, data.message, 'general');
    });

    // Enhanced order events
    this.sellerSocket.on('order_accepted', (data: any) => {
      console.log('✅ Order acceptance confirmed:', data);
    });

    this.sellerSocket.on('order_rejected', (data: any) => {
      console.log('❌ Order rejection confirmed:', data);
    });

    this.sellerSocket.on('order_status_updated', (data: any) => {
      console.log('📝 Order status update confirmed:', data);
    });
  }

  private authenticateAndJoinRooms() {
    const {seller, token} = useAuthStore.getState();
    
    if (!seller || !this.sellerSocket?.connected) return;

    // Authenticate with the seller namespace
    this.sellerSocket.emit('authenticate', {
      token,
      sellerId: seller._id
    });
    
    console.log('🔐 Seller authentication sent for:', seller._id);
  }

  private subscribeToOrderQueue() {
    const {seller} = useAuthStore.getState();
    
    if (!seller || !this.sellerSocket?.connected) return;

    // Subscribe to order queue for this seller
    this.sellerSocket.emit('subscribe_order_queue', seller._id);
    
    console.log('📬 Subscribed to order queue for seller:', seller._id);
  }

  // Seller actions
  acceptOrder(orderId: string, estimatedTime?: number) {
    if (!this.sellerSocket?.connected) {
      console.warn('⚠️ Seller Socket not connected, cannot accept order');
      return;
    }

    const {seller} = useAuthStore.getState();
    
    this.sellerSocket.emit('order_status_update', {
      orderId,
      status: 'confirmed',
      sellerId: seller?._id,
      notes: `Order accepted with ${estimatedTime || 30} minutes estimated time`,
    });

    console.log('✅ Order acceptance sent:', orderId);
  }

  rejectOrder(orderId: string, reason: string) {
    if (!this.sellerSocket?.connected) {
      console.warn('⚠️ Seller Socket not connected, cannot reject order');
      return;
    }

    const {seller} = useAuthStore.getState();

    this.sellerSocket.emit('order_status_update', {
      orderId,
      status: 'cancelled',
      sellerId: seller?._id,
      notes: `Order rejected: ${reason}`,
    });

    console.log('❌ Order rejection sent:', orderId);
  }

  updateOrderStatus(orderId: string, status: string, notes?: string) {
    if (!this.sellerSocket?.connected) {
      console.warn('⚠️ Seller Socket not connected, cannot update order status');
      return;
    }

    const {seller} = useAuthStore.getState();

    this.sellerSocket.emit('order_status_update', {
      orderId,
      status,
      sellerId: seller?._id,
      notes,
    });

    console.log('📝 Order status update sent:', {orderId, status});
  }

  updateAvailability(isOnline: boolean, isCurrentlyOpen: boolean) {
    if (!this.sellerSocket?.connected) {
      console.warn('⚠️ Seller Socket not connected, cannot update availability');
      return;
    }

    const {seller} = useAuthStore.getState();

    this.sellerSocket.emit('update_availability', {
      sellerId: seller?._id,
      isOnline,
      isCurrentlyOpen,
    });

    console.log('🔄 Availability update sent:', {isOnline, isCurrentlyOpen});
  }

  private showNotification(title: string, message: string, type: 'new_order' | 'order_update' | 'low_stock' | 'payment' | 'general' = 'general') {
    console.log('🔔 Notification:', {title, message, type});
    
    try {
      // Add to notification store
      const {addNotification} = useNotificationStore.getState();
      addNotification({
        type,
        title,
        body: message,
        data: {timestamp: new Date().toISOString()},
      });
    } catch (error) {
      console.error('Failed to add notification to store:', error);
    }
  }

  disconnect() {
    if (this.sellerSocket) {
      console.log('🔌 Disconnecting seller socket');
      this.sellerSocket.disconnect();
      this.sellerSocket = null;
      this.isConnected = false;
    }
  }

  isSocketConnected(): boolean {
    return this.isConnected && this.sellerSocket?.connected === true;
  }

  getSocket(): Socket | null {
    return this.sellerSocket;
  }

  // Add on method for event handling
  on(event: string, callback: (...args: any[]) => void) {
    if (this.sellerSocket) {
      this.sellerSocket.on(event, callback);
    }
  }
}

// Export singleton instance
export const socketService = new SocketService();