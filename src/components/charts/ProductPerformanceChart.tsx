import React from 'react';
import {View, Text, StyleSheet, Dimensions} from 'react-native';
import {PieChart} from 'react-native-chart-kit';
import {sellerTheme} from '../../styles/theme';

const {width: screenWidth} = Dimensions.get('window');

interface ProductPerformanceData {
  name: string;
  sales: number;
  color: string;
  legendFontColor: string;
  legendFontSize: number;
}

interface ProductPerformanceChartProps {
  data: ProductPerformanceData[];
  title: string;
  currency?: string;
}

export const ProductPerformanceChart: React.FC<ProductPerformanceChartProps> = ({
  data,
  title,
  currency = '₹',
}) => {
  const chartConfig = {
    backgroundColor: sellerTheme.colors.surface,
    backgroundGradientFrom: sellerTheme.colors.surface,
    backgroundGradientTo: sellerTheme.colors.surface,
    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(117, 117, 117, ${opacity})`,
    style: {
      borderRadius: sellerTheme.borderRadius.lg,
    },
  };

  // Generate colors for the pie chart
  const generateColors = (count: number) => {
    const baseColors = [
      sellerTheme.colors.primary,
      sellerTheme.colors.success,
      sellerTheme.colors.warning,
      sellerTheme.colors.error,
      sellerTheme.colors.analytics,
    ];
    
    const colors = [];
    for (let i = 0; i < count; i++) {
      colors.push(baseColors[i % baseColors.length]);
    }
    return colors;
  };

  const colors = generateColors(data.length);
  
  const chartData = data.map((item, index) => ({
    ...item,
    color: colors[index],
    legendFontColor: sellerTheme.colors.onSurfaceVariant,
    legendFontSize: 12,
  }));

  const getTotalSales = () => {
    return data.reduce((sum, item) => sum + item.sales, 0);
  };

  const getTopProduct = () => {
    return data.length > 0 ? data.reduce((prev, current) => 
      (prev.sales > current.sales) ? prev : current
    ) : null;
  };

  const formatCurrency = (amount: number) => {
    return `${currency}${amount.toLocaleString()}`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>Revenue by Product Category</Text>
      </View>
      
      {data.length > 0 ? (
        <>
          <PieChart
            data={chartData}
            width={screenWidth - 32}
            height={220}
            chartConfig={chartConfig}
            accessor="sales"
            backgroundColor="transparent"
            paddingLeft="15"
            center={[10, 0]}
            style={styles.chart}
          />
          
          <View style={styles.stats}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Total Revenue</Text>
              <Text style={styles.statValue}>{formatCurrency(getTotalSales())}</Text>
            </View>
            {getTopProduct() && (
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Top Product</Text>
                <Text style={styles.statValue}>{getTopProduct()?.name}</Text>
                <Text style={styles.statSubValue}>
                  {formatCurrency(getTopProduct()?.sales || 0)}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.legend}>
            <Text style={styles.legendTitle}>Product Breakdown</Text>
            {chartData.map((item, index) => {
              const percentage = ((item.sales / getTotalSales()) * 100).toFixed(1);
              return (
                <View key={index} style={styles.legendItem}>
                  <View style={[styles.legendColor, {backgroundColor: item.color}]} />
                  <View style={styles.legendText}>
                    <Text style={styles.legendItemName}>{item.name}</Text>
                    <Text style={styles.legendItemValue}>
                      {formatCurrency(item.sales)} ({percentage}%)
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>No product data available</Text>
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
  subtitle: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
  },
  chart: {
    marginVertical: sellerTheme.spacing.sm,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: sellerTheme.colors.outline,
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
    color: sellerTheme.colors.onSurface,
  },
  statSubValue: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.success,
    marginTop: 2,
  },
  legend: {
    marginTop: sellerTheme.spacing.md,
  },
  legendTitle: {
    fontSize: sellerTheme.typography.body.fontSize,
    fontWeight: '600',
    color: sellerTheme.colors.onSurface,
    marginBottom: sellerTheme.spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.sm,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: sellerTheme.spacing.sm,
  },
  legendText: {
    flex: 1,
  },
  legendItemName: {
    fontSize: sellerTheme.typography.caption.fontSize,
    fontWeight: '500',
    color: sellerTheme.colors.onSurface,
  },
  legendItemValue: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: sellerTheme.spacing.xl,
  },
  emptyStateText: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
  },
});