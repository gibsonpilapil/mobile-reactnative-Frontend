import { AuthService } from './auth';

export interface Transaction {
  id: number;
  type: 'stock_in' | 'stock_out';
  product_id: number;
  quantity: number;
  unit: string;
  notes: string;
  created_at: string;
}

export class TransactionService {
  static async getTransactions(): Promise<Transaction[]> {
    return AuthService.apiRequest<Transaction[]>('/transactions', 'GET');
  }

  static async createTransaction(data: {
    product_id: number;
    type: 'stock_in' | 'stock_out';
    quantity: number;
    unit?: string;
    notes?: string;
  }): Promise<Transaction> {
    return AuthService.apiRequest<Transaction>('/transactions', 'POST', data);
  }

  static async getTransaction(id: number): Promise<Transaction> {
    return AuthService.apiRequest<Transaction>(`/transactions/${id}`, 'GET');
  }
}