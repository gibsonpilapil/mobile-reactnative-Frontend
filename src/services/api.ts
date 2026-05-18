// src/services/api.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/api';

// Use your computer's local IP for physical device, or 10.0.2.2 for Android emulator
const BASE_URL = API_BASE_URL; // Use config

interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: 'Admin' | 'Manager' | 'Cashier';
  status: 'Active' | 'Inactive';
  avatar: string | null;
  created_at: string;
  updated_at: string;
}

interface Product {
  id: number;
  name: string;
  category_id: number;
  quantity: number;
  unit_price: number;
  unit: string;
  max_stock: number | null;
  min_stock: number;
  status: 'high' | 'medium' | 'low' | 'out';
  created_at: string;
  updated_at: string;
  category?: Category;
}

interface Category {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

interface AuthResponse {
  user: User;
  token: string;
  message: string;
}

interface ApiResponse<T> {
  data: T;
  message?: string;
}

interface ApiWrappedResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

class ApiService {
  private token: string | null = null;

  // Get stored token
  async getToken(): Promise<string | null> {
    if (!this.token) {
      this.token = await AsyncStorage.getItem('auth_token');
    }
    return this.token;
  }

  // Set token after login
  async setToken(token: string): Promise<void> {
    this.token = token;
    await AsyncStorage.setItem('auth_token', token);
  }

  // Remove token on logout
  async removeToken(): Promise<void> {
    this.token = null;
    await AsyncStorage.removeItem('auth_token');
    await AsyncStorage.removeItem('user');
  }

  // Headers with auth
  async headers(): Promise<Record<string, string>> {
    const token = await this.getToken();
    return {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    };
  }

  // Generic request method
  async request<T>(
    endpoint: string,
    method: string = 'GET',
    data: any = null
  ): Promise<T> {
    try {
      const config: RequestInit = {
        method,
        headers: await this.headers(),
      };

      if (data) {
        config.body = JSON.stringify(data);
      }

      const response = await fetch(`${BASE_URL}${endpoint}`, config);
      const result: ApiWrappedResponse<T> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Something went wrong');
      }

      return result.data as T;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  // Auth endpoints
  async login(email: string, password: string): Promise<AuthResponse> {
    const data = await this.request<{ user: User; token: string; token_type: string }>('/login', 'POST', { 
      email, 
      password 
    });
    const response: AuthResponse = {
      user: data.user,
      token: data.token,
      message: 'Login successful',
    };
    if (response.token) {
      await this.setToken(response.token);
      await AsyncStorage.setItem('user', JSON.stringify(response.user));
    }
    return response;
  }

  async register(userData: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    phone?: string;
    role?: 'Admin' | 'Manager' | 'Cashier';
  }): Promise<AuthResponse> {
    const data = await this.request<{ user: User; token: string; token_type: string }>('/register', 'POST', userData);
    const response: AuthResponse = {
      user: data.user,
      token: data.token,
      message: 'Registration successful',
    };
    if (response.token) {
      await this.setToken(response.token);
      await AsyncStorage.setItem('user', JSON.stringify(response.user));
    }
    return response;
  }

  async logout(): Promise<void> {
    try {
      await this.request('/logout', 'POST');
    } finally {
      await this.removeToken();
    }
  }

  async getCurrentUser(): Promise<User> {
    return this.request<User>('/me', 'GET');
  }

  // Product endpoints
  async getProducts(): Promise<Product[]> {
    return this.request<Product[]>('/products', 'GET');
  }

  async getProduct(id: number): Promise<Product> {
    return this.request<Product>(`/products/${id}`, 'GET');
  }

  async createProduct(productData: {
    name: string;
    category_id: number;
    quantity: number;
    unit_price: number;
    unit?: string;
    max_stock?: number;
    min_stock?: number;
  }): Promise<Product> {
    return this.request<Product>('/products', 'POST', productData);
  }

  async updateProduct(id: number, productData: Partial<Product>): Promise<Product> {
    return this.request<Product>(`/products/${id}`, 'PUT', productData);
  }

  async deleteProduct(id: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/products/${id}`, 'DELETE');
  }

  async getLowStockProducts(): Promise<Product[]> {
    return this.request<Product[]>('/products/low-stock/alert', 'GET');
  }
}

export default new ApiService();
export type { User, Product, Category, AuthResponse };