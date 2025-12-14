
import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export const useProgressSync = () => {
  const { user } = useAuth();
  const [isSyncing, setIsSyncing] = useState(false);
  const syncInProgressRef = useRef(false);
  const lastSyncRef = useRef<Record<string, number>>({});

  // OPTIMIZED: Better caching and silent operations
  const getProgressSummary = useCallback(async (studentId: string, courseId: string) => {
    try {
      const { data, error } = await supabase.rpc('get_student_course_progress_summary', {
        student_uuid: studentId,
        course_uuid: courseId
      });

      if (error) {
        console.error('❌ Error getting progress summary:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('❌ Unexpected error getting progress summary:', error);
      return { success: false, error: 'Error inesperado' };
    }
  }, []);

  // OPTIMIZED: Much longer debouncing to prevent flicker
  const syncProgressFromSupabase = useCallback(async (studentId: string, courseId: string, force = false) => {
    const syncKey = `${studentId}_${courseId}`;
    const now = Date.now();
    
    // ENHANCED DEBOUNCING: 2 minutes instead of 10 seconds to prevent flicker
    if (!force && lastSyncRef.current[syncKey] && (now - lastSyncRef.current[syncKey]) < 120000) {
      return { success: true, synced: false, reason: 'debounced' };
    }

    if (syncInProgressRef.current && !force) {
      return { success: true, synced: false, reason: 'in_progress' };
    }

    try {
      syncInProgressRef.current = true;
      lastSyncRef.current[syncKey] = now;
      setIsSyncing(true);

      // SILENT OPERATIONS: All database calls are non-blocking
      const [lessonResult, completionResult, examResult] = await Promise.allSettled([
        supabase
          .from('lesson_progress')
          .select(`
            lesson_id,
            completed,
            completed_at,
            lessons!inner(
              id,
              modules!inner(course_id)
            )
          `)
          .eq('student_id', studentId)
          .eq('lessons.modules.course_id', courseId)
          .eq('completed', true),
        
        supabase
          .from('course_completions')
          .select('*')
          .eq('student_id', studentId)
          .eq('course_id', courseId)
          .single(),
          
        supabase
          .from('exam_attempts')
          .select(`
            exam_id,
            status,
            percentage,
            completed_at,
            exams!inner(
              id,
              modules!inner(course_id)
            )
          `)
          .eq('student_id', studentId)
          .eq('exams.modules.course_id', courseId)
          .eq('status', 'completed')
      ]);

      // SILENT PROCESSING: Handle results without blocking
      let restoredItems = [];

      if (lessonResult.status === 'fulfilled' && lessonResult.value.data && lessonResult.value.data.length > 0) {
        const localProgressKey = `completed_lessons_${studentId}_${courseId}`;
        const hasLocalProgress = localStorage.getItem(localProgressKey);
        
        if (!hasLocalProgress) {
          const completedLessonIds = lessonResult.value.data.map(item => item.lesson_id);
          // SILENT STORAGE: Non-blocking localStorage write
          requestIdleCallback(() => {
            localStorage.setItem(localProgressKey, JSON.stringify(completedLessonIds));
          });
          restoredItems.push(`${completedLessonIds.length} lessons`);
        }
      }

      if (completionResult.status === 'fulfilled' && completionResult.value.data) {
        const completionKey = `course_completion_${studentId}_${courseId}`;
        const hasLocalCompletion = localStorage.getItem(completionKey);
        
        if (!hasLocalCompletion) {
          const completionLocalData = {
            id: completionResult.value.data.id,
            courseId: courseId,
            studentId: studentId,
            studentName: 'Usuario',
            courseName: 'Curso', 
            instructorId: '',
            completedAt: completionResult.value.data.completed_at,
            grade: completionResult.value.data.final_grade
          };
          // SILENT STORAGE: Non-blocking localStorage write
          requestIdleCallback(() => {
            localStorage.setItem(completionKey, JSON.stringify(completionLocalData));
          });
          restoredItems.push('completion');
        }
      }

      if (examResult.status === 'fulfilled' && examResult.value.data && examResult.value.data.length > 0) {
        examResult.value.data.forEach(attempt => {
          const examProgressKey = `exam_progress_${studentId}_${courseId}_${attempt.exam_id}`;
          const existingExamProgress = localStorage.getItem(examProgressKey);
          
          if (!existingExamProgress) {
            const examProgressData = {
              examId: attempt.exam_id,
              completed: true,
              percentage: attempt.percentage,
              completedAt: attempt.completed_at
            };
            // SILENT STORAGE: Non-blocking localStorage write
            requestIdleCallback(() => {
              localStorage.setItem(examProgressKey, JSON.stringify(examProgressData));
            });
            restoredItems.push(`exam ${attempt.exam_id}`);
          }
        });
      }

      // SILENT EVENT: Dispatch without blocking
      if (restoredItems.length > 0) {
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('progressSynced', {
            detail: { studentId, courseId, hasCompletion: completionResult.status === 'fulfilled' && !!completionResult.value.data }
          }));
        }, 0);
      }

      return { 
        success: true, 
        synced: restoredItems.length > 0,
        data: {
          lessons: lessonResult.status === 'fulfilled' ? lessonResult.value.data?.length || 0 : 0,
          completion: completionResult.status === 'fulfilled' && !!completionResult.value.data,
          exams: examResult.status === 'fulfilled' ? examResult.value.data?.length || 0 : 0
        }
      };

    } catch (error) {
      console.error('❌ Error syncing progress:', error);
      return { success: false, error: 'Error inesperado al sincronizar progreso' };
    } finally {
      setIsSyncing(false);
      syncInProgressRef.current = false;
    }
  }, []);

  // OPTIMIZED: Enhanced progress restoration with silent operations
  const restoreProgress = useCallback(async (studentId: string, courseId: string) => {
    try {
      const summaryResult = await getProgressSummary(studentId, courseId);
      
      if (!summaryResult.success) {
        return await syncProgressFromSupabase(studentId, courseId, true);
      }

      const summary = summaryResult.data;
      const data = summary as any;
      const isCompleted = data.hasCompletion;
      
      if (isCompleted) {
        const syncResult = await syncProgressFromSupabase(studentId, courseId, true);
        
        if (syncResult.success) {
          return { success: true, restored: true, reason: 'completed_course_restored' };
        }
      }

      const hasProgress = data.completedLessonCount > 0 || data.completedExamCount > 0;

      if (!hasProgress && !isCompleted) {
        return { success: true, restored: false, reason: 'no_progress' };
      }

      const progressKey = `completed_lessons_${studentId}_${courseId}`;
      const completionKey = `course_completion_${studentId}_${courseId}`;
      
      const localProgress = localStorage.getItem(progressKey);
      const localCompletion = localStorage.getItem(completionKey);

      const needsSync = !localProgress || !localCompletion || (isCompleted && !localCompletion);

      if (needsSync) {
        return await syncProgressFromSupabase(studentId, courseId, true);
      }

      return { success: true, restored: false, reason: 'already_synced' };

    } catch (error) {
      console.error('❌ Error in progress restoration:', error);
      return { success: false, error: 'Error al restaurar progreso' };
    }
  }, [getProgressSummary, syncProgressFromSupabase]);

  // OPTIMIZED: Silent course entry sync
  const syncOnCourseEntry = useCallback(async (studentId: string, courseId: string) => {
    try {
      const result = await restoreProgress(studentId, courseId);
      return result;
    } catch (error) {
      console.error('❌ Error in course entry sync:', error);
      return { success: false, error };
    }
  }, [restoreProgress]);

  return {
    syncProgressFromSupabase,
    restoreProgress,
    syncOnCourseEntry,
    getProgressSummary,
    isSyncing
  };
};
