
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { User, Course } from "@/contexts/LMSContext";
import { useSupabaseLessonProgress } from "@/hooks/supabase/useSupabaseLessonProgress";
import { useExamProgress } from "@/hooks/useExamProgress";
import { useProgressSync } from "@/hooks/useProgressSync";
import { useOptimizedReadMode } from "@/hooks/useOptimizedReadMode";

export const useCourseProgress = (course: Course | undefined, currentUser: User | null, isCompleted = false, courseGrade = 0) => {
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { markLessonComplete: markLessonCompleteSupabase, getLessonProgress } = useSupabaseLessonProgress();
  const { completedExams, getCompletedExams, loading: examLoading } = useExamProgress();
  const { syncOnCourseEntry, isSyncing: restorationLoading } = useProgressSync();
  
  // OPTIMIZED: Read mode with better intervals
  const { readModeState, getOptimizedIntervals } = useOptimizedReadMode({
    isCourseCompleted: isCompleted,
    courseGrade,
    assignmentExpired: false,
    userId: currentUser?.id,
    courseId: course?.id
  });
  
  // STABLE: Refs to prevent infinite loops
  const completedLessonsRef = useRef<string[]>([]);
  const syncInProgressRef = useRef(false);
  const lastSyncRef = useRef<number>(0);
  const stableCurrentUserId = useRef(currentUser?.id);
  const stableCourseId = useRef(course?.id);

  // STABLE: Update refs without causing re-renders
  useEffect(() => {
    completedLessonsRef.current = completedLessons;
    stableCurrentUserId.current = currentUser?.id;
    stableCourseId.current = course?.id;
  }, [completedLessons, currentUser?.id, course?.id]);

  // OPTIMIZED: Stable sync function with much better debouncing
  const syncFromSupabase = useCallback(async () => {
    const userId = stableCurrentUserId.current;
    const courseId = stableCourseId.current;
    
    if (!userId || !courseId) {
      setCompletedLessons([]);
      setIsLoading(false);
      return { success: false, data: [] };
    }

    // ENHANCED DEBOUNCING: 2 minutes for read mode, 30 seconds for active
    const now = Date.now();
    const intervals = getOptimizedIntervals();
    const debounceTime = readModeState.shouldReducePolling ? 120000 : 30000;
    
    if (now - lastSyncRef.current < debounceTime) {
      return { success: false, data: completedLessonsRef.current };
    }

    if (syncInProgressRef.current) {
      return { success: false, data: completedLessonsRef.current };
    }

    try {
      syncInProgressRef.current = true;
      lastSyncRef.current = now;
      setIsLoading(true);
      setError(null);
      
      const result = await getLessonProgress(userId, courseId);
      
      if (result.success && result.data) {
        const supabaseCompletedLessons = result.data;
        
        // OPTIMIZED: Only update if there are actual changes
        const currentSorted = JSON.stringify([...completedLessonsRef.current].sort());
        const newSorted = JSON.stringify([...supabaseCompletedLessons].sort());
        
        if (currentSorted !== newSorted) {
          setCompletedLessons(supabaseCompletedLessons);
        }
        
        return { success: true, data: supabaseCompletedLessons };
      } else {
        setError(result.error || 'Error al obtener progreso de lecciones');
        return { success: false, data: completedLessonsRef.current };
      }
    } catch (error) {
      console.error('❌ Error syncing lesson progress:', error);
      setError('Error inesperado al sincronizar progreso');
      return { success: false, data: completedLessonsRef.current };
    } finally {
      setIsLoading(false);
      syncInProgressRef.current = false;
    }
  }, [getLessonProgress, readModeState.shouldReducePolling, getOptimizedIntervals]);

  // OPTIMIZED: Exam progress refresh
  const refreshExamProgress = useCallback(async () => {
    const userId = stableCurrentUserId.current;
    const courseId = stableCourseId.current;
    
    if (!userId || !courseId) {
      return { success: false, data: [] };
    }

    try {
      const result = await getCompletedExams(userId, courseId);
      return result;
    } catch (error) {
      console.error('❌ Error refreshing exam progress:', error);
      return { success: false, data: [], error };
    }
  }, [getCompletedExams]);

  // OPTIMIZED: Initialize progress with silent operations
  useEffect(() => {
    if (currentUser?.id && course?.id) {
      const initializeProgress = async () => {
        try {
          // SILENT RESTORATION: Non-blocking background operation
          Promise.resolve().then(() => {
            syncOnCourseEntry(currentUser.id, course.id);
          });
          
          // SILENT SYNC: Load data without blocking UI
          await syncFromSupabase();
          
          // SILENT EXAM SYNC: Background operation
          Promise.resolve().then(() => {
            getCompletedExams(currentUser.id, course.id);
          });
          
        } catch (error) {
          console.error('❌ Error inicializando progreso:', error);
          // FALLBACK: Try normal sync
          await syncFromSupabase();
          Promise.resolve().then(() => {
            getCompletedExams(currentUser.id, course.id);
          });
        }
      };
      
      initializeProgress();
    }
  }, [currentUser?.id, course?.id]); // STABLE: Minimal dependencies

  // OPTIMIZED: Silent lesson completion
  const markLessonComplete = useCallback(async (lessonId: string) => {
    if (!lessonId || completedLessonsRef.current.includes(lessonId)) {
      return false;
    }

    if (!currentUser || !course) {
      setError('Usuario o curso no disponible');
      return false;
    }

    try {
      const result = await markLessonCompleteSupabase(lessonId);
      
      if (result.success) {
        // OPTIMIZED: Optimistic update
        const newCompleted = [...completedLessonsRef.current, lessonId];
        setCompletedLessons(newCompleted);
        
        // SILENT RE-SYNC: Much longer delay in read mode
        const resyncDelay = readModeState.shouldReducePolling ? 30000 : 5000;
        setTimeout(() => {
          Promise.resolve().then(() => {
            syncFromSupabase();
          });
        }, resyncDelay);
        
        return true;
      } else {
        setError(result.error || 'Error al guardar progreso de lección');
        return false;
      }
    } catch (error) {
      console.error('❌ Error in markLessonComplete:', error);
      setError('Error inesperado al marcar lección como completada');
      return false;
    }
  }, [markLessonCompleteSupabase, syncFromSupabase, currentUser, course, readModeState.shouldReducePolling]);

  // STABLE: Memoized progress calculation
  const progress = useMemo(() => {
    if (!course || !course.modules) {
      return { 
        totalItems: 0, 
        completedCount: 0, 
        progressPercentage: 0, 
        totalLessons: 0, 
        totalExams: 0 
      };
    }

    const totalLessons = course.modules.reduce((total, module) => total + (module.lessons?.length || 0), 0);
    const totalExams = course.modules.reduce((total, module) => total + (module.exams?.length || 0), 0);
    
    const completedLessonsCount = completedLessons.length;
    const completedExamsCount = completedExams.length;
    
    // OPTIMIZED: Progress calculation
    let totalItems = 0;
    let completedCount = 0;
    let progressPercentage = 0;
    
    if (totalLessons > 0 && totalExams > 0) {
      totalItems = totalLessons + totalExams;
      completedCount = completedLessonsCount + completedExamsCount;
      progressPercentage = totalItems > 0 ? Math.round((completedCount / totalItems) * 100) : 0;
    } else if (totalLessons > 0) {
      totalItems = totalLessons;
      completedCount = completedLessonsCount;
      progressPercentage = totalLessons > 0 ? Math.round((completedLessonsCount / totalLessons) * 100) : 0;
    } else if (totalExams > 0) {
      totalItems = totalExams;
      completedCount = completedExamsCount;
      progressPercentage = totalExams > 0 ? Math.round((completedExamsCount / totalExams) * 100) : 0;
    }

    return {
      totalItems,
      completedCount,
      progressPercentage,
      totalLessons,
      totalExams
    };
  }, [course, completedLessons, completedExams]);

  return {
    completedLessons,
    completedExams,
    markLessonComplete,
    totalLessons: progress.totalLessons,
    totalExams: progress.totalExams,
    completedCount: progress.completedCount,
    progressPercentage: progress.progressPercentage,
    totalItems: progress.totalItems,
    isLoading: isLoading || examLoading || restorationLoading,
    error,
    syncFromSupabase,
    getCompletedExams,
    refreshExamProgress
  };
};
