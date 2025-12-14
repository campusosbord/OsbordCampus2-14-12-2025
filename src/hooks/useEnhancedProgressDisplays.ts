import { useCallback, useState, useEffect } from 'react';
import { Course, User } from '@/contexts/LMSContext';
import { useDashboardProgress } from '@/hooks/useDashboardProgress';
import { useUnifiedAssignments } from '@/hooks/useUnifiedAssignments';

/**
 * Enhanced hook for displaying accurate progress in dashboard and course lists
 * Uses Supabase data as the source of truth for completion status
 */
export const useEnhancedProgressDisplays = (currentUser: User | null) => {
  const dashboardProgress = useDashboardProgress(currentUser);
  const unifiedAssignments = useUnifiedAssignments();
  const [progressCache, setProgressCache] = useState<Record<string, {
    status: string;
    progressPercentage: number;
    isCompleted: boolean;
    grade: number;
    lastUpdated: number;
  }>>({});

  // Get enhanced course status that properly handles completion after expiration
  const getEnhancedCourseStatus = useCallback(async (courseId: string) => {
    if (!currentUser || currentUser.role !== 'student') {
      return { status: 'not_started', progressPercentage: 0, isCompleted: false, grade: 0 };
    }

    try {
      // Check cache first (valid for 30 seconds)
      const cached = progressCache[courseId];
      const now = Date.now();
      if (cached && (now - cached.lastUpdated) < 30000) {
        return cached;
      }

      console.log('🎯 Getting enhanced status for course:', courseId);

      // Get progress from Supabase (source of truth)
      const progress = await dashboardProgress.getCourseProgress(courseId);
      
      // Check assignment status
      const assignmentStatus = unifiedAssignments.getAssignmentStatus(courseId, currentUser.id);
      
      let status = 'not_started';
      let progressPercentage = 0;
      let isCompleted = false;
      let grade = 0;

      if (progress) {
        isCompleted = progress.hasCompletion;
        grade = progress.completionGrade;
        progressPercentage = progress.progressPercentage;

        if (isCompleted) {
          // Course is completed - this overrides assignment status
          status = 'completed';
        } else {
          // Use assignment status for non-completed courses
          switch (assignmentStatus) {
            case 'expired':
              status = 'expired';
              break;
            case 'expiring_soon':
              status = 'expiring_soon';
              break;
            case 'in_progress':
              status = 'in_progress';
              break;
            default:
              status = progressPercentage > 0 ? 'in_progress' : 'not_started';
          }
        }
      } else {
        // No progress data, use assignment status
        status = assignmentStatus;
      }

      const result = {
        status,
        progressPercentage,
        isCompleted,
        grade,
        lastUpdated: now
      };

      // Update cache
      setProgressCache(prev => ({
        ...prev,
        [courseId]: result
      }));

      console.log('✅ Enhanced status calculated:', { courseId, status, isCompleted, grade });
      return result;

    } catch (error) {
      console.error('❌ Error getting enhanced course status:', error);
      return { status: 'not_started', progressPercentage: 0, isCompleted: false, grade: 0 };
    }
  }, [currentUser, dashboardProgress, unifiedAssignments, progressCache]);

  // Get status for multiple courses efficiently
  const getMultipleCourseStatuses = useCallback(async (courseIds: string[]) => {
    if (!currentUser || currentUser.role !== 'student') {
      return {};
    }

    try {
      console.log('📊 Getting enhanced statuses for multiple courses:', courseIds.length);
      
      // Get progress for all courses
      const allProgress = await dashboardProgress.getMultipleCourseProgress(courseIds);
      
      const results: Record<string, any> = {};
      
      for (const courseId of courseIds) {
        const progress = allProgress[courseId];
        const assignmentStatus = unifiedAssignments.getAssignmentStatus(courseId, currentUser.id);
        
        let status = 'not_started';
        let progressPercentage = 0;
        let isCompleted = false;
        let grade = 0;

        if (progress) {
          isCompleted = progress.hasCompletion;
          grade = progress.completionGrade;
          progressPercentage = progress.progressPercentage;

          if (isCompleted) {
            status = 'completed';
          } else {
            switch (assignmentStatus) {
              case 'expired':
                status = 'expired';
                break;
              case 'expiring_soon':
                status = 'expiring_soon';
                break;
              case 'in_progress':
                status = 'in_progress';
                break;
              default:
                status = progressPercentage > 0 ? 'in_progress' : 'not_started';
            }
          }
        } else {
          status = assignmentStatus;
        }

        results[courseId] = {
          status,
          progressPercentage,
          isCompleted,
          grade,
          lastUpdated: Date.now()
        };
      }

      // Update cache with all results
      setProgressCache(prev => ({
        ...prev,
        ...results
      }));

      return results;
    } catch (error) {
      console.error('❌ Error getting multiple course statuses:', error);
      return {};
    }
  }, [currentUser, dashboardProgress, unifiedAssignments]);

  // Clear cache when user changes
  useEffect(() => {
    setProgressCache({});
  }, [currentUser?.id]);

  // Refresh status for a specific course
  const refreshCourseStatus = useCallback(async (courseId: string) => {
    // Remove from cache to force refresh
    setProgressCache(prev => {
      const newCache = { ...prev };
      delete newCache[courseId];
      return newCache;
    });

    // Get fresh status
    return await getEnhancedCourseStatus(courseId);
  }, [getEnhancedCourseStatus]);

  return {
    getEnhancedCourseStatus,
    getMultipleCourseStatuses,
    refreshCourseStatus,
    progressCache
  };
};