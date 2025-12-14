
import { useState } from 'react';
import type { Notification as LMSNotification } from '@/contexts/types';

export const useNotifications = () => {
  const [notifications, setNotifications] = useState<LMSNotification[]>([]);

  const addNotification = (notification: Omit<LMSNotification, 'id'>) => {
    const newNotification: LMSNotification = {
      ...notification,
      id: Date.now().toString(),
    };
    setNotifications(prev => [newNotification, ...prev]);
  };

  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id 
          ? { ...notification, read: true }
          : notification
      )
    );
  };

  // CORREGIDO: Esta función SOLO debe eliminar notificaciones, NO completaciones
  const deleteNotification = (id: string) => {
    console.log('🗑️ Eliminando SOLO notificación (NO afecta completaciones):', id);
    setNotifications(prev => prev.filter(n => n.id !== id));
    // NO llamar a hideCourseCompletion aquí - esa es una acción separada
  };

  const getUnreadCount = (userId: string) => {
    return notifications.filter(n => n.recipientId === userId && !n.read).length;
  };

  const getUserNotifications = (userId: string) => {
    return notifications.filter(n => n.recipientId === userId);
  };

  return {
    notifications,
    setNotifications,
    addNotification,
    markAsRead,
    deleteNotification,
    getUnreadCount,
    getUserNotifications,
  };
};
