
import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export const useSupabaseLessonProgress = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const markLessonComplete = useCallback(async (lessonId: string) => {
    console.log('🎯 FIXED: markLessonComplete called:', { lessonId, user: user?.id });
    
    if (!user) {
      console.error('❌ FIXED: No authenticated user found');
      return { success: false, error: 'Usuario no autenticado' };
    }

    if (!lessonId) {
      console.error('❌ FIXED: No lessonId provided');
      return { success: false, error: 'ID de lección requerido' };
    }

    try {
      setLoading(true);
      console.log('📝 FIXED: Attempting to mark lesson as complete:', {
        lessonId,
        studentId: user.id,
        timestamp: new Date().toISOString()
      });

      // Verify Supabase connection
      const { data: authUser } = await supabase.auth.getUser();
      if (!authUser.user) {
        console.error('❌ FIXED: Supabase auth user not found');
        return { success: false, error: 'Sesión expirada, por favor inicia sesión nuevamente' };
      }

      console.log('✅ FIXED: Auth verified, user ID:', authUser.user.id);

      // Check for existing progress
      console.log('🔍 FIXED: Checking existing progress...');
      const { data: existingProgress, error: checkError } = await supabase
        .from('lesson_progress')
        .select('*')
        .eq('lesson_id', lessonId)
        .eq('student_id', user.id)
        .single();

      if (checkError && checkError.code !== 'PGRST116') {
        console.error('❌ FIXED: Error checking existing progress:', checkError);
        return { success: false, error: `Error al verificar progreso: ${checkError.message}` };
      }

      const now = new Date().toISOString();

      if (existingProgress) {
        console.log('📝 FIXED: Updating existing progress:', existingProgress.id);
        
        const { data, error: updateError } = await supabase
          .from('lesson_progress')
          .update({
            completed: true,
            completed_at: now,
            updated_at: now
          })
          .eq('id', existingProgress.id)
          .select();

        if (updateError) {
          console.error('❌ FIXED: Error updating lesson progress:', updateError);
          return { success: false, error: `Error al actualizar progreso: ${updateError.message}` };
        }

        console.log('✅ FIXED: Lesson progress updated successfully:', data);
        return { success: true, data: data?.[0] };
      } else {
        console.log('📝 FIXED: Creating new progress record');
        
        const { data, error: insertError } = await supabase
          .from('lesson_progress')
          .insert({
            lesson_id: lessonId,
            student_id: user.id,
            completed: true,
            completed_at: now,
            created_at: now,
            updated_at: now
          })
          .select();

        if (insertError) {
          console.error('❌ FIXED: Error creating lesson progress:', insertError);
          return { success: false, error: `Error al crear progreso: ${insertError.message}` };
        }

        console.log('✅ FIXED: Lesson progress created successfully:', data);
        return { success: true, data: data?.[0] };
      }
    } catch (error) {
      console.error('❌ FIXED: Unexpected error in markLessonComplete:', error);
      return { success: false, error: 'Error inesperado al guardar progreso' };
    } finally {
      setLoading(false);
    }
  }, [user]);

  const getLessonProgress = useCallback(async (studentId: string, courseId: string) => {
    try {
      console.log('📊 FIXED: Getting lesson progress from Supabase:', { studentId, courseId });

      const { data, error } = await supabase
        .from('lesson_progress')
        .select(`
          lesson_id,
          completed,
          completed_at,
          lessons!inner(
            id,
            title,
            modules!inner(
              id,
              course_id
            )
          )
        `)
        .eq('student_id', studentId)
        .eq('lessons.modules.course_id', courseId)
        .eq('completed', true);

      if (error) {
        console.error('❌ FIXED: Error getting lesson progress:', error);
        return { success: false, data: [], error: error.message };
      }

      const completedLessonIds = data?.map(item => item.lesson_id) || [];
      console.log('✅ FIXED: Retrieved completed lessons from Supabase:', {
        count: completedLessonIds.length,
        lessons: completedLessonIds,
        rawDataCount: data?.length || 0,
        courseId,
        studentId: studentId.substring(0, 8) + '...'
      });

      return { success: true, data: completedLessonIds, error: null };
    } catch (error) {
      console.error('❌ FIXED: Unexpected error in getLessonProgress:', error);
      return { success: false, data: [], error: 'Error inesperado al obtener progreso' };
    }
  }, []);

  // Nueva función para reconectar progreso de lecciones huérfano por email
  const reconnectLessonProgressByEmail = useCallback(async () => {
    try {
      console.log('📧 Starting lesson progress reconciliation by email...');
      setLoading(true);
      
      const { data, error } = await supabase.rpc('reconnect_lesson_progress_by_email');
      
      if (error) {
        console.error('❌ Error reconnecting lesson progress:', error);
        return { success: false, error: error.message };
      }
      
      console.log('✅ Lesson progress reconciliation completed:', data);
      return { success: true, data };
      
    } catch (error) {
      console.error('❌ Unexpected error during lesson progress reconciliation:', error);
      return { success: false, error: 'Error inesperado durante reconciliación' };
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    markLessonComplete,
    getLessonProgress,
    reconnectLessonProgressByEmail,
    loading
  };
};
