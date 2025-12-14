
import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/hooks/useProfile';

interface OptimizedStats {
  totalUsers: number;
  totalCourses: number;
  activeAssignments: number;
  totalInstructors: number;
  enrolledCourses: number;
  inProgressCourses: number;
  completedCourses: number;
  instructorCourses: number;
  instructorStudents: number;
  publishedCourses: number;
  loading: boolean;
}

// Extended cache duration for better performance
const CACHE_DURATION = 300000; // 5 minutes instead of 30 seconds

// Separate cache per user role to avoid conflicts
const userCaches = new Map<string, {
  data: OptimizedStats;
  timestamp: number;
}>();

export const useOptimizedStats = () => {
  const { isAuthenticated } = useAuth();
  const { profile } = useProfile();
  const [stats, setStats] = useState<OptimizedStats>({
    totalUsers: 0,
    totalCourses: 0,
    activeAssignments: 0,
    totalInstructors: 0,
    enrolledCourses: 0,
    inProgressCourses: 0,
    completedCourses: 0,
    instructorCourses: 0,
    instructorStudents: 0,
    publishedCourses: 0,
    loading: true,
  });

  const getCacheKey = useMemo(() => {
    return profile ? `${profile.id}-${profile.role}` : null;
  }, [profile?.id, profile?.role]);

  const fetchStatsParallel = useCallback(async () => {
    if (!isAuthenticated || !profile || !getCacheKey) {
      setStats(prev => ({ ...prev, loading: false }));
      return;
    }

    // Check cache first
    const cached = userCaches.get(getCacheKey);
    const now = Date.now();
    
    if (cached && (now - cached.timestamp) < CACHE_DURATION) {
      console.log('📊 Using cached optimized stats for', profile.role);
      setStats(cached.data);
      return;
    }

    try {
      console.log('📊 Fetching optimized parallel stats for role:', profile.role);
      setStats(prev => ({ ...prev, loading: true }));

      const newStats: OptimizedStats = {
        totalUsers: 0,
        totalCourses: 0,
        activeAssignments: 0,
        totalInstructors: 0,
        enrolledCourses: 0,
        inProgressCourses: 0,
        completedCourses: 0,
        instructorCourses: 0,
        instructorStudents: 0,
        publishedCourses: 0,
        loading: false,
      };

      if (profile.role === 'admin') {
        // Parallel queries for admin - all execute simultaneously
        const [usersResult, coursesResult, assignmentsResult, instructorsResult] = await Promise.all([
          supabase.from('profiles').select('id', { count: 'exact', head: true }),
          supabase.from('courses').select('id', { count: 'exact', head: true }),
          supabase.from('course_assignments').select('id', { count: 'exact', head: true }).eq('status', 'active'),
          supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'instructor')
        ]);

        newStats.totalUsers = usersResult.count || 0;
        newStats.totalCourses = coursesResult.count || 0;
        newStats.activeAssignments = assignmentsResult.count || 0;
        newStats.totalInstructors = instructorsResult.count || 0;
        
      } else if (profile.role === 'instructor') {
        console.log('📊 Fetching parallel instructor stats for user:', profile.id);
        
        // Optimized parallel queries for instructor
        const [instructorCoursesResult, publishedCoursesResult] = await Promise.all([
          supabase.from('courses').select('id', { count: 'exact', head: true }).eq('instructor_id', profile.id),
          supabase.from('courses').select('id', { count: 'exact', head: true }).eq('instructor_id', profile.id).eq('published', true)
        ]);
        
        newStats.instructorCourses = instructorCoursesResult.count || 0;
        newStats.publishedCourses = publishedCoursesResult.count || 0;
        
        // Single optimized query for unique students using SQL aggregation
        if (newStats.instructorCourses > 0) {
          const { count: uniqueStudents } = await supabase
            .from('course_assignments')
            .select('student_id', { count: 'exact', head: true })
            .in('course_id', 
              await supabase
                .from('courses')
                .select('id')
                .eq('instructor_id', profile.id)
                .then(result => result.data?.map(c => c.id) || [])
            );
          
          newStats.instructorStudents = uniqueStudents || 0;
        }
        
      } else if (profile.role === 'student') {
        // Parallel queries for student
        const [activeAssignmentsResult, completionsResult] = await Promise.all([
          supabase.from('course_assignments')
            .select('course_id', { count: 'exact', head: true })
            .eq('student_id', profile.id)
            .eq('status', 'active'),
          supabase.from('course_completions')
            .select('id', { count: 'exact', head: true })
            .eq('student_id', profile.id)
        ]);

        // Get all assignments for enrolled courses count
        const { data: allAssignments } = await supabase
          .from('course_assignments')
          .select('course_id')
          .eq('student_id', profile.id)
          .in('status', ['active', 'completed']);

        newStats.inProgressCourses = activeAssignmentsResult.count || 0;
        newStats.completedCourses = completionsResult.count || 0;
        newStats.enrolledCourses = new Set(allAssignments?.map(a => a.course_id) || []).size;
      }

      console.log('📊 Parallel stats calculated:', newStats);

      // Cache results with user-specific key
      userCaches.set(getCacheKey, {
        data: newStats,
        timestamp: now
      });
      
      setStats(newStats);
    } catch (error) {
      console.error('📊 Error fetching parallel stats:', error);
      setStats(prev => ({ ...prev, loading: false }));
    }
  }, [isAuthenticated, profile, getCacheKey]);

  // Immediate fetch when profile is available
  useEffect(() => {
    if (profile) {
      fetchStatsParallel();
    }
  }, [profile?.id, profile?.role, fetchStatsParallel]);

  const clearCache = useCallback(() => {
    if (getCacheKey) {
      userCaches.delete(getCacheKey);
    }
  }, [getCacheKey]);

  const clearAllCaches = useCallback(() => {
    userCaches.clear();
  }, []);

  return { 
    stats,
    refetch: fetchStatsParallel,
    clearCache,
    clearAllCaches,
    isCached: useMemo(() => {
      if (!getCacheKey) return false;
      const cached = userCaches.get(getCacheKey);
      return cached && (Date.now() - cached.timestamp) < CACHE_DURATION;
    }, [getCacheKey])
  };
};
