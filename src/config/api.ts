// API Configuration
// Change this IP address when switching WiFi networks
// Find your IP using: ipconfig (Windows) or ifconfig (Mac/Linux)

export const API_BASE_URL = 'http://192.168.1.250:8000/api';

// API Endpoints
export const ENDPOINTS = {
  // Auth
  LOGIN: '/login',
  REGISTER: '/register',
  LOGOUT: '/logout',
  ME: '/me',
  
  // Dashboard
  DASHBOARD: '/dashboard',
  
  // Products
  PRODUCTS: '/products',
  PRODUCT_DETAIL: (id: number) => `/products/${id}`,
  LOW_STOCK: '/products/low-stock/alert',
  
  // Categories
  CATEGORIES: '/categories',
  
  // Transactions
  TRANSACTIONS: '/transactions',
  TRANSACTION_DETAIL: (id: number) => `/transactions/${id}`,
  
  // Reports
  REPORTS: '/reports',
  
  // User
  USER_PROFILE: '/user/profile',
  USER_PASSWORD: '/user/password',
  
  // Notifications
  NOTIFICATIONS: '/notifications',
  NOTIFICATIONS_COUNT: '/notifications/count',
};
