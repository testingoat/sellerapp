import React from 'react';
import {View, Text, StyleSheet, Dimensions} from 'react-native';
import {LineChart} from 'react-native-chart-kit';
import {sellerTheme} from '../../styles/theme';

const {width: screenWidth} = Dimensions.get('window');

interface RevenueData {
  labels: string[];
  datasets: {
    data: number[];
    color?: (opacity: number) => string;
    strokeWidth?: number;
  }[];
}

interface RevenueChartProps {
  data: RevenueData;
  title: string;
  timeframe: 'day' | 'week' | 'month' | 'year';
  currency?: string;
}

export const RevenueChart: React.FC<RevenueChartProps> = ({
  data,
  title,
  timeframe,
  currency = '₹',
}) => {
  const chartConfig = {
    backgroundColor: sellerTheme.colors.surface,
    backgroundGradientFrom: sellerTheme.colors.surface,
    backgroundGradientTo: sellerTheme.colors.surface,
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(21, 101, 192, ${opacity})`, // Primary color
    labelColor: (opacity = 1) => `rgba(117, 117, 117, ${opacity})`, // onSurfaceVariant
    style: {
      borderRadius: sellerTheme.borderRadius.lg,
    },
    propsForDots: {
      r: '6',
      strokeWidth: '2',
      stroke: sellerTheme.colors.primary,
    },
    propsForBackgroundLines: {
      strokeDasharray: '', // solid lines
      stroke: sellerTheme.colors.outline,
      strokeWidth: 1,
    },
    strokeWidth: 3,
    useShadowColorFromDataset: false,
  };

  const formatYLabel = (value: string) => {
    const num = parseFloat(value);
    if (num >= 100000) {
      return `${currency}${(num / 100000).toFixed(1)}L`;
    } else if (num >= 1000) {
      return `${currency}${(num / 1000).toFixed(1)}K`;
    }
    return `${currency}${num}`;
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

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.timeframe}>{getTimeframeSuffix()}</Text>
      </View>
      
      <LineChart
        data={data}
        width={screenWidth - 32} // Account for padding
        height={220}
        chartConfig={chartConfig}
        bezier
        style={styles.chart}
        formatYLabel={formatYLabel}
        withInnerLines={true}
        withOuterLines={true}
        withVerticalLabels={true}
        withHorizontalLabels={true}
        withDots={true}
        withShadow={false}
        fromZero={true}
      />
      
      {data.datasets[0].data.length > 0 && (
        <View style={styles.stats}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Highest</Text>
            <Text style={styles.statValue}>
              {currency}{Math.max(...data.datasets[0].data).toLocaleString()}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Average</Text>
            <Text style={styles.statValue}>
              {currency}{(
                data.datasets[0].data.reduce((a, b) => a + b, 0) / data.datasets[0].data.length
              ).toFixed(0)}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Total</Text>
            <Text style={styles.statValue}>
              {currency}{data.datasets[0].data.reduce((a, b) => a + b, 0).toLocaleString()}
            </Text>
          </View>
        </View>
      )}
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
    color: sellerTheme.colors.revenue,
  },
});