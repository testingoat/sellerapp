import React, {useState, useEffect, useCallback, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Modal,
  TextInput,
  ScrollView,
  Dimensions,
  Vibration,
} from 'react-native';

declare type Timeout = ReturnType<typeof setTimeout>;
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useFocusEffect} from '@react-navigation/native';

import {ActionButton} from '../../components/ui/ActionButton';
import {StatusBadge} from '../../components/ui/StatusBadge';
import {BusinessMetricCard} from '../../components/ui/BusinessMetricCard';
import {useOrderStore} from '../../state/orderStore';
import {useAuthStore} from '../../state/authStore';
import {useNotificationStore} from '../../state/notificationStore';
import {socketService} from '../../services/socketService';
import {apiService} from '../../services/api';
import {sellerTheme, globalStyles} from '../../styles/theme';
import type {Order} from '../../state/orderStore';

type OrderFilter = 'all' | 'pending' | 'accepted' | 'preparing' | 'ready';
type SortOption = 'time' | 'amount' | 'priority';

const {width} = Dimensions.get('window');

export const OrderQueueScreen: React.FC = () => {
  const {seller} = useAuthStore();
  const {addNotification} = useNotificationStore();
  const {
    orders,
    pendingOrders,
    loading,
    setOrders,
    setPendingOrders,
    setLoading,

    updateOrderStatus,
    getTodayOrders,
    getTodayRevenue,
  } = useOrderStore();
  
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<OrderFilter>('pending');
  const [sortBy, setSortBy] = useState<SortOption>('time');
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [estimatedTime, setEstimatedTime] = useState('30');
  const [rejectionReason, setRejectionReason] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [isAutoRefresh, setIsAutoRefresh] = useState(true);
  const [lastOrderCount, setLastOrderCount] = useState(0);
  const [connectionStatus, setConnectionStatus] = useState('Connected');
  
  const autoRefreshInterval = useRef<Timeout | null>(null);
  const previousOrdersRef = useRef<Order[]>([]);

  const rejectionReasons = [
    'Out of stock',
    'Store closed',
    'Too busy',
    'Delivery area not covered',
    'Payment issue',
    'Other',
  ];

  // Real-time order monitoring
  useEffect(() => {
    const checkForNewOrders = () => {
      const currentOrderCount = pendingOrders.length;
      if (currentOrderCount > lastOrderCount && lastOrderCount > 0) {
        // New order received
        playNewOrderNotification();
        addNotification({
          type: 'new_order',
          title: 'New Order Received!',
          body: `You have ${currentOrderCount} pending orders`,
        });
      }
      setLastOrderCount(currentOrderCount);
    };

    checkForNewOrders();
  }, [pendingOrders.length, lastOrderCount, addNotification]);

  // Socket connection monitoring
  useEffect(() => {
    const checkConnection = () => {
      const isConnected = socketService.isSocketConnected();
      setConnectionStatus(isConnected ? 'Connected' : 'Disconnected');
    };

    const interval = setInterval(checkConnection, 3000);
    return () => clearInterval(interval);
  }, []);

  // Auto-refresh orders
  useEffect(() => {
    if (isAutoRefresh) {
      autoRefreshInterval.current = setInterval(() => {
        fetchOrders(true); // Silent refresh
      }, 15000); // Refresh every 15 seconds
    } else {
      if (autoRefreshInterval.current) {
        clearInterval(autoRefreshInterval.current);
      }
    }

    return () => {
      if (autoRefreshInterval.current) {
        clearInterval(autoRefreshInterval.current);
      }
    };
  }, [isAutoRefresh]);

  const playNewOrderNotification = () => {
    try {
      // Vibrate phone
      Vibration.vibrate([0, 250, 100, 250]);
      
      console.log('🔔 New order notification played');
      // In a real app, you'd play a sound file here
      // import Sound from 'react-native-sound';
      // const sound = new Sound('new_order.mp3', Sound.MAIN_BUNDLE, ...);
    } catch (error) {
      console.error('Failed to play notification:', error);
    }
  };

  const fetchOrders = async (silentRefresh: boolean = false) => {
    try {
      if (!silentRefresh) {
        setLoading(true);
      }
      
      const [allOrders, pending] = await Promise.all([
        apiService.getOrders(),
        apiService.getPendingOrders(),
      ]);
      
      setOrders(allOrders);
      setPendingOrders(pending);
      
      // Store previous orders for comparison
      previousOrdersRef.current = allOrders;
      
      if (!silentRefresh) {
        console.log('📎 Orders refreshed:', {
          total: allOrders.length,
          pending: pending.length,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (error: any) {
      console.error('Failed to fetch orders:', error);
      if (!silentRefresh) {
        Alert.alert('Error', 'Failed to load orders. Please try again.');
      }
    } finally {
      if (!silentRefresh) {
        setLoading(false);
      }
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchOrders();
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchOrders();
      // Ensure socket connection is active
      if (seller) {
        socketService.connect();
      }
    }, [seller])
  );

  const getFilteredOrders = () => {
    let filtered: Order[] = [];
    
    switch (filter) {
      case 'pending':
        filtered = pendingOrders;
        break;
      case 'accepted':
        filtered = orders.filter(order => order.status === 'confirmed');
        break;
      case 'preparing':
        filtered = orders.filter(order => order.status === 'preparing');
        break;
      case 'ready':
        filtered = orders.filter(order => order.status === 'ready_for_pickup');
        break;
      default:
        filtered = orders;
    }
    
    // Apply sorting
    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'time':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'amount':
          return b.pricing.total - a.pricing.total;
        case 'priority':
          // Priority based on order value and time
          const aPriority = a.pricing.total + (Date.now() - new Date(a.createdAt).getTime()) / 60000;
          const bPriority = b.pricing.total + (Date.now() - new Date(b.createdAt).getTime()) / 60000;
          return bPriority - aPriority;
        default:
          return 0;
      }
    });
  };

  const getOrderPriority = (order: Order) => {
    const orderAge = (Date.now() - new Date(order.createdAt).getTime()) / 60000; // minutes
    const orderValue = order.pricing.total;
    
    if (orderAge > 30) return 'high';
    if (orderValue > 1000) return 'high';
    if (orderAge > 15) return 'medium';
    return 'normal';
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return sellerTheme.colors.error;
      case 'medium': return sellerTheme.colors.warning;
      default: return sellerTheme.colors.onSurfaceVariant;
    }
  };

  const handleAcceptOrder = (order: Order) => {
    setSelectedOrder(order);
    setEstimatedTime('30');
    setShowAcceptModal(true);
  };

  const handleRejectOrder = (order: Order) => {
    setSelectedOrder(order);
    setRejectionReason('');
    setCustomReason('');
    setShowRejectModal(true);
  };

  const confirmAcceptOrder = async () => {
    if (!selectedOrder) return;

    try {
      const time = parseInt(estimatedTime);
      await apiService.acceptOrder(selectedOrder._id, time);
      
      // Send real-time update via socket
      socketService.acceptOrder(selectedOrder._id, time);
      
      Alert.alert('Success', `Order accepted with ${time} minutes estimated time`);
      setShowAcceptModal(false);
      setSelectedOrder(null);
    } catch (error: any) {
      console.error('Failed to accept order:', error);
      Alert.alert('Error', 'Failed to accept order. Please try again.');
    }
  };

  const confirmRejectOrder = async () => {
    if (!selectedOrder) return;

    const reason = rejectionReason === 'Other' ? customReason : rejectionReason;
    if (!reason.trim()) {
      Alert.alert('Error', 'Please provide a reason for rejection');
      return;
    }

    try {
      await apiService.rejectOrder(selectedOrder._id, reason);
      
      // Send real-time update via socket
      socketService.rejectOrder(selectedOrder._id, reason);
      
      Alert.alert('Order Rejected', 'Order has been rejected and customer will be notified.');
      setShowRejectModal(false);
      setSelectedOrder(null);
    } catch (error: any) {
      console.error('Failed to reject order:', error);
      Alert.alert('Error', 'Failed to reject order. Please try again.');
    }
  };

  const handleStatusUpdate = async (orderId: string, newStatus: Order['status']) => {
    try {
      await apiService.updateOrderStatus(orderId, newStatus);
      updateOrderStatus(orderId, newStatus);
      socketService.updateOrderStatus(orderId, newStatus);
      
      const statusMessages: Record<string, string> = {
        preparing: 'Order marked as preparing',
        ready_for_pickup: 'Order marked as ready for pickup',
        delivered: 'Order completed successfully',
      };
      
      Alert.alert('Success', statusMessages[newStatus] || 'Order status updated');
    } catch (error: any) {
      console.error('Failed to update order status:', error);
      Alert.alert('Error', 'Failed to update order status. Please try again.');
    }
  };

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getOrderStatusActions = (order: Order) => {
    switch (order.status) {
      case 'pending':
        return (
          <View style={styles.orderActions}>
            <ActionButton
              title="Reject"
              onPress={() => handleRejectOrder(order)}
              variant="error"
              size="small"
              style={styles.actionButton}
            />
            <ActionButton
              title="Accept"
              onPress={() => handleAcceptOrder(order)}
              variant="primary"
              size="small"
              style={styles.actionButton}
            />
          </View>
        );
      case 'confirmed':
        return (
          <ActionButton
            title="Start Preparing"
            onPress={() => handleStatusUpdate(order._id, 'preparing')}
            variant="warning"
            size="small"
            icon="restaurant"
          />
        );
      case 'preparing':
        return (
          <ActionButton
            title="Mark Ready"
            onPress={() => handleStatusUpdate(order._id, 'ready_for_pickup')}
            variant="success"
            size="small"
            icon="check-circle"
          />
        );
      case 'ready_for_pickup':
        return (
          <ActionButton
            title="Complete Order"
            onPress={() => handleStatusUpdate(order._id, 'delivered')}
            variant="success"
            size="small"
            icon="done-all"
          />
        );
      default:
        return null;
    }
  };

  const renderOrderCard = ({item}: {item: Order}) => {
    const priority = getOrderPriority(item);
    const priorityColor = getPriorityColor(priority);
    const orderAge = Math.floor((Date.now() - new Date(item.createdAt).getTime()) / 60000);
    
    return (
      <View style={[styles.orderCard, priority === 'high' && styles.highPriorityCard]}>
        {/* Priority Indicator */}
        {priority !== 'normal' && (
          <View style={[styles.priorityBadge, {backgroundColor: priorityColor}]}>
            <Text style={styles.priorityText}>
              {priority.toUpperCase()}
            </Text>
          </View>
        )}
        
        {/* Order Header */}
        <View style={styles.orderHeader}>
          <View style={styles.orderInfo}>
            <View style={styles.orderNumberContainer}>
              <Text style={styles.orderNumber}>#{item.orderNumber}</Text>
              {orderAge > 0 && (
                <Text style={[styles.orderAge, orderAge > 30 && styles.urgentAge]}>
                  {orderAge}m ago
                </Text>
              )}
            </View>
            <Text style={styles.orderTime}>{formatTime(item.createdAt)}</Text>
          </View>
          <StatusBadge status={item.status} type="order" size="medium" />
        </View>

        {/* Customer Info */}
        <View style={styles.customerInfo}>
          <Icon name="person" size={16} color={sellerTheme.colors.onSurfaceVariant} />
          <Text style={styles.customerName}>{item.customerName}</Text>
          <TouchableOpacity style={styles.phoneButton}>
            <Icon name="phone" size={16} color={sellerTheme.colors.primary} />
            <Text style={styles.customerPhone}>{item.customerPhone}</Text>
          </TouchableOpacity>
        </View>

        {/* Order Items */}
        <View style={styles.orderItems}>
          {item.items.slice(0, 3).map((orderItem, index) => (
            <Text key={index} style={styles.orderItem}>
              {orderItem.quantity}x {orderItem.name}
            </Text>
          ))}
          {item.items.length > 3 && (
            <Text style={styles.moreItems}>+{item.items.length - 3} more items</Text>
          )}
        </View>

        {/* Order Total and Distance */}
        <View style={styles.orderMeta}>
          <View style={styles.orderTotal}>
            <Text style={styles.totalLabel}>Total:</Text>
            <Text style={styles.totalAmount}>{formatCurrency(item.pricing.total)}</Text>
          </View>
          {item.addresses.delivery && (
            <View style={styles.distanceInfo}>
              <Icon name="location-on" size={14} color={sellerTheme.colors.onSurfaceVariant} />
              <Text style={styles.distanceText}>2.5 km</Text>
            </View>
          )}
        </View>

        {/* Action Buttons */}
        {getOrderStatusActions(item)}
      </View>
    );
  };

  const filteredOrders = getFilteredOrders();
  const todayOrders = getTodayOrders();
  const todayRevenue = getTodayRevenue();

  return (
    <SafeAreaView style={globalStyles.container}>
      {/* Enhanced Header with Status */}
      <View style={styles.enhancedHeader}>
        <View style={styles.connectionStatus}>
          <View style={[
            styles.statusDot, 
            {backgroundColor: connectionStatus === 'Connected' ? sellerTheme.colors.success : sellerTheme.colors.error}
          ]} />
          <Text style={styles.connectionText}>{connectionStatus}</Text>
        </View>
        
        <View style={styles.headerControls}>
          <TouchableOpacity
            style={[styles.controlButton, isAutoRefresh && styles.controlButtonActive]}
            onPress={() => setIsAutoRefresh(!isAutoRefresh)}
          >
            <Icon 
              name={isAutoRefresh ? 'sync' : 'sync-disabled'} 
              size={20} 
              color={isAutoRefresh ? sellerTheme.colors.primary : sellerTheme.colors.onSurfaceVariant} 
            />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.controlButton}
            onPress={() => {
              const nextSort: SortOption = sortBy === 'time' ? 'amount' : sortBy === 'amount' ? 'priority' : 'time';
              setSortBy(nextSort);
            }}
          >
            <Icon name="sort" size={20} color={sellerTheme.colors.onSurfaceVariant} />
            <Text style={styles.sortText}>{sortBy}</Text>
          </TouchableOpacity>
        </View>
      </View>
      {/* Header Stats */}
      <View style={styles.headerStats}>
        <View style={styles.statsRow}>
          <BusinessMetricCard
            title="Today's Orders"
            value={todayOrders.length}
            icon="receipt"
            color="pending"
          />
          <BusinessMetricCard
            title="Pending Orders"
            value={pendingOrders.length}
            icon="pending-actions"
            color="pending"
          />
          <BusinessMetricCard
            title="Revenue"
            value={formatCurrency(todayRevenue)}
            icon="attach-money"
            color="revenue"
          />
        </View>
      </View>

      {/* Filter Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterTabs}>
        {(['all', 'pending', 'accepted', 'preparing', 'ready'] as OrderFilter[]).map((filterType) => (
          <TouchableOpacity
            key={filterType}
            style={[
              styles.filterTab,
              filter === filterType && styles.filterTabActive,
            ]}
            onPress={() => setFilter(filterType)}
          >
            <Text
              style={[
                styles.filterTabText,
                filter === filterType && styles.filterTabTextActive,
              ]}
            >
              {filterType.charAt(0).toUpperCase() + filterType.slice(1)}
              {filterType === 'pending' && pendingOrders.length > 0 && (
                <Text style={styles.badgeText}> ({pendingOrders.length})</Text>
              )}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Orders List */}
      <FlatList
        data={filteredOrders}
        renderItem={renderOrderCard}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.ordersList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon name="inbox" size={64} color={sellerTheme.colors.onSurfaceVariant} />
            <Text style={styles.emptyStateTitle}>
              {filter === 'pending' ? 'No Pending Orders' : `No ${filter} Orders`}
            </Text>
            <Text style={styles.emptyStateText}>
              {filter === 'pending'
                ? 'New orders will appear here when customers place them'
                : `No orders with ${filter} status at the moment`}
            </Text>
          </View>
        }
      />

      {/* Accept Order Modal */}
      <Modal
        visible={showAcceptModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAcceptModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Accept Order</Text>
            <Text style={styles.modalSubtitle}>
              Order #{selectedOrder?.orderNumber}
            </Text>
            
            <View style={styles.timeSection}>
              <Text style={styles.sectionLabel}>Estimated Preparation Time (minutes)</Text>
              <TextInput
                style={styles.timeInput}
                value={estimatedTime}
                onChangeText={setEstimatedTime}
                keyboardType="numeric"
                placeholder="30"
              />
            </View>
            
            <View style={styles.modalButtons}>
              <ActionButton
                title="Cancel"
                onPress={() => setShowAcceptModal(false)}
                variant="outline"
                style={styles.modalButton}
              />
              <ActionButton
                title="Accept Order"
                onPress={confirmAcceptOrder}
                variant="primary"
                style={styles.modalButton}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Reject Order Modal */}
      <Modal
        visible={showRejectModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowRejectModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Reject Order</Text>
            <Text style={styles.modalSubtitle}>
              Order #{selectedOrder?.orderNumber}
            </Text>
            
            <View style={styles.reasonSection}>
              <Text style={styles.sectionLabel}>Reason for rejection</Text>
              {rejectionReasons.map((reason) => (
                <TouchableOpacity
                  key={reason}
                  style={[
                    styles.reasonOption,
                    rejectionReason === reason && styles.reasonOptionSelected,
                  ]}
                  onPress={() => setRejectionReason(reason)}
                >
                  <View
                    style={[
                      styles.radioButton,
                      rejectionReason === reason && styles.radioButtonSelected,
                    ]}
                  />
                  <Text style={styles.reasonText}>{reason}</Text>
                </TouchableOpacity>
              ))}
              
              {rejectionReason === 'Other' && (
                <TextInput
                  style={styles.customReasonInput}
                  value={customReason}
                  onChangeText={setCustomReason}
                  placeholder="Please specify the reason..."
                  multiline
                  numberOfLines={3}
                />
              )}
            </View>
            
            <View style={styles.modalButtons}>
              <ActionButton
                title="Cancel"
                onPress={() => setShowRejectModal(false)}
                variant="outline"
                style={styles.modalButton}
              />
              <ActionButton
                title="Reject Order"
                onPress={confirmRejectOrder}
                variant="error"
                style={styles.modalButton}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  enhancedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: sellerTheme.spacing.lg,
    paddingVertical: sellerTheme.spacing.md,
    backgroundColor: sellerTheme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: sellerTheme.colors.outline,
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: sellerTheme.spacing.sm,
  },
  connectionText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
  },
  headerControls: {
    flexDirection: 'row',
    gap: sellerTheme.spacing.sm,
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: sellerTheme.spacing.sm,
    paddingVertical: sellerTheme.spacing.xs,
    borderRadius: sellerTheme.borderRadius.sm,
    backgroundColor: sellerTheme.colors.surfaceVariant,
  },
  controlButtonActive: {
    backgroundColor: sellerTheme.colors.primary,
  },
  sortText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginLeft: 4,
    textTransform: 'capitalize',
  },
  orderCard: {
    backgroundColor: sellerTheme.colors.surface,
    borderRadius: sellerTheme.borderRadius.lg,
    padding: sellerTheme.spacing.md,
    marginHorizontal: sellerTheme.spacing.md,
    marginVertical: sellerTheme.spacing.sm,
    elevation: sellerTheme.elevation.card,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    position: 'relative',
  },
  highPriorityCard: {
    borderLeftWidth: 4,
    borderLeftColor: sellerTheme.colors.error,
  },
  priorityBadge: {
    position: 'absolute',
    top: -1,
    right: -1,
    paddingHorizontal: sellerTheme.spacing.sm,
    paddingVertical: 2,
    borderTopRightRadius: sellerTheme.borderRadius.lg,
    borderBottomLeftRadius: sellerTheme.borderRadius.sm,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '600',
    color: sellerTheme.colors.onError,
  },
  orderNumberContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sellerTheme.spacing.sm,
  },
  orderAge: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.warning,
    fontWeight: '500',
  },
  urgentAge: {
    color: sellerTheme.colors.error,
    fontWeight: '600',
  },
  phoneButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 'auto',
    paddingHorizontal: sellerTheme.spacing.sm,
    paddingVertical: 2,
    borderRadius: sellerTheme.borderRadius.sm,
    backgroundColor: `${sellerTheme.colors.primary}10`,
  },
  orderMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.sm,
  },
  distanceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  distanceText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginLeft: 2,
  },
  headerStats: {
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
    backgroundColor: sellerTheme.colors.surface,
  },
  statsRow: {
    flexDirection: 'row',
    gap: sellerTheme.spacing.sm,
  },
  statCard: {
    flex: 1,
  },
  filterTabs: {
    paddingHorizontal: sellerTheme.spacing.md,
    marginBottom: sellerTheme.spacing.sm,
    backgroundColor: sellerTheme.colors.surface,
  },
  filterTab: {
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
    borderRadius: sellerTheme.borderRadius.md,
    marginRight: sellerTheme.spacing.sm,
    backgroundColor: sellerTheme.colors.surfaceVariant,
  },
  filterTabActive: {
    backgroundColor: sellerTheme.colors.primary,
  },
  filterTabText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    fontWeight: '500',
    color: sellerTheme.colors.onSurfaceVariant,
  },
  filterTabTextActive: {
    color: sellerTheme.colors.onPrimary,
    fontWeight: '600',
  },
  badgeText: {
    fontWeight: '600',
  },
  ordersList: {
    padding: sellerTheme.spacing.md,
    flexGrow: 1,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.md,
  },
  orderInfo: {
    flex: 1,
  },
  orderNumber: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: '600',
    color: sellerTheme.colors.onSurface,
  },
  orderTime: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginTop: 2,
  },
  customerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
    backgroundColor: `${sellerTheme.colors.primary}05`,
    borderRadius: sellerTheme.borderRadius.md,
    paddingHorizontal: sellerTheme.spacing.sm,
  },
  customerName: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurface,
    marginLeft: sellerTheme.spacing.sm,
    flex: 1,
  },
  phoneIcon: {
    marginLeft: sellerTheme.spacing.md,
  },
  customerPhone: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginLeft: sellerTheme.spacing.sm,
  },
  orderItems: {
    marginBottom: sellerTheme.spacing.md,
  },
  orderItem: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurface,
    marginBottom: 4,
  },
  moreItems: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    fontStyle: 'italic',
  },
  orderTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.md,
    paddingTop: sellerTheme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: sellerTheme.colors.outline,
  },
  totalLabel: {
    fontSize: sellerTheme.typography.body.fontSize,
    fontWeight: '500',
    color: sellerTheme.colors.onSurface,
  },
  totalAmount: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: '600',
    color: sellerTheme.colors.revenue,
  },
  orderActions: {
    flexDirection: 'row',
    gap: sellerTheme.spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: sellerTheme.spacing.xxl,
  },
  emptyStateTitle: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: '600',
    color: sellerTheme.colors.onSurface,
    marginTop: sellerTheme.spacing.lg,
    marginBottom: sellerTheme.spacing.sm,
  },
  emptyStateText: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: sellerTheme.colors.surface,
    borderRadius: sellerTheme.borderRadius.lg,
    padding: sellerTheme.spacing.xl,
    margin: sellerTheme.spacing.lg,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: '600',
    color: sellerTheme.colors.onSurface,
    marginBottom: sellerTheme.spacing.sm,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginBottom: sellerTheme.spacing.lg,
    textAlign: 'center',
  },
  timeSection: {
    marginBottom: sellerTheme.spacing.lg,
  },
  sectionLabel: {
    fontSize: sellerTheme.typography.caption.fontSize,
    fontWeight: '500',
    color: sellerTheme.colors.onSurface,
    marginBottom: sellerTheme.spacing.sm,
  },
  timeInput: {
    borderWidth: 1,
    borderColor: sellerTheme.colors.outline,
    borderRadius: sellerTheme.borderRadius.md,
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurface,
    textAlign: 'center',
  },
  reasonSection: {
    marginBottom: sellerTheme.spacing.lg,
  },
  reasonOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: sellerTheme.spacing.sm,
    marginBottom: sellerTheme.spacing.xs,
  },
  reasonOptionSelected: {
    backgroundColor: `${sellerTheme.colors.primary}15`,
    borderRadius: sellerTheme.borderRadius.md,
    paddingHorizontal: sellerTheme.spacing.sm,
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: sellerTheme.colors.outline,
    marginRight: sellerTheme.spacing.sm,
  },
  radioButtonSelected: {
    borderColor: sellerTheme.colors.primary,
    backgroundColor: sellerTheme.colors.primary,
  },
  reasonText: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurface,
    flex: 1,
  },
  customReasonInput: {
    borderWidth: 1,
    borderColor: sellerTheme.colors.outline,
    borderRadius: sellerTheme.borderRadius.md,
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurface,
    minHeight: 80,
    textAlignVertical: 'top',
    marginTop: sellerTheme.spacing.sm,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: sellerTheme.spacing.md,
  },
  modalButton: {
    flex: 1,
  },
});