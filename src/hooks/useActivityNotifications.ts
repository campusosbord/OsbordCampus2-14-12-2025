
import { useState, useMemo } from 'react';
import { Notification } from '@/contexts/types';

export const useActivityNotifications = (notifications: Notification[]) => {
  const [hiddenNotifications, setHiddenNotifications] = useState<string[]>([]);

  // Filter notifications to show only assignment_created type that aren't hidden
  const activityNotifications = useMemo(() => {
    return notifications
      .filter(n => 
        n.type === 'assignment_created' && 
        !n.hidden && 
        !hiddenNotifications.includes(n.id)
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
  }, [notifications, hiddenNotifications]);

  const hideNotification = (notificationId: string) => {
    setHiddenNotifications(prev => [...prev, notificationId]);
  };

  const hideMultipleNotifications = (notificationIds: string[]) => {
    setHiddenNotifications(prev => [...prev, ...notificationIds]);
  };

  return {
    activityNotifications,
    hideNotification,
    hideMultipleNotifications,
    hiddenNotifications
  };
};
