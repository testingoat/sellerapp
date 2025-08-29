import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useNotificationStore, Notification} from '../../state/notificationStore';
import {sellerTheme, globalStyles} from '../../styles/theme';

interface NotificationItemProps {
  notification: Notification;
  onPress: (notification: Notification) => void;
  onRemove: (notificationId: string) => void;
}

const NotificationItem: React.FC<NotificationItemProps> = ({
  notification,
  onPress,
  onRemove,
}) => {
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'new_order':
        return 'receipt';
      case 'order_update':
        return 'update';
      case 'low_stock':
        return 'warning';
      case 'payment':
        return 'payment';
      default:
        return 'notifications';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'new_order':
        return sellerTheme.colors.success;
      case 'order_update':
        return sellerTheme.colors.primary;
      case 'low_stock':
        return sellerTheme.colors.warning;
      case 'payment':
        return sellerTheme.colors.revenue;
      default:
        return sellerTheme.colors.onSurfaceVariant;
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString();
  };

  return (
    <TouchableOpacity
      style={[
        styles.notificationItem,
        !notification.read && styles.unreadNotification,
      ]}
      onPress={() => onPress(notification)}
      activeOpacity={0.7}
    >
      <View style={styles.notificationContent}>
        <View style={styles.notificationHeader}>
          <View style={styles.iconContainer}>
            <Icon
              name={getNotificationIcon(notification.type)}
              size={24}
              color={getNotificationColor(notification.type)}
            />
          </View>
          <View style={styles.notificationText}>
            <Text style={[
              styles.notificationTitle,
              !notification.read && styles.unreadTitle,
            ]}>
              {notification.title}
            </Text>
            <Text style={styles.notificationBody} numberOfLines={2}>
              {notification.body}
            </Text>
            <Text style={styles.notificationTime}>
              {formatTimestamp(notification.timestamp)}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.removeButton}
            onPress={() => onRemove(notification.id)}
            hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
          >
            <Icon name="close" size={20} color={sellerTheme.colors.onSurfaceVariant} />
          </TouchableOpacity>
        </View>
        {!notification.read && <View style={styles.unreadIndicator} />}
      </View>
    </TouchableOpacity>
  );
};

export const NotificationCenter: React.FC = () => {
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearAllNotifications,
    sendTestNotification,
  } = useNotificationStore();

  const handleNotificationPress = (notification: Notification) => {
    if (!notification.read) {
      markAsRead(notification.id);
    }

    // Handle navigation based on notification type
    const {type, data} = notification;
    switch (type) {
      case 'new_order':
      case 'order_update':
        console.log('🔔 Navigate to order:', data?.orderId);
        // Navigate to order details
        break;
      case 'low_stock':
        console.log('🔔 Navigate to inventory');
        // Navigate to inventory management
        break;
      case 'payment':
        console.log('🔔 Navigate to earnings');
        // Navigate to earnings/analytics
        break;
      default:
        console.log('🔔 General notification pressed');
        break;
    }
  };

  const handleClearAll = () => {
    Alert.alert(
      'Clear All Notifications',
      'Are you sure you want to clear all notifications?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: clearAllNotifications,
        },
      ]
    );
  };

  const handleTestNotification = () => {
    sendTestNotification();
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.title}>Notifications</Text>
          {unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>{unreadCount}</Text>
            </View>
          )}
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={handleTestNotification}
          >
            <Icon name="notifications-active" size={24} color={sellerTheme.colors.primary} />
          </TouchableOpacity>
          {notifications.length > 0 && (
            <TouchableOpacity
              style={styles.headerButton}
              onPress={markAllAsRead}
            >
              <Icon name="done-all" size={24} color={sellerTheme.colors.primary} />
            </TouchableOpacity>
          )}
          {notifications.length > 0 && (
            <TouchableOpacity
              style={styles.headerButton}
              onPress={handleClearAll}
            >
              <Icon name="clear-all" size={24} color={sellerTheme.colors.error} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {notifications.length === 0 ? (
        <View style={styles.emptyState}>
          <Icon
            name="notifications-none"
            size={64}
            color={sellerTheme.colors.onSurfaceVariant}
          />
          <Text style={styles.emptyStateTitle}>No Notifications</Text>
          <Text style={styles.emptyStateText}>
            You'll see order updates, stock alerts, and other important notifications here.
          </Text>
          <TouchableOpacity
            style={styles.testButton}
            onPress={handleTestNotification}
          >
            <Icon name="notifications-active" size={20} color={sellerTheme.colors.onPrimary} />
            <Text style={styles.testButtonText}>Send Test Notification</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView style={styles.notificationsList} showsVerticalScrollIndicator={false}>
          {notifications.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onPress={handleNotificationPress}
              onRemove={removeNotification}
            />
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: sellerTheme.spacing.lg,
    backgroundColor: sellerTheme.colors.surface,
    elevation: sellerTheme.elevation.card,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: sellerTheme.typography.display.fontSize,
    fontWeight: sellerTheme.typography.display.fontWeight,
    color: sellerTheme.colors.onSurface,
  },
  unreadBadge: {
    backgroundColor: sellerTheme.colors.error,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: sellerTheme.spacing.sm,
    minWidth: 24,
    alignItems: 'center',
  },
  unreadBadgeText: {
    color: sellerTheme.colors.onError,
    fontSize: 12,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    gap: sellerTheme.spacing.sm,
  },
  headerButton: {
    padding: sellerTheme.spacing.sm,
  },
  notificationsList: {
    flex: 1,
  },
  notificationItem: {
    backgroundColor: sellerTheme.colors.surface,
    marginHorizontal: sellerTheme.spacing.md,
    marginVertical: sellerTheme.spacing.xs,
    borderRadius: sellerTheme.borderRadius.lg,
    elevation: sellerTheme.elevation.card,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  unreadNotification: {
    borderLeftWidth: 4,
    borderLeftColor: sellerTheme.colors.primary,
  },
  notificationContent: {
    padding: sellerTheme.spacing.md,
    position: 'relative',
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconContainer: {
    marginRight: sellerTheme.spacing.md,
    paddingTop: 2,
  },
  notificationText: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: sellerTheme.typography.body.fontSize,
    fontWeight: '500',
    color: sellerTheme.colors.onSurface,
    marginBottom: 4,
  },
  unreadTitle: {
    fontWeight: '600',
  },
  notificationBody: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    lineHeight: 18,
    marginBottom: 4,
  },
  notificationTime: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
  },
  removeButton: {
    padding: 4,
  },
  unreadIndicator: {
    position: 'absolute',
    top: sellerTheme.spacing.md,
    right: sellerTheme.spacing.md,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: sellerTheme.colors.primary,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: sellerTheme.spacing.xl,
  },
  emptyStateTitle: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: sellerTheme.typography.headline.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginTop: sellerTheme.spacing.lg,
    marginBottom: sellerTheme.spacing.sm,
  },
  emptyStateText: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: sellerTheme.spacing.xl,
  },
  testButton: {
    backgroundColor: sellerTheme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: sellerTheme.spacing.lg,
    paddingVertical: sellerTheme.spacing.md,
    borderRadius: sellerTheme.borderRadius.full,
    gap: sellerTheme.spacing.sm,
  },
  testButtonText: {
    color: sellerTheme.colors.onPrimary,
    fontSize: sellerTheme.typography.body.fontSize,
    fontWeight: '600',
  },
});