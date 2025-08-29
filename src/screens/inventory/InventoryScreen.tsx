import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';

import { ProductCard } from '../../components/products/ProductCard';
import { SearchBar } from '../../components/ui/SearchBar';
import { FilterChips } from '../../components/ui/FilterChips';
import { ActionButton } from '../../components/ui/ActionButton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useProductStore } from '../../state/productStore';
import { apiService } from '../../services/api';
import { sellerTheme, globalStyles } from '../../styles/theme';

interface InventoryAlert {
  id: string;
  productId: string;
  productName: string;
  type: 'low_stock' | 'out_of_stock' | 'expiring_soon';
  message: string;
  timestamp: Date;
  isRead: boolean;
}

export const InventoryScreen: React.FC = () => {
  const {
    products,
    loading,
    setProducts,
    setLoading,
    updateProductStock,
    getLowStockProducts,
    getOutOfStockProducts,
    getActiveProducts,
  } = useProductStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [alerts, setAlerts] = useState<InventoryAlert[]>([]);
  const [showAlertsModal, setShowAlertsModal] = useState(false);
  const [showStockUpdateModal, setShowStockUpdateModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [stockUpdateType, setStockUpdateType] = useState<'add' | 'remove'>('add');
  const [stockUpdateQuantity, setStockUpdateQuantity] = useState('');
  const [stockUpdateReason, setStockUpdateReason] = useState('');

  const filterOptions = [
    { id: 'all', label: 'All Products', count: products.length },
    { id: 'active', label: 'Active', count: getActiveProducts().length },
    { id: 'low_stock', label: 'Low Stock', count: getLowStockProducts().length },
    { id: 'out_of_stock', label: 'Out of Stock', count: getOutOfStockProducts().length },
  ];

  const fetchInventoryData = async () => {
    try {
      setLoading(true);
      const [productsResponse, alertsResponse] = await Promise.all([
        apiService.getProducts(),
        apiService.getInventoryAlerts(),
      ]);
      
      setProducts(productsResponse);
      setAlerts(alertsResponse);
    } catch (error: any) {
      console.error('Inventory data fetch error:', error);
      Alert.alert('Error', 'Failed to load inventory data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchInventoryData();
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchInventoryData();
    }, [])
  );

  const getFilteredProducts = () => {
    let filtered = products;
    
    // Apply filter
    switch (activeFilter) {
      case 'active':
        filtered = getActiveProducts();
        break;
      case 'low_stock':
        filtered = getLowStockProducts();
        break;
      case 'out_of_stock':
        filtered = getOutOfStockProducts();
        break;
      default:
        break;
    }
    
    // Apply search
    if (searchQuery) {
      filtered = filtered.filter(product => 
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.category.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    return filtered;
  };

  const handleStockUpdate = async () => {
    if (!selectedProduct || !stockUpdateQuantity) {
      Alert.alert('Error', 'Please enter a valid quantity.');
      return;
    }

    try {
      const quantity = parseInt(stockUpdateQuantity);
      const newStock = stockUpdateType === 'add' 
        ? selectedProduct.inventory.currentStock + quantity
        : Math.max(0, selectedProduct.inventory.currentStock - quantity);

      await updateProductStock(selectedProduct._id, newStock, {
        type: stockUpdateType,
        quantity,
        reason: stockUpdateReason,
      });

      setShowStockUpdateModal(false);
      setSelectedProduct(null);
      setStockUpdateQuantity('');
      setStockUpdateReason('');
      
      Alert.alert('Success', 'Stock updated successfully.');
    } catch (error: any) {
      console.error('Stock update error:', error);
      Alert.alert('Error', 'Failed to update stock. Please try again.');
    }
  };

  const handleReorderStock = (product: any) => {
    Alert.alert(
      'Reorder Stock',
      `Do you want to reorder stock for ${product.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reorder', onPress: () => {/* Implement reorder logic */} },
      ]
    );
  };

  const unreadAlertsCount = alerts.filter(alert => !alert.isRead).length;
  const filteredProducts = getFilteredProducts();

  const renderProductItem = ({ item }: { item: any }) => (
    <ProductCard
      product={item}
      onPress={() => {/* Navigate to product details */}}
      onStockUpdate={() => {
        setSelectedProduct(item);
        setShowStockUpdateModal(true);
      }}
      onReorder={() => handleReorderStock(item)}
      showInventoryActions
    />
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Icon name="inventory-2" size={64} color={sellerTheme.colors.onSurfaceVariant} />
      <Text style={styles.emptyStateTitle}>No Products Found</Text>
      <Text style={styles.emptyStateText}>
        {searchQuery || activeFilter !== 'all'
          ? 'Try adjusting your search or filter criteria'
          : 'Start by adding your first product to inventory'}
      </Text>
      {!searchQuery && activeFilter === 'all' && (
        <ActionButton
          title="Add Product"
          onPress={() => {/* Navigate to add product */}}
          variant="primary"
          icon="add"
          style={{ marginTop: sellerTheme.spacing.lg }}
        />
      )}
    </View>
  );

  return (
    <SafeAreaView style={globalStyles.container}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Inventory</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.alertButton}
              onPress={() => setShowAlertsModal(true)}>
              <Icon name="notifications" size={24} color={sellerTheme.colors.onSurface} />
              {unreadAlertsCount > 0 && (
                <View style={styles.alertBadge}>
                  <Text style={styles.alertBadgeText}>{unreadAlertsCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.addButton}>
              <Icon name="add" size={24} color={sellerTheme.colors.onPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Search */}
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search products..."
          style={styles.searchBar}
        />

        {/* Filter Chips */}
        <FilterChips
          options={filterOptions}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
          style={styles.filterChips}
        />

        {/* Products List */}
        <FlatList
          data={filteredProducts}
          renderItem={renderProductItem}
          keyExtractor={(item) => item._id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.productsList,
            filteredProducts.length === 0 && styles.emptyList,
          ]}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={renderEmptyState}
        />

        {/* Alerts Modal */}
        <Modal
          visible={showAlertsModal}
          animationType="slide"
          onRequestClose={() => setShowAlertsModal(false)}>
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Inventory Alerts</Text>
              <TouchableOpacity onPress={() => setShowAlertsModal(false)}>
                <Icon name="close" size={24} color={sellerTheme.colors.onSurface} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={alerts}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.alertsList}
              renderItem={({ item }) => (
                <View style={[styles.alertCard, !item.isRead && styles.unreadAlert]}>
                  <View style={styles.alertHeader}>
                    <Icon
                      name={
                        item.type === 'low_stock' ? 'warning' :
                        item.type === 'out_of_stock' ? 'error' : 'schedule'
                      }
                      size={24}
                      color={
                        item.type === 'low_stock' ? sellerTheme.colors.warning :
                        item.type === 'out_of_stock' ? sellerTheme.colors.error : sellerTheme.colors.primary
                      }
                    />
                    <View style={styles.alertContent}>
                      <Text style={styles.alertTitle}>{item.productName}</Text>
                      <Text style={styles.alertMessage}>{item.message}</Text>
                      <Text style={styles.alertTime}>
                        {new Date(item.timestamp).toLocaleString()}
                      </Text>
                    </View>
                    <TouchableOpacity style={styles.dismissButton}>
                      <Icon name="close" size={16} color={sellerTheme.colors.onSurfaceVariant} />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            />
          </SafeAreaView>
        </Modal>

        {/* Stock Update Modal */}
        <Modal
          visible={showStockUpdateModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowStockUpdateModal(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.stockUpdateModal}>
              <Text style={styles.modalTitle}>
                Update Stock - {selectedProduct?.name}
              </Text>
              
              <View style={styles.stockTypeButtons}>
                <TouchableOpacity
                  style={[
                    styles.stockTypeButton,
                    stockUpdateType === 'add' && styles.stockTypeButtonActive,
                  ]}
                  onPress={() => setStockUpdateType('add')}>
                  <Text style={[
                    styles.stockTypeButtonText,
                    stockUpdateType === 'add' && styles.stockTypeButtonTextActive,
                  ]}>Add Stock</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.stockTypeButton,
                    stockUpdateType === 'remove' && styles.stockTypeButtonActive,
                  ]}
                  onPress={() => setStockUpdateType('remove')}>
                  <Text style={[
                    styles.stockTypeButtonText,
                    stockUpdateType === 'remove' && styles.stockTypeButtonTextActive,
                  ]}>Remove Stock</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Quantity</Text>
                <TextInput
                  style={styles.textInput}
                  value={stockUpdateQuantity}
                  onChangeText={setStockUpdateQuantity}
                  placeholder="Enter quantity"
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Reason (Optional)</Text>
                <TextInput
                  style={styles.textInput}
                  value={stockUpdateReason}
                  onChangeText={setStockUpdateReason}
                  placeholder="Enter reason for stock update"
                  multiline
                />
              </View>

              <View style={styles.modalButtons}>
                <ActionButton
                  title="Cancel"
                  onPress={() => setShowStockUpdateModal(false)}
                  variant="outline"
                  style={{ flex: 1, marginRight: sellerTheme.spacing.sm }}
                />
                <ActionButton
                  title="Update"
                  onPress={handleStockUpdate}
                  variant="primary"
                  style={{ flex: 1, marginLeft: sellerTheme.spacing.sm }}
                />
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: sellerTheme.colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: sellerTheme.spacing.lg,
    paddingVertical: sellerTheme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: sellerTheme.colors.outline,
  },
  headerTitle: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: sellerTheme.typography.headline.fontWeight,
    color: sellerTheme.colors.onSurface,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  alertButton: {
    position: 'relative',
    padding: sellerTheme.spacing.sm,
    marginRight: sellerTheme.spacing.sm,
  },
  alertBadge: {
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
  alertBadgeText: {
    color: sellerTheme.colors.onPrimary,
    fontSize: 10,
    fontWeight: '600',
  },
  addButton: {
    backgroundColor: sellerTheme.colors.primary,
    borderRadius: 20,
    padding: sellerTheme.spacing.sm,
  },
  searchBar: {
    marginHorizontal: sellerTheme.spacing.lg,
    marginVertical: sellerTheme.spacing.md,
  },
  filterChips: {
    marginHorizontal: sellerTheme.spacing.lg,
    marginBottom: sellerTheme.spacing.md,
  },
  productsList: {
    paddingHorizontal: sellerTheme.spacing.lg,
    paddingBottom: sellerTheme.spacing.xl,
  },
  emptyList: {
    flexGrow: 1,
  },
  reorderText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.warning,
    marginLeft: sellerTheme.spacing.sm,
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
  modalContainer: {
    flex: 1,
    backgroundColor: sellerTheme.colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: sellerTheme.spacing.lg,
    paddingVertical: sellerTheme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: sellerTheme.colors.outline,
  },
  modalTitle: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: sellerTheme.typography.headline.fontWeight,
    color: sellerTheme.colors.onSurface,
  },
  alertsList: {
    paddingHorizontal: sellerTheme.spacing.md,
    paddingBottom: sellerTheme.spacing.xl,
  },
  alertCard: {
    backgroundColor: sellerTheme.colors.surface,
    borderRadius: sellerTheme.borderRadius.lg,
    padding: sellerTheme.spacing.md,
    marginBottom: sellerTheme.spacing.sm,
    elevation: sellerTheme.elevation.card,
  },
  unreadAlert: {
    borderLeftWidth: 4,
    borderLeftColor: sellerTheme.colors.primary,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  alertContent: {
    flex: 1,
    marginLeft: sellerTheme.spacing.md,
  },
  alertTitle: {
    fontSize: sellerTheme.typography.body.fontSize,
    fontWeight: '600',
    color: sellerTheme.colors.onSurface,
  },
  alertMessage: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginTop: 2,
  },
  alertTime: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginTop: 4,
  },
  dismissButton: {
    padding: sellerTheme.spacing.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stockUpdateModal: {
    backgroundColor: sellerTheme.colors.surface,
    borderRadius: sellerTheme.borderRadius.lg,
    padding: sellerTheme.spacing.lg,
    width: '90%',
    maxWidth: 400,
  },
  stockTypeButtons: {
    flexDirection: 'row',
    marginVertical: sellerTheme.spacing.md,
  },
  stockTypeButton: {
    flex: 1,
    paddingVertical: sellerTheme.spacing.sm,
    paddingHorizontal: sellerTheme.spacing.md,
    borderRadius: sellerTheme.borderRadius.md,
    backgroundColor: sellerTheme.colors.surfaceVariant,
    marginHorizontal: sellerTheme.spacing.xs,
    alignItems: 'center',
  },
  stockTypeButtonActive: {
    backgroundColor: sellerTheme.colors.primary,
  },
  stockTypeButtonText: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
  },
  stockTypeButtonTextActive: {
    color: sellerTheme.colors.onPrimary,
    fontWeight: '600',
  },
  inputContainer: {
    marginBottom: sellerTheme.spacing.md,
  },
  inputLabel: {
    fontSize: sellerTheme.typography.caption.fontSize,
    fontWeight: '600',
    color: sellerTheme.colors.onSurface,
    marginBottom: sellerTheme.spacing.xs,
  },
  textInput: {
    borderWidth: 1,
    borderColor: sellerTheme.colors.outline,
    borderRadius: sellerTheme.borderRadius.md,
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurface,
    backgroundColor: sellerTheme.colors.surfaceVariant,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: sellerTheme.spacing.lg,
  },
});