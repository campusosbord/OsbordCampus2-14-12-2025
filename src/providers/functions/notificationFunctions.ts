
import type { Notification as LMSNotification } from '@/contexts/types';

export const createNotificationFunctions = (
  notifications: LMSNotification[],
  notificationOperations?: {
    markAsRead: (id: string) => Promise<void>;
    hideNotification: (id: string) => Promise<void>;
    addNotification: (notification: any) => Promise<any>;
    getUserNotifications: (userId: string) => LMSNotification[];
    getUnreadCount: (userId: string) => number;
  }
) => {
  const addNotification = async (notification: Omit<LMSNotification, 'id'>) => {
    if (notificationOperations?.addNotification) {
      return await notificationOperations.addNotification(notification);
    }
    // Fallback: just return the notification with an ID for compatibility
    return {
      ...notification,
      id: Date.now().toString()
    };
  };

  const markNotificationAsRead = async (id: string) => {
    if (notificationOperations?.markAsRead) {
      await notificationOperations.markAsRead(id);
    }
  };

  const deleteNotification = async (id: string) => {
    if (notificationOperations?.hideNotification) {
      await notificationOperations.hideNotification(id);
    }
  };

  const getUserNotifications = (userId: string) => {
    if (notificationOperations?.getUserNotifications) {
      return notificationOperations.getUserNotifications(userId);
    }
    return notifications.filter(notif => notif.recipientId === userId);
  };

  const getUnreadNotificationsCount = (userId: string) => {
    if (notificationOperations?.getUnreadCount) {
      return notificationOperations.getUnreadCount(userId);
    }
    return notifications.filter(notif => notif.recipientId === userId && !notif.read).length;
  };

  return {
    addNotification,
    markNotificationAsRead,
    deleteNotification,
    getUserNotifications,
    getUnreadNotificationsCount,
  };
};
