import {create} from 'zustand';
import {socketService} from '../services/socketService';

export interface InventoryItem {
  _id: string;
  productId: string;
  productName: string;
  productImage: string;
  currentStock: number;
  reservedStock: number; // Stock allocated to pending orders
  availableStock: number; // currentStock - reservedStock
  minStockLevel: number;
  maxStockLevel: number;
  reorderPoint: number;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  supplier: string;
  location: string; // Storage location
  expiryDate?: string;
  batchNumber?: string;
  lastRestocked: string;
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock' | 'overstocked';
  category: string;
  sku: string;
}

export interface StockAlert {
  _id: string;
  productId: string;
  productName: string;
  alertType: 'low_stock' | 'out_of_stock' | 'expiring_soon' | 'reorder_point';
  currentStock: number;
  threshold: number;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  isRead: boolean;
  createdAt: string;
}

export interface StockMovement {
  _id: string;
  productId: string;
  productName: string;
  type: 'in' | 'out' | 'adjustment' | 'reserved' | 'released';
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string;
  reference?: string; // Order ID, Purchase ID, etc.
  performedBy: string;
  timestamp: string;
}

export interface InventoryStats {
  totalProducts: number;
  totalStockValue: number;
  lowStockItems: number;
  outOfStockItems: number;
  expiringItems: number;
  totalMovements: number;
  fastMovingProducts: string[];
  slowMovingProducts: string[];
}

interface InventoryState {
  inventory: InventoryItem[];
  stockAlerts: StockAlert[];
  stockMovements: StockMovement[];
  inventoryStats: InventoryStats;
  loading: boolean;
  error: string | null;

  // Actions
  setInventory: (inventory: InventoryItem[]) => void;
  setStockAlerts: (alerts: StockAlert[]) => void;
  setStockMovements: (movements: StockMovement[]) => void;
  setInventoryStats: (stats: InventoryStats) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  // Inventory operations
  updateStock: (productId: string, quantity: number, type: StockMovement['type'], reason: string) => void;
  reserveStock: (productId: string, quantity: number, orderId: string) => void;
  releaseStock: (productId: string, quantity: number, orderId: string) => void;
  addStockAlert: (alert: StockAlert) => void;
  markAlertAsRead: (alertId: string) => void;
  dismissAlert: (alertId: string) => void;
  checkStockAlerts: (productId: string) => void;

  // Getters
  getInventoryByProduct: (productId: string) => InventoryItem | undefined;
  getLowStockItems: () => InventoryItem[];
  getOutOfStockItems: () => InventoryItem[];
  getExpiringItems: (days?: number) => InventoryItem[];
  getUnreadAlerts: () => StockAlert[];
  getCriticalAlerts: () => StockAlert[];
  getStockMovementsByProduct: (productId: string) => StockMovement[];
}

export const useInventoryStore = create<InventoryState>((set, get) => ({
  inventory: [],
  stockAlerts: [],
  stockMovements: [],
  inventoryStats: {
    totalProducts: 0,
    totalStockValue: 0,
    lowStockItems: 0,
    outOfStockItems: 0,
    expiringItems: 0,
    totalMovements: 0,
    fastMovingProducts: [],
    slowMovingProducts: [],
  },
  loading: false,
  error: null,

  // Setters
  setInventory: (inventory) => set({inventory}),
  setStockAlerts: (stockAlerts) => set({stockAlerts}),
  setStockMovements: (stockMovements) => set({stockMovements}),
  setInventoryStats: (inventoryStats) => set({inventoryStats}),
  setLoading: (loading) => set({loading}),
  setError: (error) => set({error}),

  // Inventory operations
  updateStock: (productId, quantity, type, reason) => {
    const {inventory, stockMovements} = get();
    const item = inventory.find(item => item.productId === productId);
    
    if (!item) return;

    const previousStock = item.currentStock;
    let newStock = previousStock;

    switch (type) {
      case 'in':
        newStock = previousStock + quantity;
        break;
      case 'out':
      case 'adjustment':
        newStock = Math.max(0, previousStock + quantity); // quantity can be negative
        break;
      default:
        break;
    }

    // Update stock status
    let stockStatus: InventoryItem['stockStatus'] = 'in_stock';
    if (newStock === 0) {
      stockStatus = 'out_of_stock';
    } else if (newStock <= item.reorderPoint) {
      stockStatus = 'low_stock';
    } else if (newStock > item.maxStockLevel) {
      stockStatus = 'overstocked';
    }

    // Update inventory
    const updatedInventory = inventory.map(inv => 
      inv.productId === productId 
        ? {
            ...inv, 
            currentStock: newStock,
            availableStock: newStock - inv.reservedStock,
            stockStatus,
            lastRestocked: type === 'in' ? new Date().toISOString() : inv.lastRestocked
          }
        : inv
    );

    // Add stock movement record
    const movement: StockMovement = {
      _id: Date.now().toString(),
      productId,
      productName: item.productName,
      type,
      quantity,
      previousStock,
      newStock,
      reason,
      performedBy: 'seller', // In a real app, this would be the actual user ID
      timestamp: new Date().toISOString(),
    };

    set({
      inventory: updatedInventory,
      stockMovements: [movement, ...stockMovements],
    });

    // Check for alerts
    useInventoryStore.getState().checkStockAlerts(productId);
  },

  reserveStock: (productId, quantity, orderId) => {
    const {inventory} = get();
    const updatedInventory = inventory.map(item => 
      item.productId === productId 
        ? {
            ...item,
            reservedStock: item.reservedStock + quantity,
            availableStock: item.currentStock - (item.reservedStock + quantity),
          }
        : item
    );

    set({inventory: updatedInventory});

    // Add movement record
    get().updateStock(productId, 0, 'reserved', `Reserved for order ${orderId}`);
  },

  releaseStock: (productId, quantity, orderId) => {
    const {inventory} = get();
    const updatedInventory = inventory.map(item => 
      item.productId === productId 
        ? {
            ...item,
            reservedStock: Math.max(0, item.reservedStock - quantity),
            availableStock: item.currentStock - Math.max(0, item.reservedStock - quantity),
          }
        : item
    );

    set({inventory: updatedInventory});

    // Add movement record
    get().updateStock(productId, 0, 'released', `Released from order ${orderId}`);
  },

  addStockAlert: (alert) => {
    const {stockAlerts} = get();
    set({stockAlerts: [alert, ...stockAlerts]});
  },

  markAlertAsRead: (alertId) => {
    const {stockAlerts} = get();
    const updatedAlerts = stockAlerts.map(alert => 
      alert._id === alertId ? {...alert, isRead: true} : alert
    );
    set({stockAlerts: updatedAlerts});
  },

  dismissAlert: (alertId) => {
    const {stockAlerts} = get();
    const updatedAlerts = stockAlerts.filter(alert => alert._id !== alertId);
    set({stockAlerts: updatedAlerts});
  },

  // Getters
  getInventoryByProduct: (productId) => {
    const {inventory} = get();
    return inventory.find(item => item.productId === productId);
  },

  getLowStockItems: () => {
    const {inventory} = get();
    return inventory.filter(item => item.stockStatus === 'low_stock');
  },

  getOutOfStockItems: () => {
    const {inventory} = get();
    return inventory.filter(item => item.stockStatus === 'out_of_stock');
  },

  getExpiringItems: (days = 7) => {
    const {inventory} = get();
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + days);
    
    return inventory.filter(item => {
      if (!item.expiryDate) return false;
      return new Date(item.expiryDate) <= futureDate;
    });
  },

  getUnreadAlerts: () => {
    const {stockAlerts} = get();
    return stockAlerts.filter(alert => !alert.isRead);
  },

  getCriticalAlerts: () => {
    const {stockAlerts} = get();
    return stockAlerts.filter(alert => alert.priority === 'critical' && !alert.isRead);
  },

  getStockMovementsByProduct: (productId) => {
    const {stockMovements} = get();
    return stockMovements.filter(movement => movement.productId === productId);
  },

  // Stock alert checking function (internal)
  checkStockAlerts: (productId: string) => {
    const {inventory, stockAlerts, addStockAlert} = get();
    const item = inventory.find(inv => inv.productId === productId);
    
    if (!item) return;

    const now = new Date().toISOString();

    // Check for low stock alert
    if (item.currentStock <= item.reorderPoint && item.currentStock > 0) {
      const existingAlert = stockAlerts.find(
        alert => alert.productId === productId && alert.alertType === 'low_stock' && !alert.isRead
      );

      if (!existingAlert) {
        addStockAlert({
          _id: `alert_${Date.now()}`,
          productId,
          productName: item.productName,
          alertType: 'low_stock',
          currentStock: item.currentStock,
          threshold: item.reorderPoint,
          message: `${item.productName} is running low (${item.currentStock} ${item.unit} remaining)`,
          priority: 'medium',
          isRead: false,
          createdAt: now,
        });
      }
    }

    // Check for out of stock alert
    if (item.currentStock === 0) {
      const existingAlert = stockAlerts.find(
        alert => alert.productId === productId && alert.alertType === 'out_of_stock' && !alert.isRead
      );

      if (!existingAlert) {
        addStockAlert({
          _id: `alert_${Date.now()}`,
          productId,
          productName: item.productName,
          alertType: 'out_of_stock',
          currentStock: 0,
          threshold: 0,
          message: `${item.productName} is out of stock`,
          priority: 'critical',
          isRead: false,
          createdAt: now,
        });
      }
    }

    // Check for expiring items
    if (item.expiryDate) {
      const expiryDate = new Date(item.expiryDate);
      const daysUntilExpiry = Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      
      if (daysUntilExpiry <= 3 && daysUntilExpiry > 0) {
        const existingAlert = stockAlerts.find(
          alert => alert.productId === productId && alert.alertType === 'expiring_soon' && !alert.isRead
        );

        if (!existingAlert) {
          addStockAlert({
            _id: `alert_${Date.now()}`,
            productId,
            productName: item.productName,
            alertType: 'expiring_soon',
            currentStock: item.currentStock,
            threshold: 3,
            message: `${item.productName} expires in ${daysUntilExpiry} days`,
            priority: 'high',
            isRead: false,
            createdAt: now,
          });
        }
      }
    }
  },
}));

// Socket event handlers for real-time inventory updates
socketService.on('inventory:stock_updated', (data: {productId: string; newStock: number; type: string; reason: string}) => {
  const store = useInventoryStore.getState();
  store.updateStock(data.productId, data.newStock, data.type as StockMovement['type'], data.reason);
});

socketService.on('inventory:low_stock_alert', (alert: StockAlert) => {
  const store = useInventoryStore.getState();
  store.addStockAlert(alert);
});