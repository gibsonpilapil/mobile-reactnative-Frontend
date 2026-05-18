export interface Product {
  id: number;
  name: string;
  category: string;
  category_id?: number;
  quantity: number;
  unit: string;
  unit_price: number;
  max_stock: number;
  min_stock: number;
  description?: string;
  status?: 'high' | 'medium' | 'low' | 'out';
  created_at: string;
  updated_at?: string;
}

export interface ProductFormData {
  name: string;
  category: string;
  quantity: string;
  unit: string;
  unit_price: string;
  max_stock: string;
  min_stock: string;
  description: string;
}

export interface ProductFormErrors {
  [key: string]: string | undefined;
}

export type CRUDMode = 'create' | 'edit' | 'view';

export interface ProductsCRUDProps {
  visible: boolean;
  mode: CRUDMode;
  product: Product | null;
  onClose: () => void;
  onSave: (product: Product) => void;
}

export const CATEGORIES: string[] = [
  'Beverages',
  'Snacks',
  'Meals',
  'Desserts',
  'Supplies',
  'Others',
];

export const UNITS: string[] = [
  'pcs',
  'kg',
  'g',
  'liters',
  'ml',
  'packs',
  'boxes',
  'bottles',
  'cans',
  'slices',
];

export const ITEMS_PER_PAGE = 10;