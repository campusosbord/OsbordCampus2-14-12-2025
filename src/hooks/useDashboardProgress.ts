
import { useState, useEffect, useCallback, useMemo } from 'react';
import { Course, User } from '@/contexts/LMSContext';
import { useProgressSync } from '@/hooks/useProgressSync';
import { useSupabaseCourseCompletions } from '@/hooks/supabase/useSupabaseCourseCompletions';

/**
 * Hook for calculating accurate progress for dashboard display
 * Prioritizes Supabase data over localStorage for consistency
 */
export const useDashboardProgress = (user: User | null) => {
  const [courseProgress, setCourseProgress] = useState<Record<string, {
    hasCompletion: boolean;
    completionGrade: number;
    progressPercentage: number;
    isExpired: boolean;
    lastUpdated: number;
  }>>({});

  const { getProgressSummary } = useProgressSync();
  const { completions, getCourseCompletion } = useSupabaseCourseCompletions();

  // Get progress for a specific course
  const getCourseProgress = useCallback(async (courseId: string) => {
    if (!user) return null;

    try {
      // Check if we have recent data
      const existing = courseProgress[courseId];
      const now = Date.now();
      
      if (existing && (now - existing.lastUpdated) < 30000) {
        return existing;
      }

      console.log('📊 Getting dashboard progress for course:', courseId);
      
      const summary = await getProgressSummary(user.id, courseId);
      
      if (summary.success && summary.data) {
        const data = summary.data as any;
        const progressData = {
          hasCompletion: data.hasCompletion || false,
          completionGrade: data.completionGrade || 0,
          progressPercentage: data.progressPercentage || 0,
          isExpired: false, // Will be determined by assignment logic
          lastUpdated: now
        };

        setCourseProgress(prev => ({
          ...prev,
          [courseId]: progressData
        }));

        return progressData;
      }

      return null;
    } catch (error) {
      console.error('❌ Error getting course progress:', error);
      return null;
    }
  }, [user, courseProgress, getProgressSummary]);

  // Get completion status for multiple courses efficiently
  const getMultipleCourseProgress = useCallback(async (courseIds: string[]) => {
    if (!user) return {};

    try {
      console.log('📊 Getting progress for multiple courses:', courseIds.length);
      
      const results: Record<string, any> = {};
      
      // Process each course using getProgressSummary for accurate data
      for (const courseId of courseIds) {
        const summary = await getProgressSummary(user.id, courseId);
        
        if (summary.success && summary.data) {
          const data = summary.data as any;
          
          // Use the actual data from getProgressSummary which includes live class logic
          results[courseId] = {
            hasCompletion: data.hasCompletion || false,
            completionGrade: data.completionGrade || 0,
            progressPercentage: data.progressPercentage || 0,
            isExpired: false,
            lastUpdated: Date.now()
          };
          
          console.log('📊 Course progress result:', {
            courseId,
            hasCompletion: data.hasCompletion,
            progressPercentage: data.progressPercentage,
            isLiveClassOnly: data.isLiveClassOnlyCourse
          });
        } else {
          // Fallback for courses without progress data
          results[courseId] = {
            hasCompletion: false,
            completionGrade: 0,
            progressPercentage: 0,
            isExpired: false,
            lastUpdated: Date.now()
          };
        }
      }

      // Update state with all results
      setCourseProgress(prev => ({
        ...prev,
        ...results
      }));

      return results;
    } catch (error) {
      console.error('❌ Error getting multiple course progress:', error);
      return {};
    }
  }, [user, getProgressSummary]);

  // Check if a course is completed (from Supabase)
  const isCourseCompleted = useCallback(async (courseId: string) => {
    if (!user) return false;

    try {
      const progress = await getCourseProgress(courseId);
      return progress?.hasCompletion || false;
    } catch (error) {
      console.error('❌ Error checking course completion:', error);
      return false;
    }
  }, [user, getCourseProgress]);

  // Get course completion grade
  const getCourseGrade = useCallback(async (courseId: string) => {
    if (!user) return 0;

    try {
      const progress = await getCourseProgress(courseId);
      return progress?.completionGrade || 0;
    } catch (error) {
      console.error('❌ Error getting course grade:', error);
      return 0;
    }
  }, [user, getCourseProgress]);

  // Refresh progress for a course
  const refreshCourseProgress = useCallback(async (courseId: string) => {
    if (!user) return;

    try {
      console.log('🔄 Refreshing progress for course:', courseId);
      
      // Remove cached data to force refresh
      setCourseProgress(prev => {
        const newProgress = { ...prev };
        delete newProgress[courseId];
        return newProgress;
      });

      // Get fresh data
      await getCourseProgress(courseId);
    } catch (error) {
      console.error('❌ Error refreshing course progress:', error);
    }
  }, [user, getCourseProgress]);

  // Clear progress cache
  const clearProgressCache = useCallback(() => {
    setCourseProgress({});
  }, []);

  return {
    getCourseProgress,
    getMultipleCourseProgress,
    isCourseCompleted,
    getCourseGrade,
    refreshCourseProgress,
    clearProgressCache,
    courseProgress: useMemo(() => courseProgress, [courseProgress])
  };
};
