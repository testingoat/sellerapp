import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {sellerTheme} from '../../styles/theme';

interface StatusBadgeProps {
  status: string;
  type?: 'order' | 'product' | 'payment';
  size?: 'small' | 'medium';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  type = 'order',
  size = 'medium',
}) => {
  const getStatusConfig = () => {
    const normalizedStatus = status.toLowerCase();
    
    switch (type) {
      case 'order':
        switch (normalizedStatus) {
          case 'pending':
            return {
              backgroundColor: sellerTheme.colors.pending,
              textColor: sellerTheme.colors.onPrimary,
              text: 'Pending',
            };
          case 'confirmed':
            return {
              backgroundColor: sellerTheme.colors.analytics,
              textColor: sellerTheme.colors.onPrimary,
              text: 'Confirmed',
            };
          case 'preparing':
            return {
              backgroundColor: sellerTheme.colors.warning,
              textColor: sellerTheme.colors.onPrimary,
              text: 'Preparing',
            };
          case 'ready_for_pickup':
            return {
              backgroundColor: sellerTheme.colors.secondary,
              textColor: sellerTheme.colors.onSecondary,
              text: 'Ready',
            };
          case 'picked_up':
            return {
              backgroundColor: sellerTheme.colors.primary,
              textColor: sellerTheme.colors.onPrimary,
              text: 'Picked Up',
            };
          case 'in_transit':
            return {
              backgroundColor: sellerTheme.colors.primaryLight,
              textColor: sellerTheme.colors.onPrimary,
              text: 'In Transit',
            };
          case 'delivered':
          case 'completed':
            return {
              backgroundColor: sellerTheme.colors.completed,
              textColor: sellerTheme.colors.onPrimary,
              text: 'Delivered',
            };
          case 'cancelled':
            return {
              backgroundColor: sellerTheme.colors.error,
              textColor: sellerTheme.colors.onPrimary,
              text: 'Cancelled',
            };
          default:
            return {
              backgroundColor: sellerTheme.colors.neutral,
              textColor: sellerTheme.colors.onSurface,
              text: status,
            };
        }
      
      case 'product':
        switch (normalizedStatus) {
          case 'active':
          case 'available':
            return {
              backgroundColor: sellerTheme.colors.success,
              textColor: sellerTheme.colors.onPrimary,
              text: 'Active',
            };
          case 'inactive':
          case 'unavailable':
            return {
              backgroundColor: sellerTheme.colors.neutral,
              textColor: sellerTheme.colors.onSurface,
              text: 'Inactive',
            };
          case 'out_of_stock':
            return {
              backgroundColor: sellerTheme.colors.error,
              textColor: sellerTheme.colors.onPrimary,
              text: 'Out of Stock',
            };
          case 'low_stock':
            return {
              backgroundColor: sellerTheme.colors.warning,
              textColor: sellerTheme.colors.onPrimary,
              text: 'Low Stock',
            };
          default:
            return {
              backgroundColor: sellerTheme.colors.neutral,
              textColor: sellerTheme.colors.onSurface,
              text: status,
            };
        }
      
      case 'payment':
        switch (normalizedStatus) {
          case 'pending':
            return {
              backgroundColor: sellerTheme.colors.pending,
              textColor: sellerTheme.colors.onPrimary,
              text: 'Pending',
            };
          case 'completed':
          case 'paid':
            return {
              backgroundColor: sellerTheme.colors.success,
              textColor: sellerTheme.colors.onPrimary,
              text: 'Paid',
            };
          case 'failed':
            return {
              backgroundColor: sellerTheme.colors.error,
              textColor: sellerTheme.colors.onPrimary,
              text: 'Failed',
            };
          case 'refunded':
            return {
              backgroundColor: sellerTheme.colors.neutral,
              textColor: sellerTheme.colors.onSurface,
              text: 'Refunded',
            };
          default:
            return {
              backgroundColor: sellerTheme.colors.neutral,
              textColor: sellerTheme.colors.onSurface,
              text: status,
            };
        }
      
      default:
        return {
          backgroundColor: sellerTheme.colors.neutral,
          textColor: sellerTheme.colors.onSurface,
          text: status,
        };
    }
  };

  const config = getStatusConfig();
  const padding = size === 'small' ? 6 : 8;
  const fontSize = size === 'small' ? 10 : 12;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: config.backgroundColor,
          paddingHorizontal: padding,
          paddingVertical: padding / 2,
        },
      ]}>
      <Text
        style={[
          styles.text,
          {
            color: config.textColor,
            fontSize,
          },
        ]}>
        {config.text}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: sellerTheme.borderRadius.sm,
    alignSelf: 'flex-start',
  },
  text: {
    fontWeight: '600',
    textAlign: 'center',
    textTransform: 'uppercase',
  },
});