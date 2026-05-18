import AsyncStorage from '@react-native-async-storage/async-storage';
import { Product } from '../types/product';
import { Transaction } from '../types/dashboard';

const AUTH_USER_KEY = '@auth_user';

export class StorageService {
  // Get current user ID directly from stored auth data
  private static async getCurrentUserId(): Promise<string> {
    try {
      const userData = await AsyncStorage.getItem(AUTH_USER_KEY);
      if (userData) {
        const user = JSON.parse(userData);
        return String(user.id || '0');
      }
      return '0';
    } catch {
      return '0';
    }
  }

  // Get user-specific storage keys
  private static async getKeys() {
    const userId = await this.getCurrentUserId();
    return {
      PRODUCTS: `@user_${userId}_products`,
      TRANSACTIONS: `@user_${userId}_transactions`,
      SETTINGS: `@user_${userId}_settings`,
    };
  }

  // Product Storage
  static async getProducts(): Promise<Product[]> {
    try {
      const keys = await this.getKeys();
      const data = await AsyncStorage.getItem(keys.PRODUCTS);
      console.log(`Loading products for key: ${keys.PRODUCTS}`);
      const products = data ? JSON.parse(data) : [];
      console.log(`Found ${products.length} products`);
      return products;
    } catch (error) {
      console.error('Error loading products:', error);
      return [];
    }
  }

  static async saveProducts(products: Product[]): Promise<void> {
    try {
      const keys = await this.getKeys();
      console.log(`Saving ${products.length} products for key: ${keys.PRODUCTS}`);
      await AsyncStorage.setItem(keys.PRODUCTS, JSON.stringify(products));
    } catch (error) {
      console.error('Error saving products:', error);
    }
  }

  static async addProduct(product: Product): Promise<Product[]> {
    const products = await this.getProducts();
    const updatedProducts = [product, ...products];
    await this.saveProducts(updatedProducts);
    return updatedProducts;
  }

  static async updateProduct(updatedProduct: Product): Promise<Product[]> {
    const products = await this.getProducts();
    const updatedProducts = products.map(p => 
      p.id === updatedProduct.id ? updatedProduct : p
    );
    await this.saveProducts(updatedProducts);
    return updatedProducts;
  }

  static async deleteProduct(productId: number): Promise<Product[]> {
    const products = await this.getProducts();
    const filteredProducts = products.filter(p => p.id !== productId);
    await this.saveProducts(filteredProducts);
    return filteredProducts;
  }

  // Transaction Storage
  static async getTransactions(): Promise<Transaction[]> {
    try {
      const keys = await this.getKeys();
      const data = await AsyncStorage.getItem(keys.TRANSACTIONS);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading transactions:', error);
      return [];
    }
  }

  static async saveTransactions(transactions: Transaction[]): Promise<void> {
    try {
      const keys = await this.getKeys();
      await AsyncStorage.setItem(keys.TRANSACTIONS, JSON.stringify(transactions));
    } catch (error) {
      console.error('Error saving transactions:', error);
    }
  }

  static async addTransaction(transaction: Transaction): Promise<Transaction[]> {
    const transactions = await this.getTransactions();
    const updatedTransactions = [transaction, ...transactions];
    await this.saveTransactions(updatedTransactions);
    return updatedTransactions;
  }

  // Clear current user data
  static async clearCurrentUserData(): Promise<void> {
    try {
      const keys = await this.getKeys();
      console.log(`Clearing data for keys:`, keys);
      await AsyncStorage.multiRemove([
        keys.PRODUCTS,
        keys.TRANSACTIONS,
        keys.SETTINGS,
      ]);
    } catch (error) {
      console.error('Error clearing user data:', error);
    }
  }

  // Clear ALL data (for debugging)
  static async clearAllData(): Promise<void> {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      const keysToRemove = allKeys.filter(key => 
        key.startsWith('@user_') || 
        key.startsWith('@auth_')
      );
      if (keysToRemove.length > 0) {
        await AsyncStorage.multiRemove(keysToRemove);
        console.log('Cleared all keys:', keysToRemove);
      }
    } catch (error) {
      console.error('Error clearing all data:', error);
    }
  }
}