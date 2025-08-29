import axios from 'axios';
import {Platform} from 'react-native';
import {useAuthStore} from '../state/authStore';
import {errorHandler, ErrorType} from './errorHandler';
import type {SellerProfile, BusinessMetrics} from '../state/authStore';
import type {Product} from '../state/productStore';
import type {Order} from '../state/orderStore';

// Dynamic API URL configuration (same as customer app)
const getApiBaseURL = () => {
  const IS_DEVELOPMENT = __DEV__;
  const USE_CLOUD = true; // Set to true for production

  if (USE_CLOUD) {
    return 'https://api.goatgoat.xyz/api'; // Production VPS URL - MAINTAIN API CONSISTENCY
  }

  // Development URLs
  if (Platform.OS === 'android') {
    return IS_DEVELOPMENT
      ? 'http://192.168.1.10:3000/api'  // Network IP for real device
      : 'http://10.0.2.2:3000/api';     // Emulator localhost
  }

  return 'http://192.168.1.10:3000/api'; // iOS/other platforms
};

const API_BASE_URL = getApiBaseURL();

interface OTPResponse {
  success: boolean;
  message: string;
  requestId?: string;
}

interface AuthResponse {
  success: boolean;
  message: string;
  accessToken: string;
  refreshToken: string;
  seller: SellerProfile;
}

class ApiService {
  private getAuthHeaders() {
    const {token} = useAuthStore.getState();
    return token ? {Authorization: `Bearer ${token}`} : {};
  }

  private async handleApiCall<T>(apiCall: () => Promise<any>, context: string): Promise<T> {
    try {
      const response = await apiCall();
      return response.data;
    } catch (error: any) {
      // Handle different types of errors
      if (error.code === 'NETWORK_ERROR' || !error.response) {
        errorHandler.handleNetworkError(error, context);
      } else {
        errorHandler.handleApiError(error, context);
      }
      throw error;
    }
  }

  // Authentication - OTP Based (same as customer app)
  async requestOTP(phone: string): Promise<OTPResponse> {
    return this.handleApiCall(
      () => axios.post(`${API_BASE_URL}/requestOTP`, {
        phone,
        userType: 'seller',
      }),
      'Request OTP'
    );
  }

  async verifyOTP(phone: string, otp: string, businessInfo?: any): Promise<AuthResponse> {
    return this.handleApiCall(
      () => axios.post(`${API_BASE_URL}/seller/login`, {
        phone,
        otp,
        businessName: businessInfo?.businessName,
        businessType: businessInfo?.businessType,
        address: businessInfo?.address,
      }),
      'Verify OTP'
    );
  }

  async refreshToken(refreshToken: string) {
    return this.handleApiCall(
      () => axios.post(`${API_BASE_URL}/auth/refresh`, {
        refreshToken,
      }),
      'Refresh Token'
    );
  }

  // Seller Dashboard
  async getDashboardMetrics(): Promise<BusinessMetrics> {
    const response = await axios.get(`${API_BASE_URL}/seller/dashboard/metrics`, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  // Products
  async getProducts(): Promise<Product[]> {
    const response = await axios.get(`${API_BASE_URL}/seller/products`, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  async addProduct(product: Partial<Product>): Promise<Product> {
    const response = await axios.post(`${API_BASE_URL}/seller/products`, product, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
    const response = await axios.put(`${API_BASE_URL}/seller/products/${id}`, updates, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  async deleteProduct(id: string): Promise<{success: boolean}> {
    const response = await axios.delete(`${API_BASE_URL}/seller/products/${id}`, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  async getProductAnalytics(productId?: string) {
    const url = productId 
      ? `${API_BASE_URL}/seller/products/${productId}/analytics`
      : `${API_BASE_URL}/seller/analytics/products`;
    const response = await axios.get(url, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  // Orders
  async getOrders(status?: string): Promise<Order[]> {
    const params = status ? {status} : {};
    const response = await axios.get(`${API_BASE_URL}/seller/orders`, {
      headers: this.getAuthHeaders(),
      params,
    });
    return response.data;
  }

  async getPendingOrders(): Promise<Order[]> {
    const response = await axios.get(`${API_BASE_URL}/seller/orders/pending`, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  async acceptOrder(id: string, estimatedTime?: number): Promise<Order> {
    const response = await axios.patch(
      `${API_BASE_URL}/seller/orders/${id}/accept`,
      {estimatedTime},
      {headers: this.getAuthHeaders()}
    );
    return response.data;
  }

  async rejectOrder(id: string, reason: string): Promise<{success: boolean}> {
    const response = await axios.patch(
      `${API_BASE_URL}/seller/orders/${id}/reject`,
      {reason},
      {headers: this.getAuthHeaders()}
    );
    return response.data;
  }

  async updateOrderStatus(id: string, status: string, notes?: string): Promise<Order> {
    const response = await axios.patch(
      `${API_BASE_URL}/seller/orders/${id}/status`,
      {status, notes},
      {headers: this.getAuthHeaders()}
    );
    return response.data;
  }

  async getOrderDetails(id: string): Promise<Order> {
    const response = await axios.get(`${API_BASE_URL}/seller/orders/${id}`, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  // Profile
  async getProfile(): Promise<SellerProfile> {
    const response = await axios.get(`${API_BASE_URL}/seller/profile`, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  async updateProfile(profile: Partial<SellerProfile>): Promise<SellerProfile> {
    const response = await axios.patch(`${API_BASE_URL}/seller/profile`, profile, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  // Business Setup
  async updateSellerProfile(profile: Partial<SellerProfile>): Promise<{success: boolean; seller: SellerProfile; message?: string}> {
    const response = await axios.patch(`${API_BASE_URL}/seller/business-setup`, profile, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  // Analytics
  async getRevenueAnalytics(timeframe: 'day' | 'week' | 'month' | 'year') {
    const response = await axios.get(`${API_BASE_URL}/seller/analytics/revenue`, {
      headers: this.getAuthHeaders(),
      params: {timeframe},
    });
    return response.data;
  }

  async getOrderAnalytics(timeframe: 'day' | 'week' | 'month' | 'year') {
    const response = await axios.get(`${API_BASE_URL}/seller/analytics/orders`, {
      headers: this.getAuthHeaders(),
      params: {timeframe},
    });
    return response.data;
  }

  // Inventory Management
  async getInventory(): Promise<any[]> {
    const response = await axios.get(`${API_BASE_URL}/seller/inventory`, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  async getInventoryAlerts(): Promise<any[]> {
    const response = await axios.get(`${API_BASE_URL}/seller/inventory/alerts`, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  async getStockAlerts(): Promise<any[]> {
    const response = await axios.get(`${API_BASE_URL}/seller/inventory/alerts`, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  async updateStock(productId: string, quantity: number, type: string, reason: string): Promise<any> {
    const response = await axios.post(`${API_BASE_URL}/seller/inventory/update-stock`, {
      productId,
      quantity,
      type,
      reason,
    }, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  async getInventoryStats(): Promise<any> {
    const response = await axios.get(`${API_BASE_URL}/seller/inventory/stats`, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  async getStockMovements(productId?: string): Promise<any[]> {
    const url = productId 
      ? `${API_BASE_URL}/seller/inventory/movements/${productId}`
      : `${API_BASE_URL}/seller/inventory/movements`;
    
    const response = await axios.get(url, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }

  // Notifications
  async updateSellerFCMToken(sellerId: string, fcmToken: string) {
    const response = await axios.patch(
      `${API_BASE_URL}/seller/fcm-token`,
      {sellerId, fcmToken},
      {headers: this.getAuthHeaders()}
    );
    return response.data;
  }

  async updateFCMToken(fcmToken: string) {
    const response = await axios.patch(
      `${API_BASE_URL}/seller/fcm-token`,
      {fcmToken},
      {headers: this.getAuthHeaders()}
    );
    return response.data;
  }

  async getOrderById(orderId: string): Promise<Order> {
    const response = await axios.get(`${API_BASE_URL}/seller/orders/${orderId}`, {
      headers: this.getAuthHeaders(),
    });
    return response.data;
  }
}

export const apiService = new ApiService();
