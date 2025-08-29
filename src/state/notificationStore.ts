import {create} from 'zustand';
import {fcmService, NotificationData} from '../services/fcm';

export interface Notification {
  id: string;
  type: 'new_order' | 'order_update' | 'low_stock' | 'payment' | 'general';
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  data?: any;
}

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  fcmToken: string | null;
  notificationsEnabled: boolean;
}

interface NotificationActions {
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void;
  markAsRead: (notificationId: string) => void;
  markAllAsRead: () => void;
  removeNotification: (notificationId: string) => void;
  clearAllNotifications: () => void;
  setFCMToken: (token: string | null) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  getUnreadNotifications: () => Notification[];
  initializeFCM: () => Promise<void>;
  sendTestNotification: () => Promise<void>;
}

type NotificationStore = NotificationState & NotificationActions;

export const useNotificationStore = create<NotificationStore>((set, get) => ({
  // State
  notifications: [],
  unreadCount: 0,
  fcmToken: null,
  notificationsEnabled: true,

  // Actions
  addNotification: (notification) => {
    const newNotification: Notification = {
      ...notification,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      read: false,
    };

    set((state) => ({
      notifications: [newNotification, ...state.notifications],
      unreadCount: state.unreadCount + 1,
    }));

    console.log('📝 Notification added:', newNotification);
  },

  markAsRead: (notificationId) => {
    set((state) => {
      const notifications = state.notifications.map((notification) =>
        notification.id === notificationId
          ? {...notification, read: true}
          : notification
      );

      const unreadCount = notifications.filter((n) => !n.read).length;

      return {notifications, unreadCount};
    });
  },

  markAllAsRead: () => {
    set((state) => ({
      notifications: state.notifications.map((notification) => ({
        ...notification,
        read: true,
      })),
      unreadCount: 0,
    }));
  },

  removeNotification: (notificationId) => {
    set((state) => {
      const notifications = state.notifications.filter(
        (notification) => notification.id !== notificationId
      );
      const unreadCount = notifications.filter((n) => !n.read).length;
      return {notifications, unreadCount};
    });
  },

  clearAllNotifications: () => {
    set({
      notifications: [],
      unreadCount: 0,
    });
  },

  setFCMToken: (token) => {
    set({fcmToken: token});
    console.log('🔔 FCM token updated in store:', token);
  },

  setNotificationsEnabled: (enabled) => {
    set({notificationsEnabled: enabled});
    console.log('🔔 Notifications enabled:', enabled);
  },

  getUnreadNotifications: () => {
    return get().notifications.filter((notification) => !notification.read);
  },

  initializeFCM: async () => {
    try {
      console.log('🔔 Initializing FCM service...');
      await fcmService.initialize();
      
      const token = fcmService.getFCMToken();
      if (token) {
        get().setFCMToken(token);
      }

      console.log('🔔 FCM service initialized successfully');
    } catch (error) {
      console.error('🔔 FCM initialization failed:', error);
      // Continue without FCM - don't crash the app
    }
  },

  sendTestNotification: async () => {
    try {
      await fcmService.sendTestNotification();
      
      // Also add to local notifications
      get().addNotification({
        type: 'new_order',
        title: 'Test Notification',
        body: 'This is a test notification to verify FCM integration',
        data: {test: true},
      });
    } catch (error) {
      console.error('🔔 Failed to send test notification:', error);
    }
  },
}));

// Export notification types for easier access
export type {NotificationData} from '../services/fcm';