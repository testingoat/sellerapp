import React, {useEffect, useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  TouchableOpacity,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';

import {BusinessMetricCard} from '../../components/ui/BusinessMetricCard';
import {ActionButton} from '../../components/ui/ActionButton';
import {StatusBadge} from '../../components/ui/StatusBadge';
import {useAuthStore} from '../../state/authStore';
import {useOrderStore} from '../../state/orderStore';
import {useProductStore} from '../../state/productStore';
import {useNotificationStore} from '../../state/notificationStore';
import {apiService} from '../../services/api';
import {socketService} from '../../services/socketService';
import {sellerTheme, globalStyles} from '../../styles/theme';

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const {seller, businessMetrics, setBusinessMetrics} = useAuthStore();
  const {orders, pendingOrders, setOrders, setPendingOrders, getTodayRevenue, getTodayOrders} = useOrderStore();
  const {products, getLowStockProducts, getActiveProducts} = useProductStore();
  const {unreadCount} = useNotificationStore();
  
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isSocketConnected, setIsSocketConnected] = useState(false);

  // Real-time socket connection status
  useEffect(() => {
    const checkSocketConnection = () => {
      setIsSocketConnected(socketService.isSocketConnected());
    };

    checkSocketConnection();
    const interval = setInterval(checkSocketConnection, 5000); // Check every 5 seconds

    return () => clearInterval(interval);
  }, []);

  // Auto-refresh metrics every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (!refreshing && !loading) {
        fetchDashboardData(true); // Silent refresh
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [refreshing, loading]);

  const fetchDashboardData = async (silentRefresh: boolean = false) => {
    try {
      if (!silentRefresh) {
        setLoading(true);
      }
      
      // Fetch all dashboard data in parallel
      const [metricsResponse, ordersResponse, pendingOrdersResponse] = await Promise.all([
        apiService.getDashboardMetrics(),
        apiService.getOrders(),
        apiService.getPendingOrders(),
      ]);

      setBusinessMetrics(metricsResponse);
      setOrders(ordersResponse);
      setPendingOrders(pendingOrdersResponse);
      setLastUpdated(new Date());

      console.log('📊 Dashboard data updated:', {
        revenue: metricsResponse?.todayRevenue,
        orders: pendingOrdersResponse?.length,
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error('Dashboard data fetch error:', error);
      if (!silentRefresh) {
        Alert.alert(
          'Error',
          'Failed to load dashboard data. Please try again.'
        );
      }
    } finally {
      if (!silentRefresh) {
        setLoading(false);
      }
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [])
  );

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
  };

  const getTrendData = (current: number, previous: number) => {
    if (previous === 0) return {trend: 'neutral' as const, percentage: 0};
    const percentage = ((current - previous) / previous) * 100;
    return {
      trend: percentage > 0 ? 'up' as const : percentage < 0 ? 'down' as const : 'neutral' as const,
      percentage: Math.abs(percentage),
    };
  };

  const handleNavigateToOrders = () => {
    navigation.navigate('Orders');
  };

  const handleNavigateToProducts = () => {
    navigation.navigate('Products');
  };

  const handleNavigateToAnalytics = () => {
    navigation.navigate('Dashboard', {screen: 'Analytics'});
  };

  const handleNavigateToNotifications = () => {
    navigation.navigate('Dashboard', {screen: 'Notifications'});
  };

  const getConnectionStatusColor = () => {
    return isSocketConnected ? sellerTheme.colors.success : sellerTheme.colors.error;
  };

  const formatLastUpdated = () => {
    const now = new Date();
    const diffMs = now.getTime() - lastUpdated.getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    
    if (diffSecs < 60) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    return lastUpdated.toLocaleTimeString();
  };

  const todayOrders = getTodayOrders();
  const todayRevenue = getTodayRevenue();
  const lowStockProducts = getLowStockProducts();
  const activeProducts = getActiveProducts();

  return (
    <SafeAreaView style={globalStyles.container}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        
        {/* Welcome Header */}
        <View style={styles.header}>
          <View style={styles.welcomeContainer}>
            <Text style={styles.welcomeText}>Welcome back,</Text>
            <Text style={styles.businessName}>
              {seller?.sellerProfile?.businessName || seller?.name || 'Seller'}
            </Text>
            <View style={styles.statusContainer}>
              <View style={[styles.connectionStatus, {backgroundColor: getConnectionStatusColor()}]} />
              <Text style={styles.statusText}>
                {isSocketConnected ? 'Live' : 'Offline'} • Updated {formatLastUpdated()}
              </Text>
            </View>
          </View>
          <TouchableOpacity 
            style={styles.notificationButton}
            onPress={handleNavigateToNotifications}
          >
            <Icon name="notifications" size={24} color={sellerTheme.colors.onSurface} />
            {(pendingOrders.length > 0 || unreadCount > 0) && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationCount}>
                  {pendingOrders.length + unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Quick Stats */}
        <View style={styles.quickStatsContainer}>
          <View style={styles.quickStatsRow}>
            <BusinessMetricCard
              title="Today's Revenue"
              value={formatCurrency(businessMetrics?.todayRevenue || todayRevenue)}
              trend={getTrendData(businessMetrics?.todayRevenue || 0, businessMetrics?.weeklyRevenue || 0).trend}
              trendPercentage={getTrendData(businessMetrics?.todayRevenue || 0, businessMetrics?.weeklyRevenue || 0).percentage}
              icon="attach-money"
              color="revenue"
            />
            <BusinessMetricCard
              title="Today's Orders"
              value={businessMetrics?.todayOrders || todayOrders.length}
              trend={getTrendData(businessMetrics?.todayOrders || 0, businessMetrics?.weeklyOrders || 0).trend}
              trendPercentage={getTrendData(businessMetrics?.todayOrders || 0, businessMetrics?.weeklyOrders || 0).percentage}
              icon="receipt"
              color="pending"
            />
          </View>
          
          <View style={styles.quickStatsRow}>
            <BusinessMetricCard
              title="Active Products"
              value={businessMetrics?.activeProducts || activeProducts.length}
              subtitle={`${businessMetrics?.totalProducts || products.length} total`}
              icon="inventory"
              color="completed"
            />
            <BusinessMetricCard
              title="Average Rating"
              value={businessMetrics?.averageRating?.toFixed(1) || '0.0'}
              subtitle={`${businessMetrics?.totalReviews || 0} reviews`}
              icon="star"
              color="primary"
            />
          </View>
        </View>

        {/* Pending Orders Alert */}
        {pendingOrders.length > 0 && (
          <View style={styles.alertContainer}>
            <View style={styles.alertHeader}>
              <Icon name="priority-high" size={24} color={sellerTheme.colors.warning} />
              <Text style={styles.alertTitle}>Pending Orders</Text>
              <StatusBadge status="pending" type="order" size="small" />
            </View>
            <Text style={styles.alertText}>
              You have {pendingOrders.length} pending orders waiting for acceptance.
            </Text>
            <ActionButton
              title="View Orders"
              onPress={handleNavigateToOrders}
              variant="warning"
              size="small"
              icon="arrow-forward"
            />
          </View>
        )}

        {/* Low Stock Alert */}
        {lowStockProducts.length > 0 && (
          <View style={styles.alertContainer}>
            <View style={styles.alertHeader}>
              <Icon name="warning" size={24} color={sellerTheme.colors.error} />
              <Text style={styles.alertTitle}>Low Stock Alert</Text>
              <StatusBadge status="low_stock" type="product" size="small" />
            </View>
            <Text style={styles.alertText}>
              {lowStockProducts.length} products are running low on stock.
            </Text>
            <ActionButton
              title="Manage Inventory"
              onPress={handleNavigateToProducts}
              variant="error"
              size="small"
              icon="arrow-forward"
            />
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.quickActionsContainer}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            <TouchableOpacity 
              style={styles.quickActionItem}
              onPress={() => navigation.navigate('Products', {screen: 'AddProduct'})}
            >
              <Icon name="add-circle" size={32} color={sellerTheme.colors.primary} />
              <Text style={styles.quickActionText}>Add Product</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.quickActionItem}
              onPress={handleNavigateToAnalytics}
            >
              <Icon name="analytics" size={32} color={sellerTheme.colors.analytics} />
              <Text style={styles.quickActionText}>View Analytics</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.quickActionItem}
              onPress={() => navigation.navigate('Inventory')}
            >
              <Icon name="inventory-2" size={32} color={sellerTheme.colors.success} />
              <Text style={styles.quickActionText}>Update Stock</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.quickActionItem}
              onPress={() => navigation.navigate('Profile')}
            >
              <Icon name="settings" size={32} color={sellerTheme.colors.neutral} />
              <Text style={styles.quickActionText}>Settings</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.recentActivityContainer}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          {todayOrders.slice(0, 3).map((order) => (
            <View key={order._id} style={styles.activityItem}>
              <View style={styles.activityIcon}>
                <Icon name="receipt-long" size={20} color={sellerTheme.colors.primary} />
              </View>
              <View style={styles.activityContent}>
                <Text style={styles.activityTitle}>
                  Order #{order.orderNumber}
                </Text>
                <Text style={styles.activitySubtitle}>
                  {formatCurrency(order.pricing.total)} • {order.customerName}
                </Text>
              </View>
              <StatusBadge status={order.status} type="order" size="small" />
            </View>
          ))}
          
          {todayOrders.length === 0 && (
            <View style={styles.emptyState}>
              <Icon name="inbox" size={48} color={sellerTheme.colors.onSurfaceVariant} />
              <Text style={styles.emptyStateText}>No orders today yet</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: sellerTheme.colors.background,
  },
  scrollContent: {
    padding: sellerTheme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.lg,
    paddingHorizontal: sellerTheme.spacing.sm,
  },
  welcomeContainer: {
    flex: 1,
  },
  welcomeText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
  },
  businessName: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: sellerTheme.typography.headline.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginTop: 2,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: sellerTheme.spacing.xs,
  },
  connectionStatus: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: sellerTheme.spacing.xs,
  },
  statusText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
  },
  notificationButton: {
    position: 'relative',
    padding: sellerTheme.spacing.sm,
  },
  notificationBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: sellerTheme.colors.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationCount: {
    color: sellerTheme.colors.onPrimary,
    fontSize: 10,
    fontWeight: '600',
  },
  quickStatsContainer: {
    marginBottom: sellerTheme.spacing.lg,
  },
  quickStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  alertContainer: {
    backgroundColor: sellerTheme.colors.surface,
    borderRadius: sellerTheme.borderRadius.lg,
    padding: sellerTheme.spacing.md,
    marginBottom: sellerTheme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: sellerTheme.colors.warning,
    elevation: sellerTheme.elevation.card,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.sm,
  },
  alertTitle: {
    fontSize: sellerTheme.typography.title.fontSize,
    fontWeight: sellerTheme.typography.title.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginLeft: sellerTheme.spacing.sm,
    flex: 1,
  },
  alertText: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginBottom: sellerTheme.spacing.md,
  },
  quickActionsContainer: {
    marginBottom: sellerTheme.spacing.lg,
  },
  sectionTitle: {
    fontSize: sellerTheme.typography.title.fontSize,
    fontWeight: sellerTheme.typography.title.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginBottom: sellerTheme.spacing.md,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionItem: {
    width: '48%',
    backgroundColor: sellerTheme.colors.surface,
    borderRadius: sellerTheme.borderRadius.lg,
    padding: sellerTheme.spacing.md,
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.sm,
    elevation: sellerTheme.elevation.card,
  },
  quickActionText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginTop: sellerTheme.spacing.sm,
    textAlign: 'center',
  },
  recentActivityContainer: {
    marginBottom: sellerTheme.spacing.lg,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: sellerTheme.colors.surface,
    borderRadius: sellerTheme.borderRadius.md,
    padding: sellerTheme.spacing.md,
    marginBottom: sellerTheme.spacing.sm,
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${sellerTheme.colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: sellerTheme.spacing.md,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: sellerTheme.typography.body.fontSize,
    fontWeight: '500',
    color: sellerTheme.colors.onSurface,
  },
  activitySubtitle: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginTop: 2,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: sellerTheme.spacing.xl,
  },
  emptyStateText: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginTop: sellerTheme.spacing.sm,
  },
});