import { AuthService } from './auth';
import { Product } from '../types/product';

export type { Product };

export class ProductService {
  static async getProducts(): Promise<Product[]> {
    return AuthService.apiRequest<Product[]>('/products', 'GET');
  }

  static async getProduct(id: number): Promise<Product> {
    return AuthService.apiRequest<Product>(`/products/${id}`, 'GET');
  }

  static async createProduct(data: any): Promise<Product> {
    return AuthService.apiRequest<Product>('/products', 'POST', data);
  }

  static async updateProduct(id: number, data: any): Promise<Product> {
    return AuthService.apiRequest<Product>(`/products/${id}`, 'PUT', data);
  }

  static async deleteProduct(id: number): Promise<{ message: string }> {
    return AuthService.apiRequest<{ message: string }>(`/products/${id}`, 'DELETE');
  }

  static async getLowStockProducts(): Promise<Product[]> {
    return AuthService.apiRequest<Product[]>('/products/low-stock', 'GET');
  }
}