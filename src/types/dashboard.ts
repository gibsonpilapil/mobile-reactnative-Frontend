export interface DashboardData {
  totalItems: number;
  totalValue: number;
  lowStockItems: number;
  todayTransactions: number;
  stockStatus: StockStatus;
  categories: CategoryDistribution[];
  recentTransactions: Transaction[];
}

export interface StockStatus {
  in_stock: number;
  low_stock: number;
  out_of_stock: number;
}

export interface CategoryDistribution {
  name: string;
  count: number;
}

export interface Transaction {
  id: number;
  type: 'stock_in' | 'stock_out';
  product_id: number;
  product: {
    id: number;
    name: string;
    unit: string;
    unit_price?: number;
  };
  quantity: number;
  unit: string;
  notes: string;
  user?: {
    id?: number;
    name: string;
  };
  created_at: string;
}