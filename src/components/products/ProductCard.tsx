import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet, Image} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {ActionButton} from '../ui/ActionButton';
import {StatusBadge} from '../ui/StatusBadge';
import {sellerTheme} from '../../styles/theme';

interface Product {
  _id: string;
  name: string;
  price: number;
  category: string;
  inventory: {
    currentStock: number;
    minStockLevel: number;
  };
  image?: string;
  status: 'active' | 'inactive' | 'out_of_stock';
}

interface ProductCardProps {
  product: Product;
  onPress?: () => void;
  onStockUpdate?: () => void;
  onReorder?: () => void;
  showInventoryActions?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onPress,
  onStockUpdate,
  onReorder,
  showInventoryActions = false,
}) => {
  const getStockStatus = () => {
    if (product.inventory.currentStock === 0) return 'out_of_stock';
    if (product.inventory.currentStock <= product.inventory.minStockLevel) return 'low_stock';
    return 'in_stock';
  };

  const getStockColor = () => {
    const status = getStockStatus();
    switch (status) {
      case 'out_of_stock': return sellerTheme.colors.error;
      case 'low_stock': return sellerTheme.colors.warning;
      default: return sellerTheme.colors.success;
    }
  };

  return (
    <TouchableOpacity style={styles.container} onPress={onPress}>
      <View style={styles.content}>
        {/* Product Image */}
        <View style={styles.imageContainer}>
          {product.image ? (
            <Image source={{uri: product.image}} style={styles.image} />
          ) : (
            <View style={styles.placeholderImage}>
              <Icon name="image" size={24} color={sellerTheme.colors.onSurfaceVariant} />
            </View>
          )}
        </View>

        {/* Product Info */}
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>{product.name}</Text>
          <Text style={styles.category}>{product.category}</Text>
          <Text style={styles.price}>₹{product.price.toFixed(2)}</Text>
          
          {/* Stock Status */}
          <View style={styles.stockRow}>
            <Text style={[styles.stockText, {color: getStockColor()}]}>
              Stock: {product.inventory.currentStock}
            </Text>
            <StatusBadge status={getStockStatus()} />
          </View>
        </View>

        {/* Actions */}
        {showInventoryActions && (
          <View style={styles.actions}>
            {onStockUpdate && (
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={onStockUpdate}
              >
                <Icon name="edit" size={20} color={sellerTheme.colors.primary} />
              </TouchableOpacity>
            )}
            {onReorder && getStockStatus() === 'low_stock' && (
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={onReorder}
              >
                <Icon name="refresh" size={20} color={sellerTheme.colors.warning} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: sellerTheme.colors.surface,
    borderRadius: sellerTheme.borderRadius.lg,
    marginBottom: sellerTheme.spacing.md,
    elevation: sellerTheme.elevation.card,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  content: {
    flexDirection: 'row',
    padding: sellerTheme.spacing.md,
  },
  imageContainer: {
    marginRight: sellerTheme.spacing.md,
  },
  image: {
    width: 60,
    height: 60,
    borderRadius: sellerTheme.borderRadius.md,
  },
  placeholderImage: {
    width: 60,
    height: 60,
    borderRadius: sellerTheme.borderRadius.md,
    backgroundColor: sellerTheme.colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    justifyContent: 'space-between',
  },
  name: {
    fontSize: sellerTheme.typography.title.fontSize,
    fontWeight: sellerTheme.typography.title.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginBottom: 2,
  },
  category: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginBottom: 4,
  },
  price: {
    fontSize: sellerTheme.typography.body.fontSize,
    fontWeight: '600',
    color: sellerTheme.colors.primary,
    marginBottom: 4,
  },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stockText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    fontWeight: '500',
  },
  actions: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: sellerTheme.spacing.sm,
  },
  actionButton: {
    padding: sellerTheme.spacing.sm,
    marginBottom: sellerTheme.spacing.xs,
  },
});