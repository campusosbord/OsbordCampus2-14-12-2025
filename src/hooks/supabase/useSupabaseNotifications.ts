
import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface SupabaseNotification {
  id: string;
  title: string;
  message: string;
  type: 'course_completion' | 'assignment_created' | 'success' | 'warning' | 'info';
  recipientId: string;
  assignmentId?: string;
  courseCompletionId?: string;
  read: boolean;
  createdAt: Date;
}

export const useSupabaseNotifications = () => {
  const [notifications, setNotifications] = useState<SupabaseNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNotifications = useCallback(async (userId?: string) => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('📧 Fetching notifications for user:', userId);
      
      const { data, error: fetchError } = await supabase
        .from('notifications')
        .select('*')
        .eq('recipient_id', userId)
        .order('created_at', { ascending: false });

      if (fetchError) {
        console.error('❌ Error fetching notifications:', fetchError);
        setError(fetchError.message);
        return;
      }

      const mappedNotifications: SupabaseNotification[] = (data || []).map(notification => ({
        id: notification.id,
        title: notification.title,
        message: notification.message,
        type: notification.type,
        recipientId: notification.recipient_id,
        assignmentId: notification.assignment_id || undefined,
        courseCompletionId: notification.course_completion_id || undefined,
        read: notification.read || false,
        createdAt: new Date(notification.created_at)
      }));

      setNotifications(mappedNotifications);
      console.log('✅ Notifications fetched successfully:', mappedNotifications.length);
      
    } catch (error) {
      console.error('❌ Unexpected error fetching notifications:', error);
      setError('Error inesperado al obtener notificaciones');
    } finally {
      setLoading(false);
    }
  }, []);

  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      console.log('📧 Marking notification as read:', notificationId);
      
      const { error: updateError } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);

      if (updateError) {
        console.error('❌ Error marking notification as read:', updateError);
        return { success: false, error: updateError.message };
      }

      // Update local state
      setNotifications(prev => 
        prev.map(notification => 
          notification.id === notificationId 
            ? { ...notification, read: true }
            : notification
        )
      );

      console.log('✅ Notification marked as read successfully');
      return { success: true };
      
    } catch (error) {
      console.error('❌ Unexpected error marking notification as read:', error);
      return { success: false, error: 'Error inesperado' };
    }
  }, []);

  const markAllAsRead = useCallback(async (userId: string) => {
    try {
      console.log('📧 Marking all notifications as read for user:', userId);
      
      const { error: updateError } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('recipient_id', userId)
        .eq('read', false);

      if (updateError) {
        console.error('❌ Error marking all notifications as read:', updateError);
        return { success: false, error: updateError.message };
      }

      // Update local state
      setNotifications(prev => 
        prev.map(notification => ({ ...notification, read: true }))
      );

      console.log('✅ All notifications marked as read successfully');
      return { success: true };
      
    } catch (error) {
      console.error('❌ Unexpected error marking all notifications as read:', error);
      return { success: false, error: 'Error inesperado' };
    }
  }, []);

  const hideNotification = useCallback(async (notificationId: string) => {
    try {
      console.log('📧 Hiding notification:', notificationId);
      
      const { error: updateError } = await supabase
        .from('notifications')
        .update({ hidden: true })
        .eq('id', notificationId);

      if (updateError) {
        console.error('❌ Error hiding notification:', updateError);
        return { success: false, error: updateError.message };
      }

      // Remove from local state
      setNotifications(prev => 
        prev.filter(notification => notification.id !== notificationId)
      );

      console.log('✅ Notification hidden successfully');
      return { success: true };
      
    } catch (error) {
      console.error('❌ Unexpected error hiding notification:', error);
      return { success: false, error: 'Error inesperado' };
    }
  }, []);

  const addNotification = useCallback(async (notification: Omit<SupabaseNotification, 'id' | 'createdAt' | 'read'>) => {
    try {
      console.log('📧 Adding new notification:', notification);
      
      const { data, error: insertError } = await supabase
        .from('notifications')
        .insert({
          title: notification.title,
          message: notification.message,
          type: notification.type,
          recipient_id: notification.recipientId,
          assignment_id: notification.assignmentId,
          course_completion_id: notification.courseCompletionId,
          read: false,
          hidden: false
        })
        .select()
        .single();

      if (insertError) {
        console.error('❌ Error adding notification:', insertError);
        return { success: false, error: insertError.message };
      }

      const newNotification: SupabaseNotification = {
        id: data.id,
        title: data.title,
        message: data.message,
        type: data.type,
        recipientId: data.recipient_id,
        assignmentId: data.assignment_id || undefined,
        courseCompletionId: data.course_completion_id || undefined,
        read: data.read,
        createdAt: new Date(data.created_at)
      };

      // Add to local state
      setNotifications(prev => [newNotification, ...prev]);

      console.log('✅ Notification added successfully');
      return { success: true, data: newNotification };
      
    } catch (error) {
      console.error('❌ Unexpected error adding notification:', error);
      return { success: false, error: 'Error inesperado' };
    }
  }, []);

  const getUserNotifications = useCallback((userId: string) => {
    return notifications.filter(n => n.recipientId === userId);
  }, [notifications]);

  const getUnreadCount = useCallback((userId: string) => {
    return notifications.filter(n => n.recipientId === userId && !n.read).length;
  }, [notifications]);

  // Nueva función para reconectar notificaciones huérfanas por email
  const reconnectNotificationsByEmail = useCallback(async () => {
    try {
      console.log('📧 Starting notification reconciliation by email...');
      setLoading(true);
      
      const { data, error } = await supabase.rpc('reconnect_notifications_by_email');
      
      if (error) {
        console.error('❌ Error reconnecting notifications:', error);
        setError(error.message);
        return { success: false, error: error.message };
      }
      
      console.log('✅ Notification reconciliation completed:', data);
      return { success: true, data };
      
    } catch (error) {
      console.error('❌ Unexpected error during notification reconciliation:', error);
      setError('Error inesperado durante reconciliación');
      return { success: false, error: 'Error inesperado durante reconciliación' };
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    notifications,
    loading,
    error,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    hideNotification,
    addNotification,
    getUserNotifications,
    getUnreadCount,
    reconnectNotificationsByEmail
  };
};
