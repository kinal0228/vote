// Real-time notification system
import { addNotification, getNotifications, markNotificationAsRead } from './database-api';

export interface NotificationData {
  id: string;
  type: 'payment' | 'verification' | 'system' | 'warning' | 'success';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  actionUrl?: string;
  metadata?: any;
}

class NotificationManager {
  private listeners: ((notifications: NotificationData[]) => void)[] = [];
  private notifications: NotificationData[] = [];
  private pollInterval: NodeJS.Timeout | null = null;
  private isPolling = false;

  constructor() {
    this.startPolling();
  }

  // Subscribe to notification updates
  subscribe(listener: (notifications: NotificationData[]) => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  // Start polling for new notifications
  private startPolling() {
    if (this.isPolling) return;
    
    this.isPolling = true;
    this.pollInterval = setInterval(async () => {
      try {
        await this.refreshNotifications();
      } catch (error) {
        console.error('Error polling notifications:', error);
      }
    }, 5000); // Poll every 5 seconds
  }

  // Stop polling
  stopPolling() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    this.isPolling = false;
  }

  // Refresh notifications from database
  async refreshNotifications() {
    try {
      const dbNotifications = await getNotifications();
      this.notifications = dbNotifications.map(n => ({
        id: n.id,
        type: n.type as any,
        title: this.getNotificationTitle(n.type),
        message: n.message,
        timestamp: new Date(n.created_at),
        read: n.read,
        priority: this.getNotificationPriority(n.type),
        actionUrl: this.getActionUrl(n.type),
        metadata: { paymentId: n.payment_id }
      }));
      
      this.notifyListeners();
    } catch (error) {
      console.error('Error refreshing notifications:', error);
    }
  }

  // Get all notifications
  getNotifications(): NotificationData[] {
    return this.notifications;
  }

  // Get unread count
  getUnreadCount(): number {
    return this.notifications.filter(n => !n.read).length;
  }

  // Mark notification as read
  async markAsRead(notificationId: string) {
    try {
      await markNotificationAsRead(notificationId);
      const notification = this.notifications.find(n => n.id === notificationId);
      if (notification) {
        notification.read = true;
        this.notifyListeners();
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }

  // Mark all notifications as read
  async markAllAsRead() {
    try {
      const unreadNotifications = this.notifications.filter(n => !n.read);
      await Promise.all(unreadNotifications.map(n => markNotificationAsRead(n.id)));
      
      this.notifications.forEach(n => n.read = true);
      this.notifyListeners();
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  }

  // Create a new notification
  async createNotification(data: {
    type: 'payment' | 'verification' | 'system' | 'warning' | 'success';
    message: string;
    paymentId?: string;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    metadata?: any;
  }) {
    try {
      await addNotification({
        type: data.type === 'system' || data.type === 'warning' || data.type === 'success' ? 'payment' : data.type,
        payment_id: data.paymentId || '',
        message: data.message,
        read: false
      });
      
      await this.refreshNotifications();
    } catch (error) {
      console.error('Error creating notification:', error);
    }
  }

  // Notify all listeners
  private notifyListeners() {
    this.listeners.forEach(listener => listener([...this.notifications]));
  }

  // Get notification title based on type
  private getNotificationTitle(type: string): string {
    switch (type) {
      case 'payment':
        return 'New Payment Received';
      case 'verification':
        return 'Verification Required';
      case 'system':
        return 'System Notification';
      case 'warning':
        return 'Warning';
      case 'success':
        return 'Success';
      default:
        return 'Notification';
    }
  }

  // Get notification priority based on type
  private getNotificationPriority(type: string): 'low' | 'medium' | 'high' | 'urgent' {
    switch (type) {
      case 'payment':
        return 'high';
      case 'verification':
        return 'medium';
      case 'system':
        return 'low';
      case 'warning':
        return 'high';
      case 'success':
        return 'low';
      default:
        return 'medium';
    }
  }

  // Get action URL based on type
  private getActionUrl(type: string): string | undefined {
    switch (type) {
      case 'payment':
      case 'verification':
        return '/admin?tab=payments';
      default:
        return undefined;
    }
  }

  // Get notifications by type
  getNotificationsByType(type: string): NotificationData[] {
    return this.notifications.filter(n => n.type === type);
  }

  // Get high priority notifications
  getHighPriorityNotifications(): NotificationData[] {
    return this.notifications.filter(n => 
      n.priority === 'high' || n.priority === 'urgent'
    );
  }

  // Clear all notifications
  async clearAll() {
    try {
      // This would require a new API endpoint to clear all notifications
      this.notifications = [];
      this.notifyListeners();
    } catch (error) {
      console.error('Error clearing notifications:', error);
    }
  }
}

// Create singleton instance
export const notificationManager = new NotificationManager();

// React hook for notifications
export function useNotifications() {
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const unsubscribe = notificationManager.subscribe((newNotifications) => {
      setNotifications(newNotifications);
      setUnreadCount(notificationManager.getUnreadCount());
    });

    // Initial load
    setNotifications(notificationManager.getNotifications());
    setUnreadCount(notificationManager.getUnreadCount());

    return unsubscribe;
  }, []);

  return {
    notifications,
    unreadCount,
    markAsRead: (id: string) => notificationManager.markAsRead(id),
    markAllAsRead: () => notificationManager.markAllAsRead(),
    createNotification: (data: any) => notificationManager.createNotification(data),
    getNotificationsByType: (type: string) => notificationManager.getNotificationsByType(type),
    getHighPriorityNotifications: () => notificationManager.getHighPriorityNotifications()
  };
}

// Utility functions for creating specific notification types
export const NotificationUtils = {
  // Payment notifications
  createPaymentNotification: (payment: any) => {
    return notificationManager.createNotification({
      type: 'payment',
      message: `New payment of $${payment.amount_usd} received for ${payment.candidate_name}`,
      paymentId: payment.id,
      priority: 'high'
    });
  },

  // Verification notifications
  createVerificationNotification: (payment: any) => {
    return notificationManager.createNotification({
      type: 'verification',
      message: `Verification code ${payment.verification_code} provided for payment by ${payment.voter_email || payment.voter_phone}`,
      paymentId: payment.id,
      priority: 'medium'
    });
  },

  // System notifications
  createSystemNotification: (message: string, priority: 'low' | 'medium' | 'high' | 'urgent' = 'low') => {
    return notificationManager.createNotification({
      type: 'system',
      message,
      priority
    });
  },

  // Warning notifications
  createWarningNotification: (message: string) => {
    return notificationManager.createNotification({
      type: 'warning',
      message,
      priority: 'high'
    });
  },

  // Success notifications
  createSuccessNotification: (message: string) => {
    return notificationManager.createNotification({
      type: 'success',
      message,
      priority: 'low'
    });
  }
};

// Import React hooks
import { useState, useEffect } from 'react';



