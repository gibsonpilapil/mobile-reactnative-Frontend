import { AuthService } from './auth';

export interface Notification {
  id: string;
  type: 'low_stock' | 'stock_in' | 'stock_out';
  title: string;
  message: string;
  time: string;
  icon: string;
  priority: 'high' | 'medium' | 'low';
  product_id?: number;
  product_name?: string;
  quantity?: number;
  category?: string;
  created_at: string;
}

export class NotificationService {
  static async getNotifications(): Promise<{ count: number; notifications: Notification[] }> {
    try {
      const data = await AuthService.apiRequest<{ count: number; notifications: Notification[] }>('/notifications');
      return data;
    } catch (error) {
      console.error('Error fetching notifications:', error);
      return { count: 0, notifications: [] };
    }
  }

  static async getCount(): Promise<number> {
    try {
      const data = await AuthService.apiRequest<{ count: number; low_stock_count: number }>('/notifications/count');
      return data.count || 0;
    } catch (error) {
      console.error('Error fetching notification count:', error);
      return 0;
    }
  }

  static getNotificationColor(notification: Notification): string {
    if (notification.priority === 'high') return '#ef4444';
    if (notification.priority === 'medium') return '#f97316';
    return '#10b981';
  }
}