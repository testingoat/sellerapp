import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
  FlatList,
  Image,
  TextInput,
  Modal,
  Switch,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useFocusEffect, useNavigation} from '@react-navigation/native';

import {ActionButton} from '../../components/ui/ActionButton';
import {StatusBadge} from '../../components/ui/StatusBadge';
import {BusinessMetricCard} from '../../components/ui/BusinessMetricCard';
import {useProductStore} from '../../state/productStore';
import {useAuthStore} from '../../state/authStore';
import {useNotificationStore} from '../../state/notificationStore';
import {apiService} from '../../services/api';
import {sellerTheme, globalStyles} from '../../styles/theme';
import type {Product} from '../../state/productStore';

type ViewMode = 'grid' | 'list';
type FilterType = 'all' | 'active' | 'low_stock' | 'out_of_stock';
type SortType = 'name' | 'price' | 'stock' | 'created';
type BulkAction = 'activate' | 'deactivate' | 'delete' | 'update_stock';

export const ProductsScreen: React.FC = () => {
  const navigation = useNavigation();
  const {seller} = useAuthStore();
  const {addNotification} = useNotificationStore();
  const {
    products,
    loading,
    setProducts,
    setLoading,
    getActiveProducts,
    getLowStockProducts,
    getTotalInventoryValue,
    updateProduct,
    removeProduct: deleteProduct,
  } = useProductStore();
  
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [filter, setFilter] = useState<FilterType>('all');
  const [sortBy, setSortBy] = useState<SortType>('created');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [bulkMode, setBulkMode] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [stockUpdate, setStockUpdate] = useState('');
  const [stockReason, setStockReason] = useState('');
  const [showQuickActions, setShowQuickActions] = useState(false);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      
      // Try to fetch from API first, fall back to mock data
      try {
        const apiProducts = await apiService.getProducts();
        setProducts(apiProducts);
        console.log('📏 Products loaded from API:', apiProducts.length);
      } catch (apiError) {
        console.log('🔄 API unavailable, using mock data');
        
        // Enhanced mock data with more products for testing
        const mockProducts = [
          {
            _id: '1',
            name: 'Fresh Tomatoes',
            category: 'Vegetables',
            price: 40,
            discountPrice: 35,
            stock: 25,
            lowStockAlert: 10,
            unit: 'kg',
            images: ['https://picsum.photos/200/200?random=1'],
            rating: 4.5,
            reviewCount: 23,
            isActive: true,
            sellerId: seller?._id || '',
            description: 'Fresh, locally sourced tomatoes',
            createdAt: new Date(Date.now() - 86400000).toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            _id: '2',
            name: 'Organic Apples',
            category: 'Fruits',
            price: 120,
            stock: 5,
            lowStockAlert: 10,
            unit: 'kg',
            images: ['https://picsum.photos/200/200?random=2'],
            rating: 4.8,
            reviewCount: 45,
            isActive: true,
            sellerId: seller?._id || '',
            description: 'Sweet and crispy organic apples',
            createdAt: new Date(Date.now() - 172800000).toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            _id: '3',
            name: 'Fresh Milk',
            category: 'Dairy',
            price: 60,
            stock: 0,
            lowStockAlert: 5,
            unit: 'liter',
            images: ['https://picsum.photos/200/200?random=3'],
            rating: 4.2,
            reviewCount: 12,
            isActive: false,
            sellerId: seller?._id || '',
            description: 'Pure cow milk, daily fresh',
            createdAt: new Date(Date.now() - 259200000).toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ];
        setProducts(mockProducts);
      }
      
    } catch (error: any) {
      console.error('Failed to fetch products:', error);
      addNotification({
        type: 'general',
        title: 'Product Load Error',
        body: 'Failed to load products. Please try again.',
      });
      Alert.alert('Error', 'Failed to load products. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchProducts();
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchProducts();
    }, [])
  );

  const getFilteredProducts = () => {
    let filtered = products;

    // Apply filter
    switch (filter) {
      case 'active':
        filtered = getActiveProducts();
        break;
      case 'low_stock':
        filtered = getLowStockProducts();
        break;
      case 'out_of_stock':
        filtered = products.filter(p => p.stock === 0);
        break;
      default:
        filtered = products;
    }

    // Apply search
    if (searchQuery) {
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.category.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'price':
          return b.price - a.price;
        case 'stock':
          return b.stock - a.stock;
        case 'created':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

    return filtered;
  };

  const handleBulkAction = (action: BulkAction) => {
    if (selectedProducts.length === 0) {
      Alert.alert('No Selection', 'Please select products first');
      return;
    }
    
    switch (action) {
      case 'activate':
        bulkUpdateStatus(true);
        break;
      case 'deactivate':
        bulkUpdateStatus(false);
        break;
      case 'delete':
        bulkDeleteProducts();
        break;
      case 'update_stock':
        setShowBulkModal(true);
        break;
    }
  };

  const bulkUpdateStatus = async (isActive: boolean) => {
    try {
      for (const productId of selectedProducts) {
        await updateProduct(productId, {isActive});
        // Also update via API
        try {
          await apiService.updateProduct(productId, {isActive});
        } catch (apiError) {
          console.log('API update failed, continuing with local update');
        }
      }
      
      addNotification({
        type: 'general',
        title: 'Bulk Update',
        body: `${selectedProducts.length} products ${isActive ? 'activated' : 'deactivated'}`,
      });
      
      setSelectedProducts([]);
      setBulkMode(false);
      Alert.alert('Success', `Products ${isActive ? 'activated' : 'deactivated'} successfully`);
    } catch (error) {
      Alert.alert('Error', 'Failed to update products');
    }
  };

  const bulkDeleteProducts = () => {
    Alert.alert(
      'Delete Products',
      `Are you sure you want to delete ${selectedProducts.length} products?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              for (const productId of selectedProducts) {
                deleteProduct(productId);
                try {
                  await apiService.deleteProduct(productId);
                } catch (apiError) {
                  console.log('API delete failed, continuing with local delete');
                }
              }
              
              addNotification({
                type: 'general',
                title: 'Products Deleted',
                body: `${selectedProducts.length} products removed from inventory`,
              });
              
              setSelectedProducts([]);
              setBulkMode(false);
              Alert.alert('Success', 'Products deleted successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to delete products');
            }
          },
        },
      ]
    );
  };

  const handleDeleteProduct = (productId: string) => {
    Alert.alert(
      'Delete Product',
      'Are you sure you want to delete this product?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            // Remove from local state for now
            const updatedProducts = products.filter(p => p._id !== productId);
            setProducts(updatedProducts);
            Alert.alert('Success', 'Product deleted successfully');
          },
        },
      ]
    );
  };

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
  };

  const renderProductCard = ({item}: {item: Product}) => {
    const stockStatus = item.stock === 0 ? 'out_of_stock' : 
                       item.stock <= item.lowStockAlert ? 'low_stock' : 'active';
    
    return (
      <TouchableOpacity
        style={[
          styles.productCard,
          viewMode === 'list' && styles.productCardList,
        ]}
        onPress={() => navigation.navigate('AddProduct' as never)}
      >
        {/* Product Image */}
        <View style={styles.productImageContainer}>
          {item.images && item.images.length > 0 ? (
            <Image
              source={{uri: item.images[0]}}
              style={styles.productImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.placeholderImage}>
              <Icon name="inventory" size={32} color={sellerTheme.colors.onSurfaceVariant} />
            </View>
          )}
          <View style={styles.stockBadgeContainer}>
            <StatusBadge status={stockStatus} type="product" size="small" />
          </View>
        </View>

        {/* Product Info */}
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={2}>
            {item.name}
          </Text>
          <Text style={styles.productCategory}>{item.category}</Text>
          
          <View style={styles.priceRow}>
            <Text style={styles.productPrice}>
              {formatCurrency(item.price)}
            </Text>
            {item.discountPrice && (
              <Text style={styles.discountPrice}>
                {formatCurrency(item.discountPrice)}
              </Text>
            )}
          </View>
          
          <View style={styles.stockRow}>
            <Text style={styles.stockText}>
              Stock: {item.stock} {item.unit}
            </Text>
            <View style={styles.ratingContainer}>
              <Icon name="star" size={16} color={sellerTheme.colors.warning} />
              <Text style={styles.ratingText}>
                {item.rating.toFixed(1)} ({item.reviewCount})
              </Text>
            </View>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.productActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleDeleteProduct(item._id)}>
            <Icon name="delete" size={20} color={sellerTheme.colors.error} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('AddProduct' as never)}>
            <Icon name="edit" size={20} color={sellerTheme.colors.primary} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const filteredProducts = getFilteredProducts();
  const activeProducts = getActiveProducts();
  const lowStockProducts = getLowStockProducts();
  const totalValue = getTotalInventoryValue();

  return (
    <SafeAreaView style={globalStyles.container}>
      {/* Header with Stats */}
      <View style={styles.headerStats}>
        <View style={styles.statsRow}>
          <BusinessMetricCard
            title="Total Products"
            value={products.length}
            subtitle={`${activeProducts.length} active`}
            icon="inventory"
            color="primary"
          />
          <BusinessMetricCard
            title="Inventory Value"
            value={formatCurrency(totalValue)}
            subtitle={`${lowStockProducts.length} low stock`}
            icon="attach-money"
            color="revenue"
          />
        </View>
      </View>

      {/* Search and Filters */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Icon name="search" size={20} color={sellerTheme.colors.onSurfaceVariant} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products..."
            placeholderTextColor={sellerTheme.colors.onSurfaceVariant}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        
        <View style={styles.filterControls}>
          <TouchableOpacity
            style={[
              styles.viewModeButton,
              viewMode === 'grid' && styles.viewModeButtonActive,
            ]}
            onPress={() => setViewMode('grid')}>
            <Icon name="grid-view" size={20} color={
              viewMode === 'grid' ? sellerTheme.colors.primary : sellerTheme.colors.onSurfaceVariant
            } />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.viewModeButton,
              viewMode === 'list' && styles.viewModeButtonActive,
            ]}
            onPress={() => setViewMode('list')}>
            <Icon name="list" size={20} color={
              viewMode === 'list' ? sellerTheme.colors.primary : sellerTheme.colors.onSurfaceVariant
            } />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterTabs}>
        {[{key: 'all', label: 'All'}, {key: 'active', label: 'Active'}, {key: 'low_stock', label: 'Low Stock'}, {key: 'out_of_stock', label: 'Out of Stock'}].map((filterOption) => (
          <TouchableOpacity
            key={filterOption.key}
            style={[
              styles.filterTab,
              filter === filterOption.key && styles.filterTabActive,
            ]}
            onPress={() => setFilter(filterOption.key as FilterType)}>
            <Text style={[
              styles.filterTabText,
              filter === filterOption.key && styles.filterTabTextActive,
            ]}>
              {filterOption.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Products List */}
      <FlatList
        data={filteredProducts}
        renderItem={renderProductCard}
        keyExtractor={(item) => item._id}
        numColumns={viewMode === 'grid' ? 2 : 1}
        key={viewMode}
        contentContainerStyle={styles.productsList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon name="inventory" size={64} color={sellerTheme.colors.onSurfaceVariant} />
            <Text style={styles.emptyStateTitle}>No Products Found</Text>
            <Text style={styles.emptyStateText}>
              {searchQuery ? 'Try adjusting your search' : 'Add your first product to get started'}
            </Text>
            <ActionButton
              title="Add Product"
              onPress={() => navigation.navigate('AddProduct' as never)}
              icon="add"
              variant="primary"
            />
          </View>
        }
      />

      {/* Floating Add Button */}
      {filteredProducts.length > 0 && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('AddProduct' as never)}>
          <Icon name="add" size={24} color={sellerTheme.colors.onPrimary} />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  headerStats: {
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: sellerTheme.colors.surfaceVariant,
    borderRadius: sellerTheme.borderRadius.md,
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
    marginRight: sellerTheme.spacing.md,
  },
  searchInput: {
    flex: 1,
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurface,
    marginLeft: sellerTheme.spacing.sm,
  },
  filterControls: {
    flexDirection: 'row',
  },
  viewModeButton: {
    padding: sellerTheme.spacing.sm,
    borderRadius: sellerTheme.borderRadius.sm,
    marginLeft: sellerTheme.spacing.xs,
  },
  viewModeButtonActive: {
    backgroundColor: `${sellerTheme.colors.primary}15`,
  },
  filterTabs: {
    paddingHorizontal: sellerTheme.spacing.md,
    marginBottom: sellerTheme.spacing.sm,
  },
  filterTab: {
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
    borderRadius: sellerTheme.borderRadius.md,
    marginRight: sellerTheme.spacing.sm,
    backgroundColor: sellerTheme.colors.surfaceVariant,
  },
  filterTabActive: {
    backgroundColor: sellerTheme.colors.primary,
  },
  filterTabText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    fontWeight: sellerTheme.typography.caption.fontWeight,
    color: sellerTheme.colors.onSurfaceVariant,
  },
  filterTabTextActive: {
    color: sellerTheme.colors.onPrimary,
    fontWeight: '600',
  },
  productsList: {
    paddingHorizontal: sellerTheme.spacing.md,
    paddingBottom: sellerTheme.spacing.xl,
  },
  productCard: {
    backgroundColor: sellerTheme.colors.surface,
    borderRadius: sellerTheme.borderRadius.lg,
    padding: sellerTheme.spacing.md,
    margin: sellerTheme.spacing.xs,
    flex: 1,
    elevation: sellerTheme.elevation.card,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  productCardList: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  productImageContainer: {
    position: 'relative',
    marginBottom: sellerTheme.spacing.sm,
  },
  productImage: {
    width: '100%',
    height: 120,
    borderRadius: sellerTheme.borderRadius.md,
  },
  placeholderImage: {
    width: '100%',
    height: 120,
    borderRadius: sellerTheme.borderRadius.md,
    backgroundColor: sellerTheme.colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stockBadgeContainer: {
    position: 'absolute',
    top: sellerTheme.spacing.sm,
    right: sellerTheme.spacing.sm,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: sellerTheme.typography.body.fontSize,
    fontWeight: '600',
    color: sellerTheme.colors.onSurface,
    marginBottom: 4,
  },
  productCategory: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginBottom: sellerTheme.spacing.sm,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.sm,
  },
  productPrice: {
    fontSize: sellerTheme.typography.body.fontSize,
    fontWeight: '600',
    color: sellerTheme.colors.revenue,
  },
  discountPrice: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    textDecorationLine: 'line-through',
    marginLeft: sellerTheme.spacing.sm,
  },
  stockRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stockText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginLeft: 4,
  },
  productActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: sellerTheme.spacing.sm,
  },
  actionButton: {
    padding: sellerTheme.spacing.sm,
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
    marginBottom: sellerTheme.spacing.xl,
  },
  fab: {
    position: 'absolute',
    bottom: sellerTheme.spacing.lg,
    right: sellerTheme.spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: sellerTheme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: sellerTheme.elevation.fab,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});