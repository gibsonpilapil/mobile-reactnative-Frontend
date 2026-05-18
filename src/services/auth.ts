import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, LoginCredentials, RegisterData } from '../types/user';
import { StorageService } from './storage';
import { API_BASE_URL, ENDPOINTS } from '../config/api';


const AUTH_KEYS = {
  USER: '@auth_user',
  TOKEN: '@auth_token',
  IS_LOGGED_IN: '@auth_is_logged_in',
} as const;

interface ApiWrappedResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

export class AuthService {
  // Login
  static async login(credentials: LoginCredentials): Promise<{ user: User; token: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}${ENDPOINTS.LOGIN}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      const result: ApiWrappedResponse<{ user: User; token: string; token_type: string }> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Invalid email or password');
      }

      const { user, token } = result.data!;

      // Check if this is a different user than before
      const previousUser = await this.getCurrentUser();
      if (previousUser && previousUser.id !== user.id) {
        const { StorageService } = require('./storage');
        await StorageService.clearCurrentUserData();
      }

      // Save to storage
      await AsyncStorage.setItem(AUTH_KEYS.USER, JSON.stringify(user));
      await AsyncStorage.setItem(AUTH_KEYS.TOKEN, token);
      await AsyncStorage.setItem(AUTH_KEYS.IS_LOGGED_IN, 'true');

      return { user, token };
    } catch (error: any) {
      console.error('Login error:', error);
      throw new Error(error.message || 'Network error. Please check your connection.');
    }
  }

  // Register (note: backend does not have register endpoint yet — will fail gracefully)
  static async register(data: RegisterData): Promise<{ user: User; token: string }> {
    try {
      const apiData = {
        name: data.name,
        email: data.email,
        password: data.password,
        password_confirmation: data.password_confirmation,
        phone: data.phone || null,
        role: data.role || 'Staff',
      };

      const response = await fetch(`${API_BASE_URL}${ENDPOINTS.REGISTER}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(apiData),
      });

      const result: ApiWrappedResponse<{ user: User; token: string; token_type: string }> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Registration failed');
      }

      const { user, token } = result.data!;

      // Save to storage
      await AsyncStorage.setItem(AUTH_KEYS.USER, JSON.stringify(user));
      await AsyncStorage.setItem(AUTH_KEYS.TOKEN, token);
      await AsyncStorage.setItem(AUTH_KEYS.IS_LOGGED_IN, 'true');

      return { user, token };
    } catch (error: any) {
      console.error('Registration error:', error);
      throw new Error(error.message || 'Network error. Please check your connection.');
    }
  }

  // Logout
  static async logout(): Promise<void> {
    try {
      const token = await AsyncStorage.getItem(AUTH_KEYS.TOKEN);
      
      // Call backend logout
      if (token) {
        await fetch(`${API_BASE_URL}${ENDPOINTS.LOGOUT}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear user-specific data from storage
      await StorageService.clearCurrentUserData();
      
      // Clear auth data
      await AsyncStorage.multiRemove([
        AUTH_KEYS.USER,
        AUTH_KEYS.TOKEN,
        AUTH_KEYS.IS_LOGGED_IN,
      ]);
    }
  }

  // Check if logged in
  static async isLoggedIn(): Promise<boolean> {
    const value = await AsyncStorage.getItem(AUTH_KEYS.IS_LOGGED_IN);
    const token = await AsyncStorage.getItem(AUTH_KEYS.TOKEN);
    return value === 'true' && token !== null;
  }

  // Get current user
  static async getCurrentUser(): Promise<User | null> {
    const userData = await AsyncStorage.getItem(AUTH_KEYS.USER);
    return userData ? JSON.parse(userData) : null;
  }

  // Get auth token
  static async getToken(): Promise<string | null> {
    return await AsyncStorage.getItem(AUTH_KEYS.TOKEN);
  }

  // Get auth headers (for other API calls)
  static async getAuthHeaders(): Promise<Record<string, string>> {
    const token = await this.getToken();
    return {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    };
  }

  // Generic API request helper - unwraps backend { success, data } response
  static async apiRequest<T>(
    endpoint: string,
    method: string = 'GET',
    body: any = null
  ): Promise<T> {
    try {
      const headers = await this.getAuthHeaders();
      const config: RequestInit = {
        method,
        headers,
      };

      if (body) {
        config.body = JSON.stringify(body);
      }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Request failed');
      }

      // Backend wraps everything in { success: true, data: <actual_data> }
      return result.data as T;
    } catch (error: any) {
      console.error('API request error:', error);
      throw new Error(error.message || 'Network error');
    }
  }
}