import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
  FlatList,
  TextInput,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useFocusEffect} from '@react-navigation/native';

import {ActionButton} from '../../components/ui/ActionButton';
import {StatusBadge} from '../../components/ui/StatusBadge';
import {BusinessMetricCard} from '../../components/ui/BusinessMetricCard';
import {useOrderStore} from '../../state/orderStore';
import {useAuthStore} from '../../state/authStore';
import {apiService} from '../../services/api';
import {socketService} from '../../services/socketService';
import {sellerTheme, globalStyles} from '../../styles/theme';
import type {Order} from '../../state/orderStore';

type OrderFilter = 'all' | 'pending' | 'preparing' | 'ready' | 'completed';

export const OrdersScreen: React.FC = () => {
  const {seller} = useAuthStore();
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
    getOrdersByStatus,
  } = useOrderStore();
  
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<OrderFilter>('pending');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchOrders = async () => {
    try {
      setLoading(true);
      // Mock data for demonstration
      const mockOrders: Order[] = [
        {
          _id: '1',
          orderNumber: 'ORD-001',
          customerId: 'cust1',
          customerName: 'John Doe',
          customerPhone: '9876543210',
          sellerId: seller?._id || '',
          items: [
            {
              productId: '1',
              name: 'Fresh Tomatoes',
              quantity: 2,
              unitPrice: 40,
              totalPrice: 80,
              image: '',
            },
          ],
          pricing: {
            subtotal: 80,
            deliveryFee: 20,
            tax: 8,
            discount: 0,
            total: 108,
          },
          addresses: {
            pickup: {
              name: 'Store',
              phone: '9876543210',
              address: 'Store Address',
            },
            delivery: {
              name: 'John Doe',
              phone: '9876543210',
              address: '123 Main St, City',
            },
          },
          status: 'pending',
          timeline: [
            {
              status: 'pending',
              timestamp: new Date().toISOString(),
            },
          ],
          payment: {
            method: 'cod',
            status: 'pending',
          },
          delivery: {
            estimatedTime: new Date(Date.now() + 30 * 60000).toISOString(),
            instructions: 'Ring the bell',
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          _id: '2',
          orderNumber: 'ORD-002',
          customerId: 'cust2',
          customerName: 'Jane Smith',
          customerPhone: '9876543211',
          sellerId: seller?._id || '',
          items: [
            {
              productId: '2',
              name: 'Organic Apples',
              quantity: 1,
              unitPrice: 120,
              totalPrice: 120,
              image: '',
            },
          ],
          pricing: {
            subtotal: 120,
            deliveryFee: 20,
            tax: 12,
            discount: 10,
            total: 142,
          },
          addresses: {
            pickup: {
              name: 'Store',
              phone: '9876543210',
              address: 'Store Address',
            },
            delivery: {
              name: 'Jane Smith',
              phone: '9876543211',
              address: '456 Oak Ave, City',
            },
          },
          status: 'preparing',
          timeline: [
            {
              status: 'pending',
              timestamp: new Date(Date.now() - 10 * 60000).toISOString(),
            },
            {
              status: 'confirmed',
              timestamp: new Date(Date.now() - 8 * 60000).toISOString(),
            },
            {
              status: 'preparing',
              timestamp: new Date(Date.now() - 5 * 60000).toISOString(),
            },
          ],
          payment: {
            method: 'online',
            status: 'completed',
          },
          delivery: {
            estimatedTime: new Date(Date.now() + 20 * 60000).toISOString(),
          },
          createdAt: new Date(Date.now() - 15 * 60000).toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];
      
      setOrders(mockOrders);
      setPendingOrders(mockOrders.filter(order => order.status === 'pending'));
    } catch (error: any) {
      console.error('Failed to fetch orders:', error);
      Alert.alert('Error', 'Failed to load orders. Please try again.');
    } finally {
      setLoading(false);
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
    }, [])
  );

  const getFilteredOrders = () => {
    let filtered = orders;

    // Apply filter
    if (filter !== 'all') {
      filtered = getOrdersByStatus(filter === 'ready' ? 'ready_for_pickup' : filter === 'completed' ? 'delivered' : filter);
    }

    // Apply search
    if (searchQuery) {
      filtered = filtered.filter(order =>
        order.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.customerPhone.includes(searchQuery)
      );
    }

    return filtered;
  };

  const handleAcceptOrder = async (orderId: string) => {
    try {
      updateOrderStatus(orderId, 'confirmed', 'Order accepted by seller');
      socketService.acceptOrder(orderId, 30); // 30 minutes estimated time
      Alert.alert('Success', 'Order accepted successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to accept order');
    }
  };

  const handleRejectOrder = (orderId: string) => {
    Alert.alert(
      'Reject Order',
      'Please select a reason for rejecting this order:',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Out of Stock',
          onPress: () => {
            updateOrderStatus(orderId, 'cancelled', 'Out of stock');
            socketService.rejectOrder(orderId, 'Out of stock');
            Alert.alert('Order Rejected', 'Customer has been notified');
          },
        },
        {
          text: 'Store Closed',
          onPress: () => {
            updateOrderStatus(orderId, 'cancelled', 'Store closed');
            socketService.rejectOrder(orderId, 'Store closed');
            Alert.alert('Order Rejected', 'Customer has been notified');
          },
        },
        {
          text: 'Too Busy',
          onPress: () => {
            updateOrderStatus(orderId, 'cancelled', 'Unable to fulfill - too busy');
            socketService.rejectOrder(orderId, 'Unable to fulfill - too busy');
            Alert.alert('Order Rejected', 'Customer has been notified');
          },
        },
      ]
    );
  };

  const handleUpdateStatus = (orderId: string, newStatus: Order['status']) => {
    updateOrderStatus(orderId, newStatus);
    socketService.updateOrderStatus(orderId, newStatus);
  };

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
  };

  const getTimeSince = (dateString: string) => {
    const minutes = Math.floor((Date.now() - new Date(dateString).getTime()) / 60000);
    if (minutes < 60) {
      return `${minutes}m ago`;
    }
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  const renderOrderCard = ({item}: {item: Order}) => {
    const isUrgent = item.status === 'pending' && 
      (Date.now() - new Date(item.createdAt).getTime()) > 10 * 60000; // 10 minutes
    
    return (
      <View style={[styles.orderCard, isUrgent && styles.urgentOrder]}>
        {/* Order Header */}
        <View style={styles.orderHeader}>
          <View style={styles.orderInfo}>
            <Text style={styles.orderNumber}>#{item.orderNumber}</Text>
            <Text style={styles.orderTime}>{getTimeSince(item.createdAt)}</Text>
          </View>
          <View style={styles.orderStatus}>
            <StatusBadge status={item.status} type="order" />
            {isUrgent && (
              <Icon name="priority-high" size={20} color={sellerTheme.colors.error} style={{marginLeft: 8}} />
            )}
          </View>
        </View>

        {/* Customer Info */}
        <View style={styles.customerInfo}>
          <View style={styles.customerDetails}>
            <Icon name="person" size={16} color={sellerTheme.colors.onSurfaceVariant} />
            <Text style={styles.customerName}>{item.customerName}</Text>
          </View>
          <View style={styles.customerDetails}>
            <Icon name="phone" size={16} color={sellerTheme.colors.onSurfaceVariant} />
            <Text style={styles.customerPhone}>{item.customerPhone}</Text>
          </View>
        </View>

        {/* Order Items */}
        <View style={styles.orderItems}>
          <Text style={styles.itemsHeader}>Items ({item.items.length}):</Text>
          {item.items.slice(0, 2).map((orderItem, index) => (
            <Text key={index} style={styles.itemText}>
              {orderItem.quantity}x {orderItem.name} - {formatCurrency(orderItem.totalPrice)}
            </Text>
          ))}
          {item.items.length > 2 && (
            <Text style={styles.moreItems}>+{item.items.length - 2} more items</Text>
          )}
        </View>

        {/* Order Total */}
        <View style={styles.orderTotal}>
          <Text style={styles.totalLabel}>Total Amount:</Text>
          <Text style={styles.totalAmount}>{formatCurrency(item.pricing.total)}</Text>
        </View>

        {/* Payment Info */}
        <View style={styles.paymentInfo}>
          <StatusBadge status={item.payment.status} type="payment" size="small" />
          <Text style={styles.paymentMethod}>
            {item.payment.method.toUpperCase()}
          </Text>
        </View>

        {/* Action Buttons */}
        {item.status === 'pending' && (
          <View style={styles.actionButtons}>
            <ActionButton
              title="Reject"
              onPress={() => handleRejectOrder(item._id)}
              variant="error"
              size="small"
              icon="close"
            />
            <ActionButton
              title="Accept"
              onPress={() => handleAcceptOrder(item._id)}
              variant="success"
              size="small"
              icon="check"
            />
          </View>
        )}
        
        {item.status === 'confirmed' && (
          <ActionButton
            title="Start Preparing"
            onPress={() => handleUpdateStatus(item._id, 'preparing')}
            variant="primary"
            size="small"
            icon="restaurant"
            fullWidth
          />
        )}
        
        {item.status === 'preparing' && (
          <ActionButton
            title="Mark Ready"
            onPress={() => handleUpdateStatus(item._id, 'ready_for_pickup')}
            variant="warning"
            size="small"
            icon="check-circle"
            fullWidth
          />
        )}
      </View>
    );
  };

  const filteredOrders = getFilteredOrders();
  const todayOrders = getTodayOrders();
  const todayRevenue = getTodayRevenue();

  return (
    <SafeAreaView style={globalStyles.container}>
      {/* Header Stats */}
      <View style={styles.headerStats}>
        <View style={styles.statsRow}>
          <BusinessMetricCard
            title="Today's Orders"
            value={todayOrders.length}
            subtitle={`${pendingOrders.length} pending`}
            icon="receipt-long"
            color="pending"
          />
          <BusinessMetricCard
            title="Today's Revenue"
            value={formatCurrency(todayRevenue)}
            subtitle="From completed orders"
            icon="attach-money"
            color="revenue"
          />
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Icon name="search" size={20} color={sellerTheme.colors.onSurfaceVariant} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by order, customer..."
          placeholderTextColor={sellerTheme.colors.onSurfaceVariant}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Filter Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterTabs}>
        {[
          {key: 'pending', label: 'Pending', count: pendingOrders.length},
          {key: 'preparing', label: 'Preparing', count: getOrdersByStatus('preparing').length},
          {key: 'ready', label: 'Ready', count: getOrdersByStatus('ready_for_pickup').length},
          {key: 'completed', label: 'Completed', count: getOrdersByStatus('delivered').length},
          {key: 'all', label: 'All', count: orders.length},
        ].map((filterOption) => (
          <TouchableOpacity
            key={filterOption.key}
            style={[
              styles.filterTab,
              filter === filterOption.key && styles.filterTabActive,
            ]}
            onPress={() => setFilter(filterOption.key as OrderFilter)}>
            <Text style={[
              styles.filterTabText,
              filter === filterOption.key && styles.filterTabTextActive,
            ]}>
              {filterOption.label} ({filterOption.count})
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
            <Icon name="receipt-long" size={64} color={sellerTheme.colors.onSurfaceVariant} />
            <Text style={styles.emptyStateTitle}>No Orders Found</Text>
            <Text style={styles.emptyStateText}>
              {searchQuery ? 'Try adjusting your search' : 'New orders will appear here'}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  headerStats: {
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: sellerTheme.colors.surfaceVariant,
    borderRadius: sellerTheme.borderRadius.md,
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
    marginHorizontal: sellerTheme.spacing.md,
    marginBottom: sellerTheme.spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurface,
    marginLeft: sellerTheme.spacing.sm,
  },
  filterTabs: {
    paddingHorizontal: sellerTheme.spacing.md,
    marginBottom: sellerTheme.spacing.sm,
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
    fontWeight: sellerTheme.typography.caption.fontWeight,
    color: sellerTheme.colors.onSurfaceVariant,
  },
  filterTabTextActive: {
    color: sellerTheme.colors.onPrimary,
    fontWeight: '600',
  },
  ordersList: {
    paddingHorizontal: sellerTheme.spacing.md,
    paddingBottom: sellerTheme.spacing.xl,
  },
  orderCard: {
    backgroundColor: sellerTheme.colors.surface,
    borderRadius: sellerTheme.borderRadius.lg,
    padding: sellerTheme.spacing.md,
    marginBottom: sellerTheme.spacing.md,
    elevation: sellerTheme.elevation.card,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  urgentOrder: {
    borderLeftWidth: 4,
    borderLeftColor: sellerTheme.colors.error,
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
    fontSize: sellerTheme.typography.title.fontSize,
    fontWeight: sellerTheme.typography.title.fontWeight,
    color: sellerTheme.colors.onSurface,
  },
  orderTime: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginTop: 2,
  },
  orderStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  customerInfo: {
    marginBottom: sellerTheme.spacing.md,
  },
  customerDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  customerName: {
    fontSize: sellerTheme.typography.body.fontSize,
    fontWeight: '500',
    color: sellerTheme.colors.onSurface,
    marginLeft: sellerTheme.spacing.sm,
  },
  customerPhone: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginLeft: sellerTheme.spacing.sm,
  },
  orderItems: {
    marginBottom: sellerTheme.spacing.md,
  },
  itemsHeader: {
    fontSize: sellerTheme.typography.caption.fontSize,
    fontWeight: '600',
    color: sellerTheme.colors.onSurfaceVariant,
    marginBottom: 4,
  },
  itemText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurface,
    marginBottom: 2,
  },
  moreItems: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.primary,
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
    color: sellerTheme.colors.onSurface,
  },
  totalAmount: {
    fontSize: sellerTheme.typography.title.fontSize,
    fontWeight: '600',
    color: sellerTheme.colors.revenue,
  },
  paymentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.md,
  },
  paymentMethod: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginLeft: sellerTheme.spacing.sm,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: sellerTheme.spacing.xxl,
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
  },
});