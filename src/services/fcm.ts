// import messaging from '@react-native-firebase/messaging';
import {Alert} from 'react-native';
import {useAuthStore} from '../state/authStore';
import {useOrderStore} from '../state/orderStore';
import {apiService} from './api';

// Mock Firebase messaging for development
const mockMessaging = {
  requestPermission: () => Promise.resolve('authorized'),
  getToken: () => Promise.resolve('mock-fcm-token-' + Date.now()),
  onMessage: (callback: Function) => {
    console.log('🔔 FCM: onMessage handler registered (mock)');
    return () => {}; // unsubscribe function
  },
  setBackgroundMessageHandler: (callback: Function) => {
    console.log('🔔 FCM: Background handler registered (mock)');
  },
  getInitialNotification: () => Promise.resolve(null),
  onNotificationOpenedApp: (callback: Function) => {
    console.log('🔔 FCM: Notification opened handler registered (mock)');
    return () => {}; // unsubscribe function
  },
  AuthorizationStatus: {
    AUTHORIZED: 'authorized',
    PROVISIONAL: 'provisional',
  },
};

const messaging = () => mockMessaging;

export interface NotificationData {
  orderId?: string;
  type: 'new_order' | 'order_update' | 'low_stock' | 'payment' | 'general';
  title: string;
  body: string;
  data?: any;
}

class FCMService {
  private fcmToken: string | null = null;
  private isInitialized = false;

  async initialize(): Promise<void> {
    try {
      // Request permission for notifications
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === mockMessaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === mockMessaging.AuthorizationStatus.PROVISIONAL;

      if (!enabled) {
        console.log('🔔 FCM: Permission not granted for notifications');
        return;
      }

      console.log('🔔 FCM: Permission granted for notifications');

      // Get FCM token
      const token = await messaging().getToken();
      this.fcmToken = token;
      console.log('🔔 FCM Token:', token);

      // Register token with backend
      await this.registerTokenWithBackend(token);

      // Set up foreground message handler
      this.setupForegroundHandler();

      // Set up background message handler
      this.setupBackgroundHandler();

      // Handle notification opened app
      this.setupNotificationOpenedHandler();

      this.isInitialized = true;
      console.log('🔔 FCM Service initialized successfully');
    } catch (error) {
      console.error('🔔 FCM initialization error:', error);
      // Continue without FCM for now - don't crash the app
    }
  }

  private async registerTokenWithBackend(token: string): Promise<void> {
    try {
      const {seller} = useAuthStore.getState();
      if (seller?._id) {
        await apiService.updateSellerFCMToken(seller._id, token);
        console.log('🔔 FCM token registered with backend');
      }
    } catch (error) {
      console.error('🔔 Failed to register FCM token with backend:', error);
    }
  }

  private setupForegroundHandler(): void {
    messaging().onMessage(async (remoteMessage: any) => {
      console.log('🔔 Foreground notification received:', remoteMessage);
      
      const {notification, data} = remoteMessage;
      if (notification) {
        // Show alert for foreground notifications
        Alert.alert(
          notification.title || 'Notification',
          notification.body || '',
          [
            {
              text: 'Dismiss',
              style: 'cancel',
            },
            {
              text: 'View',
              onPress: () => this.handleNotificationPress(data),
            },
          ]
        );
      }

      // Handle different notification types
      this.handleNotificationData(data);
    });
  }

  private setupBackgroundHandler(): void {
    messaging().setBackgroundMessageHandler(async (remoteMessage: any) => {
      console.log('🔔 Background notification received:', remoteMessage);
      
      // Handle background notifications
      this.handleNotificationData(remoteMessage.data);
    });
  }

  private setupNotificationOpenedHandler(): void {
    // Handle notification when app is opened from quit state
    messaging()
      .getInitialNotification()
      .then((remoteMessage: any) => {
        if (remoteMessage) {
          console.log('🔔 App opened from notification (quit state):', remoteMessage);
          this.handleNotificationPress(remoteMessage.data);
        }
      });

    // Handle notification when app is opened from background state
    messaging().onNotificationOpenedApp((remoteMessage: any) => {
      console.log('🔔 App opened from notification (background state):', remoteMessage);
      this.handleNotificationPress(remoteMessage.data);
    });
  }

  private handleNotificationData(data: any): void {
    if (!data) return;

    const {type, orderId} = data;
    const {addOrder} = useOrderStore.getState();

    switch (type) {
      case 'new_order':
        console.log('🔔 New order notification:', orderId);
        if (orderId) {
          // Fetch and add new order to state
          this.fetchAndAddOrder(orderId);
        }
        break;

      case 'order_update':
        console.log('🔔 Order update notification:', orderId);
        break;

      case 'low_stock':
        console.log('🔔 Low stock notification');
        // Handle low stock alert
        break;

      case 'payment':
        console.log('🔔 Payment notification');
        // Handle payment notification
        break;

      default:
        console.log('🔔 General notification:', data);
        break;
    }
  }

  private async fetchAndAddOrder(orderId: string): Promise<void> {
    try {
      const order = await apiService.getOrderById(orderId);
      if (order) {
        const {addOrder} = useOrderStore.getState();
        addOrder(order);
      }
    } catch (error) {
      console.error('🔔 Failed to fetch order:', error);
    }
  }

  private handleNotificationPress(data: any): void {
    if (!data) return;

    const {type, orderId} = data;

    // Navigate based on notification type
    switch (type) {
      case 'new_order':
      case 'order_update':
        // Navigate to order details or order queue
        console.log('🔔 Navigate to order:', orderId);
        break;

      case 'low_stock':
        // Navigate to products/inventory
        console.log('🔔 Navigate to inventory');
        break;

      case 'payment':
        // Navigate to earnings/analytics
        console.log('🔔 Navigate to earnings');
        break;

      default:
        console.log('🔔 Default navigation for:', type);
        break;
    }
  }

  async sendLocalNotification(data: NotificationData): Promise<void> {
    try {
      // For testing purposes - simulate receiving a notification
      console.log('🔔 Sending local notification:', data);
      
      Alert.alert(
        data.title,
        data.body,
        [
          {text: 'Dismiss', style: 'cancel'},
          {
            text: 'View',
            onPress: () => this.handleNotificationPress({type: data.type, ...data.data}),
          },
        ]
      );
    } catch (error) {
      console.error('🔔 Failed to send local notification:', error);
    }
  }

  getFCMToken(): string | null {
    return this.fcmToken;
  }

  isReady(): boolean {
    return this.isInitialized;
  }

  async refreshToken(): Promise<void> {
    try {
      const token = await messaging().getToken();
      if (token !== this.fcmToken) {
        this.fcmToken = token;
        await this.registerTokenWithBackend(token);
        console.log('🔔 FCM token refreshed');
      }
    } catch (error) {
      console.error('🔔 Failed to refresh FCM token:', error);
    }
  }

  // Mock notification for testing
  async sendTestNotification(): Promise<void> {
    await this.sendLocalNotification({
      type: 'new_order',
      title: 'New Order Received!',
      body: 'You have a new order from John Doe worth ₹450',
      data: {
        orderId: 'test-order-123',
      },
    });
  }
}

export const fcmService = new FCMService();

// Export for easier access
export default fcmService;