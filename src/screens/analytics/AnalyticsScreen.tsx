import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useFocusEffect} from '@react-navigation/native';

import {RevenueChart} from '../../components/charts/RevenueChart';
import {OrderTrendsChart} from '../../components/charts/OrderTrendsChart';
import {ProductPerformanceChart} from '../../components/charts/ProductPerformanceChart';
import {BusinessMetricCard} from '../../components/ui/BusinessMetricCard';
import {useAuthStore} from '../../state/authStore';
import {useOrderStore} from '../../state/orderStore';
import {useProductStore} from '../../state/productStore';
import {apiService} from '../../services/api';
import {sellerTheme, globalStyles} from '../../styles/theme';

type Timeframe = 'day' | 'week' | 'month' | 'year';

export const AnalyticsScreen: React.FC = () => {
  const {seller, businessMetrics} = useAuthStore();
  const {getTodayRevenue, getTodayOrders} = useOrderStore();
  const {products} = useProductStore();
  
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTimeframe, setSelectedTimeframe] = useState<Timeframe>('week');
  const [revenueData, setRevenueData] = useState<any>(null);
  const [orderTrendsData, setOrderTrendsData] = useState<any>(null);
  const [productPerformanceData, setProductPerformanceData] = useState<any>([]);

  const timeframes: {key: Timeframe; label: string}[] = [
    {key: 'day', label: 'Today'},
    {key: 'week', label: 'Week'},
    {key: 'month', label: 'Month'},
    {key: 'year', label: 'Year'},
  ];

  const fetchAnalyticsData = async (timeframe: Timeframe) => {
    try {
      setLoading(true);
      
      // Generate mock data for charts
      const mockRevenueData = generateMockRevenueData(timeframe);
      const mockOrderData = generateMockOrderData(timeframe);
      const mockProductData = generateMockProductData();
      
      setRevenueData(mockRevenueData);
      setOrderTrendsData(mockOrderData);
      setProductPerformanceData(mockProductData);
      
    } catch (error: any) {
      console.error('Failed to fetch analytics data:', error);
      Alert.alert('Error', 'Failed to load analytics data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const generateMockRevenueData = (timeframe: Timeframe) => {
    const baseRevenue = 15000;
    let labels = [];
    let data = [];
    
    switch (timeframe) {
      case 'day':
        labels = ['6AM', '9AM', '12PM', '3PM', '6PM', '9PM'];
        data = [1200, 2500, 4200, 3800, 2100, 1200];
        break;
      case 'week':
        labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        data = [12000, 15000, 18000, 16000, 22000, 28000, 25000];
        break;
      case 'month':
        labels = ['W1', 'W2', 'W3', 'W4'];
        data = [45000, 52000, 48000, 61000];
        break;
      case 'year':
        labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
        data = [180000, 195000, 220000, 210000, 235000, 250000];
        break;
    }
    
    return {
      labels,
      datasets: [{
        data,
        color: (opacity = 1) => `rgba(21, 101, 192, ${opacity})`,
        strokeWidth: 3,
      }],
    };
  };

  const generateMockOrderData = (timeframe: Timeframe) => {
    let labels = [];
    let data = [];
    
    switch (timeframe) {
      case 'day':
        labels = ['6AM', '9AM', '12PM', '3PM', '6PM', '9PM'];
        data = [5, 12, 18, 15, 22, 8];
        break;
      case 'week':
        labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        data = [45, 52, 48, 61, 58, 75, 68];
        break;
      case 'month':
        labels = ['W1', 'W2', 'W3', 'W4'];
        data = [180, 195, 220, 245];
        break;
      case 'year':
        labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
        data = [720, 850, 920, 1100, 1250, 1180];
        break;
    }
    
    return {
      labels,
      datasets: [{
        data,
      }],
    };
  };

  const generateMockProductData = () => {
    return [
      {name: 'Vegetables', sales: 45000, color: '', legendFontColor: '', legendFontSize: 12},
      {name: 'Fruits', sales: 32000, color: '', legendFontColor: '', legendFontSize: 12},
      {name: 'Dairy', sales: 28000, color: '', legendFontColor: '', legendFontSize: 12},
      {name: 'Grains', sales: 18000, color: '', legendFontColor: '', legendFontSize: 12},
      {name: 'Others', sales: 12000, color: '', legendFontColor: '', legendFontSize: 12},
    ];
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchAnalyticsData(selectedTimeframe);
    setRefreshing(false);
  }, [selectedTimeframe]);

  useFocusEffect(
    useCallback(() => {
      fetchAnalyticsData(selectedTimeframe);
    }, [selectedTimeframe])
  );

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
  };

  const todayRevenue = getTodayRevenue();
  const todayOrders = getTodayOrders();

  return (
    <SafeAreaView style={globalStyles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.title}>Business Analytics</Text>
          <Text style={styles.subtitle}>
            {seller?.sellerProfile?.businessName || 'Your Business'}
          </Text>
        </View>
        <TouchableOpacity style={styles.exportButton}>
          <Icon name="file-download" size={24} color={sellerTheme.colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Timeframe Selector */}
      <View style={styles.timeframeContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {timeframes.map((timeframe) => (
            <TouchableOpacity
              key={timeframe.key}
              style={[
                styles.timeframeButton,
                selectedTimeframe === timeframe.key && styles.timeframeButtonActive,
              ]}
              onPress={() => setSelectedTimeframe(timeframe.key)}
            >
              <Text
                style={[
                  styles.timeframeButtonText,
                  selectedTimeframe === timeframe.key && styles.timeframeButtonTextActive,
                ]}
              >
                {timeframe.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Key Metrics Overview */}
        <View style={styles.metricsContainer}>
          <Text style={styles.sectionTitle}>Key Performance Indicators</Text>
          <View style={styles.metricsGrid}>
            <BusinessMetricCard
              title="Revenue"
              value={formatCurrency(businessMetrics?.todayRevenue || todayRevenue)}
              trend="up"
              trendPercentage={12.5}
              icon="attach-money"
              color="revenue"

            />
            <BusinessMetricCard
              title="Orders"
              value={businessMetrics?.todayOrders || todayOrders.length}
              trend="up"
              trendPercentage={8.3}
              icon="receipt"
              color="pending"

            />
            <BusinessMetricCard
              title="Avg Order Value"
              value={formatCurrency(businessMetrics?.averageOrderValue || 850)}
              trend="neutral"
              icon="trending-up"
              color="completed"

            />
            <BusinessMetricCard
              title="Rating"
              value={`${businessMetrics?.averageRating?.toFixed(1) || '4.5'} ⭐`}
              subtitle={`${businessMetrics?.totalReviews || 156} reviews`}
              icon="star"
              color="primary"

            />
          </View>
        </View>

        {/* Revenue Chart */}
        {revenueData && (
          <RevenueChart
            data={revenueData}
            title="Revenue Trends"
            timeframe={selectedTimeframe}
          />
        )}

        {/* Order Trends Chart */}
        {orderTrendsData && (
          <OrderTrendsChart
            data={orderTrendsData}
            title="Order Volume"
            timeframe={selectedTimeframe}
          />
        )}

        {/* Product Performance Chart */}
        <ProductPerformanceChart
          data={productPerformanceData}
          title="Product Performance"
        />

        {/* Additional Insights */}
        <View style={styles.insightsContainer}>
          <Text style={styles.sectionTitle}>Business Insights</Text>
          
          <View style={styles.insightCard}>
            <View style={styles.insightHeader}>
              <Icon name="trending-up" size={24} color={sellerTheme.colors.success} />
              <Text style={styles.insightTitle}>Growth Opportunity</Text>
            </View>
            <Text style={styles.insightText}>
              Your weekend sales are 35% higher than weekdays. Consider running special promotions on weekends to maximize revenue.
            </Text>
          </View>

          <View style={styles.insightCard}>
            <View style={styles.insightHeader}>
              <Icon name="schedule" size={24} color={sellerTheme.colors.warning} />
              <Text style={styles.insightTitle}>Peak Hours</Text>
            </View>
            <Text style={styles.insightText}>
              Most orders come between 6-9 PM. Ensure adequate stock and staff during these hours.
            </Text>
          </View>

          <View style={styles.insightCard}>
            <View style={styles.insightHeader}>
              <Icon name="star" size={24} color={sellerTheme.colors.primary} />
              <Text style={styles.insightTitle}>Customer Satisfaction</Text>
            </View>
            <Text style={styles.insightText}>
              Your average rating improved by 0.3 points this month. Keep up the excellent service!
            </Text>
          </View>
        </View>
      </ScrollView>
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
    flex: 1,
  },
  title: {
    fontSize: sellerTheme.typography.display.fontSize,
    fontWeight: sellerTheme.typography.display.fontWeight,
    color: sellerTheme.colors.onSurface,
  },
  subtitle: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginTop: 4,
  },
  exportButton: {
    padding: sellerTheme.spacing.sm,
  },
  timeframeContainer: {
    backgroundColor: sellerTheme.colors.surface,
    paddingHorizontal: sellerTheme.spacing.lg,
    paddingBottom: sellerTheme.spacing.sm,
  },
  timeframeButton: {
    paddingHorizontal: sellerTheme.spacing.lg,
    paddingVertical: sellerTheme.spacing.sm,
    marginRight: sellerTheme.spacing.sm,
    borderRadius: sellerTheme.borderRadius.full,
    backgroundColor: sellerTheme.colors.surfaceVariant,
  },
  timeframeButtonActive: {
    backgroundColor: sellerTheme.colors.primary,
  },
  timeframeButtonText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    fontWeight: '500',
    color: sellerTheme.colors.onSurfaceVariant,
  },
  timeframeButtonTextActive: {
    color: sellerTheme.colors.onPrimary,
    fontWeight: '600',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    padding: sellerTheme.spacing.lg,
  },
  metricsContainer: {
    marginBottom: sellerTheme.spacing.xl,
  },
  sectionTitle: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: sellerTheme.typography.headline.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginBottom: sellerTheme.spacing.lg,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: sellerTheme.spacing.sm,
  },
  metricCard: {
    flex: 1,
    minWidth: '45%',
  },
  insightsContainer: {
    marginTop: sellerTheme.spacing.xl,
  },
  insightCard: {
    backgroundColor: sellerTheme.colors.surface,
    borderRadius: sellerTheme.borderRadius.lg,
    padding: sellerTheme.spacing.lg,
    marginBottom: sellerTheme.spacing.md,
    elevation: sellerTheme.elevation.card,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.sm,
  },
  insightTitle: {
    fontSize: sellerTheme.typography.body.fontSize,
    fontWeight: '600',
    color: sellerTheme.colors.onSurface,
    marginLeft: sellerTheme.spacing.sm,
  },
  insightText: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    lineHeight: 20,
  },
});