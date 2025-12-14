
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useSupabaseAssignments, SupabaseAssignment } from '@/hooks/supabase/useSupabaseAssignments';
import { useAssignmentExpiry } from '@/hooks/assignments/useAssignmentExpiry';
import { supabase } from '@/integrations/supabase/client';

export interface UnifiedAssignment {
  id: string;
  course_id: string;
  student_id: string;
  status: 'active' | 'completed' | 'cancelled' | 'expired';
  assigned_at: string;
  expires_at?: string;
  duration_amount?: number;
  duration_unit?: string;
  created_at: string;
  updated_at: string;
  course?: {
    id: string;
    title: string;
    instructor_id: string;
    instructor?: { name: string };
  };
  student?: {
    id: string;
    name: string;
    email: string;
  };
}

export const useUnifiedAssignments = () => {
  const { isAuthenticated } = useAuth();
  const { assignments: supabaseAssignments, loading, refetch, updateAssignment } = useSupabaseAssignments();
  const { isAssignmentExpired, isAssignmentExpiringSoon } = useAssignmentExpiry();
  const [lastSyncCheck, setLastSyncCheck] = useState<number>(0);

  // Function to sync assignment statuses with database
  const syncAssignmentStatuses = useCallback(async () => {
    if (!isAuthenticated) return;

    const now = Date.now();
    // Only sync every 60 seconds to avoid too many calls
    if (now - lastSyncCheck < 60000) return;

    try {
      console.log('🔄 Syncing assignment statuses with database...');
      
      // Execute the sync function to update assignments based on course completions
      const { error } = await supabase.rpc('sync_assignment_statuses');
      
      if (error) {
        console.error('Error syncing assignment statuses:', error);
      } else {
        console.log('✅ Assignment statuses synced successfully');
        // Refresh the data after sync
        await refetch();
      }
      
      setLastSyncCheck(now);
    } catch (error) {
      console.error('Error syncing assignment statuses:', error);
    }
  }, [isAuthenticated, lastSyncCheck, refetch]);

  // Sync assignment statuses when loading and periodically
  useEffect(() => {
    if (!isAuthenticated) return;

    // Sync immediately when loading
    syncAssignmentStatuses();

    // Set up an interval to sync every 2 minutes
    const interval = setInterval(syncAssignmentStatuses, 120000);

    return () => clearInterval(interval);
  }, [isAuthenticated, syncAssignmentStatuses]);

  // Function to get assignment status with real-time verification
  const getAssignmentStatus = useCallback((courseId: string, studentId: string): 'not_started' | 'in_progress' | 'completed' | 'expired' | 'expiring_soon' => {
    const assignment = supabaseAssignments.find(a => 
      a.course_id === courseId && 
      a.student_id === studentId
    );

    if (!assignment) return 'not_started';

    // The database now handles status synchronization automatically
    // So we can trust the status from Supabase directly
    switch (assignment.status) {
      case 'completed':
        return 'completed';
      case 'expired':
        return 'expired';
      case 'cancelled':
        return 'not_started';
      case 'active':
        // For active assignments, check if they're expiring soon
        if (assignment.expires_at) {
          const localAssignment = {
            id: assignment.id,
            courseId: assignment.course_id,
            studentId: assignment.student_id,
            status: assignment.status,
            expiresAt: new Date(assignment.expires_at),
            assignedAt: new Date(assignment.assigned_at),
            courseName: assignment.course?.title || '',
            studentName: assignment.student?.name || '',
            duration: assignment.duration_amount,
            durationUnit: assignment.duration_unit
          };

          // Check if it's expiring soon (within 24 hours)
          if (isAssignmentExpiringSoon(localAssignment, 24)) {
            return 'expiring_soon';
          }
        }
        return 'in_progress';
      default:
        return 'not_started';
    }
  }, [supabaseAssignments, isAssignmentExpiringSoon]);

  // FIXED: Get days remaining for ALL assignments (including completed/expired for display purposes)
  const getDaysRemaining = useCallback((courseId: string, studentId: string): number | undefined => {
    const assignment = supabaseAssignments.find(a => 
      a.course_id === courseId && 
      a.student_id === studentId
    );

    // Return days info for any assignment that has an expiry date, regardless of status
    if (assignment?.expires_at) {
      const now = new Date();
      const expiry = new Date(assignment.expires_at);
      const timeDiff = expiry.getTime() - now.getTime();
      const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
      
      // For completed assignments, show 0 days remaining
      if (assignment.status === 'completed') {
        return 0;
      }
      
      // For expired assignments, show negative days or 0
      if (assignment.status === 'expired') {
        return Math.min(daysDiff, 0);
      }
      
      // For active assignments, show actual days remaining
      return daysDiff > 0 ? daysDiff : 0;
    }

    return undefined;
  }, [supabaseAssignments]);

  // FIXED: Get assignment date for ALL assignments (including completed/expired)
  const getAssignmentDate = useCallback((courseId: string, studentId: string): Date | undefined => {
    const assignment = supabaseAssignments.find(a => 
      a.course_id === courseId && 
      a.student_id === studentId
    );

    return assignment ? new Date(assignment.assigned_at) : undefined;
  }, [supabaseAssignments]);

  // Function to verify if assignment is expired (for UI display)
  const isAssignmentExpiredForUser = useCallback((courseId: string, studentId: string): boolean => {
    return getAssignmentStatus(courseId, studentId) === 'expired';
  }, [getAssignmentStatus]);

  // Function to verify if assignment is expiring soon (for UI display)
  const isAssignmentExpiringSoonForUser = useCallback((courseId: string, studentId: string, hoursThreshold: number = 24): boolean => {
    return getAssignmentStatus(courseId, studentId) === 'expiring_soon';
  }, [getAssignmentStatus]);

  return {
    assignments: supabaseAssignments,
    loading,
    getAssignmentStatus,
    getDaysRemaining,
    getAssignmentDate,
    isAssignmentExpired: isAssignmentExpiredForUser,
    isAssignmentExpiringSoon: isAssignmentExpiringSoonForUser,
    syncAssignmentStatuses,
    refetch
  };
};
