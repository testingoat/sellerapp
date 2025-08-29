import React from 'react';
import {View, Text, StyleSheet, Dimensions} from 'react-native';
import {BarChart} from 'react-native-chart-kit';
import {sellerTheme} from '../../styles/theme';

const {width: screenWidth} = Dimensions.get('window');

interface OrderTrendsData {
  labels: string[];
  datasets: {
    data: number[];
  }[];
}

interface OrderTrendsChartProps {
  data: OrderTrendsData;
  title: string;
  timeframe: 'day' | 'week' | 'month' | 'year';
}

export const OrderTrendsChart: React.FC<OrderTrendsChartProps> = ({
  data,
  title,
  timeframe,
}) => {
  const chartConfig = {
    backgroundColor: sellerTheme.colors.surface,
    backgroundGradientFrom: sellerTheme.colors.surface,
    backgroundGradientTo: sellerTheme.colors.surface,
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(255, 167, 38, ${opacity})`, // Pending/warning color
    labelColor: (opacity = 1) => `rgba(117, 117, 117, ${opacity})`,
    style: {
      borderRadius: sellerTheme.borderRadius.lg,
    },
    propsForBackgroundLines: {
      strokeDasharray: '',
      stroke: sellerTheme.colors.outline,
      strokeWidth: 1,
    },
    strokeWidth: 2,
    barPercentage: 0.7,
    useShadowColorFromDataset: false,
  };

  const getTimeframeSuffix = () => {
    switch (timeframe) {
      case 'day': return 'Today by Hour';
      case 'week': return 'This Week by Day';
      case 'month': return 'This Month by Week';
      case 'year': return 'This Year by Month';
      default: return '';
    }
  };

  const formatYLabel = (value: string) => {
    return value;
  };

  const getTotalOrders = () => {
    return data.datasets[0].data.reduce((sum, count) => sum + count, 0);
  };

  const getAverageOrders = () => {
    const total = getTotalOrders();
    return data.datasets[0].data.length > 0 ? (total / data.datasets[0].data.length).toFixed(1) : '0';
  };

  const getPeakHour = () => {
    const maxOrders = Math.max(...data.datasets[0].data);
    const maxIndex = data.datasets[0].data.indexOf(maxOrders);
    return data.labels[maxIndex] || 'N/A';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.timeframe}>{getTimeframeSuffix()}</Text>
      </View>
      
      <BarChart
        data={data}
        width={screenWidth - 32}
        height={220}
        chartConfig={chartConfig}
        style={styles.chart}
        yAxisLabel=""
        yAxisSuffix=""
        withInnerLines={true}
        withVerticalLabels={true}
        withHorizontalLabels={true}
        fromZero={true}
        showBarTops={true}
        showValuesOnTopOfBars={true}
      />
      
      <View style={styles.stats}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Total Orders</Text>
          <Text style={styles.statValue}>{getTotalOrders()}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Average</Text>
          <Text style={styles.statValue}>{getAverageOrders()}/period</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Peak Time</Text>
          <Text style={styles.statValue}>{getPeakHour()}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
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
  header: {
    marginBottom: sellerTheme.spacing.md,
  },
  title: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: sellerTheme.typography.headline.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginBottom: 4,
  },
  timeframe: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
  },
  chart: {
    marginVertical: sellerTheme.spacing.sm,
    borderRadius: sellerTheme.borderRadius.md,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: sellerTheme.spacing.md,
    paddingTop: sellerTheme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: sellerTheme.colors.outline,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginBottom: 4,
  },
  statValue: {
    fontSize: sellerTheme.typography.body.fontSize,
    fontWeight: '600',
    color: sellerTheme.colors.pending,
  },
});