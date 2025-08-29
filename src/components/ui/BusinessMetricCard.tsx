import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {sellerTheme} from '../../styles/theme';

interface BusinessMetricCardProps {
  title: string;
  value: string | number;
  trend?: 'up' | 'down' | 'neutral';
  trendPercentage?: number;
  icon: string;
  color?: 'revenue' | 'expense' | 'pending' | 'completed' | 'primary';
  subtitle?: string;
}

export const BusinessMetricCard: React.FC<BusinessMetricCardProps> = ({
  title,
  value,
  trend,
  trendPercentage,
  icon,
  color = 'primary',
  subtitle,
}) => {
  const getColorValue = () => {
    switch (color) {
      case 'revenue':
        return sellerTheme.colors.revenue;
      case 'expense':
        return sellerTheme.colors.expense;
      case 'pending':
        return sellerTheme.colors.pending;
      case 'completed':
        return sellerTheme.colors.completed;
      default:
        return sellerTheme.colors.primary;
    }
  };

  const getTrendIcon = () => {
    switch (trend) {
      case 'up':
        return 'trending-up';
      case 'down':
        return 'trending-down';
      default:
        return 'trending-flat';
    }
  };

  const getTrendColor = () => {
    switch (trend) {
      case 'up':
        return sellerTheme.colors.success;
      case 'down':
        return sellerTheme.colors.error;
      default:
        return sellerTheme.colors.neutral;
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={[styles.iconContainer, {backgroundColor: getColorValue()}]}>
          <Icon name={icon} size={24} color={sellerTheme.colors.onPrimary} />
        </View>
        {trend && (
          <View style={styles.trendContainer}>
            <Icon
              name={getTrendIcon()}
              size={16}
              color={getTrendColor()}
            />
            {trendPercentage !== undefined && (
              <Text style={[styles.trendText, {color: getTrendColor()}]}>
                {trendPercentage > 0 ? '+' : ''}{trendPercentage.toFixed(1)}%
              </Text>
            )}
          </View>
        )}
      </View>
      
      <View style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.value}>{value}</Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: sellerTheme.colors.surface,
    borderRadius: sellerTheme.borderRadius.lg,
    padding: sellerTheme.spacing.md,
    marginVertical: sellerTheme.spacing.sm,
    elevation: sellerTheme.elevation.card,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    minHeight: 120,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: sellerTheme.spacing.sm,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: sellerTheme.borderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trendText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    fontWeight: sellerTheme.typography.caption.fontWeight,
    marginLeft: 4,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: sellerTheme.typography.caption.fontSize,
    fontWeight: sellerTheme.typography.caption.fontWeight,
    color: sellerTheme.colors.onSurfaceVariant,
    marginBottom: 4,
  },
  value: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: sellerTheme.typography.headline.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: sellerTheme.typography.caption.fontSize,
    fontWeight: sellerTheme.typography.caption.fontWeight,
    color: sellerTheme.colors.onSurfaceVariant,
  },
});