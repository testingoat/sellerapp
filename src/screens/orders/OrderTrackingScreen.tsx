import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {ActionButton} from '../../components/ui/ActionButton';
import {BusinessMetricCard} from '../../components/ui/BusinessMetricCard';
import {StatusBadge} from '../../components/ui/StatusBadge';
import {useOrderStore, Order} from '../../state/orderStore';
import {apiService} from '../../services/api';
import {sellerTheme, globalStyles} from '../../styles/theme';

export const OrderTrackingScreen: React.FC = () => {
  const {orders, updateOrderStatus, setLoading, loading} = useOrderStore();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [newStatus, setNewStatus] = useState<Order['status']>('confirmed');
  const [notes, setNotes] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const activeOrders = orders.filter(order => 
    ['confirmed', 'preparing', 'ready_for_pickup', 'picked_up', 'in_transit'].includes(order.status)
  );

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setRefreshing(true);
    try {
      const ordersData = await apiService.getOrders();
      // Orders are managed by the store
    } catch (error) {
      console.error('Failed to load orders:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!selectedOrder) return;

    setLoading(true);
    try {
      await apiService.updateOrderStatus(selectedOrder._id, newStatus, notes);
      updateOrderStatus(selectedOrder._id, newStatus, notes);
      
      Alert.alert('Success', `Order status updated to ${newStatus}`);
      setStatusModalVisible(false);
      setSelectedOrder(null);
      setNotes('');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to update order status');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'confirmed': return sellerTheme.colors.primary;
      case 'preparing': return sellerTheme.colors.warning;
      case 'ready_for_pickup': return sellerTheme.colors.success;
      case 'picked_up': return sellerTheme.colors.analytics;
      case 'in_transit': return sellerTheme.colors.secondary;
      case 'delivered': return sellerTheme.colors.success;
      default: return sellerTheme.colors.neutral;
    }
  };

  const getNextStatus = (currentStatus: Order['status']) => {
    const statusFlow: {[key: string]: string} = {
      'confirmed': 'preparing',
      'preparing': 'ready_for_pickup',
      'ready_for_pickup': 'picked_up',
      'picked_up': 'in_transit',
      'in_transit': 'delivered',
      'delivered': '',
      'cancelled': '',
      'pending': 'confirmed'
    };
    return statusFlow[currentStatus];
  };

  const renderOrderCard = (order: Order) => {
    const nextStatus = getNextStatus(order.status);
    
    return (
      <View key={order._id} style={[globalStyles.card, styles.orderCard]}>
        <View style={styles.orderHeader}>
          <View>
            <Text style={styles.orderNumber}>#{order.orderNumber}</Text>
            <Text style={styles.customerName}>{order.customerName}</Text>
          </View>
          <StatusBadge 
            status={order.status}
          />
        </View>

        <View style={styles.orderDetails}>
          <View style={styles.detailRow}>
            <Icon name="schedule" size={16} color={sellerTheme.colors.onSurfaceVariant} />
            <Text style={styles.detailText}>
              Created: {new Date(order.createdAt).toLocaleString()}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Icon name="location-on" size={16} color={sellerTheme.colors.onSurfaceVariant} />
            <Text style={styles.detailText} numberOfLines={1}>
              {order.addresses.delivery.address}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Icon name="attach-money" size={16} color={sellerTheme.colors.onSurfaceVariant} />
            <Text style={styles.detailText}>
              ₹{order.pricing.total.toFixed(2)}
            </Text>
          </View>
        </View>

        <View style={styles.orderActions}>
          {nextStatus && (
            <ActionButton
              title={`Mark as ${nextStatus.replace('_', ' ')}`}
              onPress={() => {
                setSelectedOrder(order);
                setNewStatus(nextStatus as Order['status']);
                setStatusModalVisible(true);
              }}
              variant="primary"
              size="small"
              icon="update"
            />
          )}
          <ActionButton
            title="Custom Status"
            onPress={() => {
              setSelectedOrder(order);
              setStatusModalVisible(true);
            }}
            variant="secondary"
            size="small"
            icon="edit"
          />
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <ScrollView 
        style={styles.container}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={loadOrders}
            tintColor={sellerTheme.colors.primary}
          />
        }
      >
        {/* Summary Cards */}
        <View style={styles.summaryContainer}>
          <BusinessMetricCard
            title="Active Orders"
            value={activeOrders.length.toString()}
            icon="receipt-long"
            color="primary"
          />
          <BusinessMetricCard
            title="Ready for Pickup"
            value={orders.filter(o => o.status === 'ready_for_pickup').length.toString()}
            icon="local-shipping"
            color="primary"
          />
        </View>

        {/* Active Orders */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Active Orders</Text>
          {activeOrders.length === 0 ? (
            <View style={styles.emptyState}>
              <Icon name="receipt-long" size={48} color={sellerTheme.colors.onSurfaceVariant} />
              <Text style={styles.emptyStateText}>No active orders to track</Text>
            </View>
          ) : (
            activeOrders.map(renderOrderCard)
          )}
        </View>
      </ScrollView>

      {/* Status Update Modal */}
      <Modal
        visible={statusModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setStatusModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Update Order Status</Text>
            <Text style={styles.modalSubtitle}>
              Order #{selectedOrder?.orderNumber}
            </Text>

            <View style={styles.statusSection}>
              <Text style={styles.inputLabel}>New Status</Text>
              <View style={styles.statusOptions}>
                {['confirmed', 'preparing', 'ready_for_pickup', 'picked_up', 'in_transit', 'delivered'].map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusOption,
                      newStatus === status && styles.statusOptionSelected
                    ]}
                    onPress={() => setNewStatus(status as Order['status'])}
                  >
                    <Text style={[
                      styles.statusOptionText,
                      newStatus === status && styles.statusOptionTextSelected
                    ]}>
                      {status.replace('_', ' ').toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.notesSection}>
              <Text style={styles.inputLabel}>Notes (Optional)</Text>
              <TextInput
                style={styles.notesInput}
                multiline
                placeholder="Add notes about the status update..."
                value={notes}
                onChangeText={setNotes}
              />
            </View>

            <View style={styles.modalActions}>
              <ActionButton
                title="Cancel"
                onPress={() => {
                  setStatusModalVisible(false);
                  setNotes('');
                }}
                variant="secondary"
                size="medium"
              />
              <ActionButton
                title="Update"
                onPress={handleStatusUpdate}
                variant="primary"
                size="medium"
                loading={loading}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: sellerTheme.spacing.md,
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: sellerTheme.spacing.lg,
  },
  section: {
    marginBottom: sellerTheme.spacing.lg,
  },
  sectionTitle: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: sellerTheme.typography.headline.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginBottom: sellerTheme.spacing.md,
  },
  orderCard: {
    marginBottom: sellerTheme.spacing.md,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.sm,
  },
  orderNumber: {
    fontSize: sellerTheme.typography.title.fontSize,
    fontWeight: sellerTheme.typography.title.fontWeight,
    color: sellerTheme.colors.onSurface,
  },
  customerName: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
  },
  orderDetails: {
    marginBottom: sellerTheme.spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.xs,
  },
  detailText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginLeft: sellerTheme.spacing.xs,
    flex: 1,
  },
  orderActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: sellerTheme.spacing.xxl,
  },
  emptyStateText: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginTop: sellerTheme.spacing.md,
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
    padding: sellerTheme.spacing.lg,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: sellerTheme.typography.headline.fontWeight,
    color: sellerTheme.colors.onSurface,
    textAlign: 'center',
    marginBottom: sellerTheme.spacing.sm,
  },
  modalSubtitle: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    textAlign: 'center',
    marginBottom: sellerTheme.spacing.lg,
  },
  statusSection: {
    marginBottom: sellerTheme.spacing.lg,
  },
  inputLabel: {
    fontSize: sellerTheme.typography.caption.fontSize,
    fontWeight: '600',
    color: sellerTheme.colors.onSurface,
    marginBottom: sellerTheme.spacing.xs,
  },
  statusOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: sellerTheme.spacing.xs,
  },
  statusOption: {
    paddingVertical: sellerTheme.spacing.xs,
    paddingHorizontal: sellerTheme.spacing.sm,
    borderRadius: sellerTheme.borderRadius.sm,
    borderWidth: 1,
    borderColor: sellerTheme.colors.outline,
  },
  statusOptionSelected: {
    borderColor: sellerTheme.colors.primary,
    backgroundColor: sellerTheme.colors.primary,
  },
  statusOptionText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurface,
  },
  statusOptionTextSelected: {
    color: sellerTheme.colors.onPrimary,
  },
  notesSection: {
    marginBottom: sellerTheme.spacing.lg,
  },
  notesInput: {
    borderWidth: 1,
    borderColor: sellerTheme.colors.outline,
    borderRadius: sellerTheme.borderRadius.md,
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurface,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});