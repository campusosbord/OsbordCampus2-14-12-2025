import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useProgressRestoration = () => {
  const [loading, setLoading] = useState(false);

  // NUEVO: Restaurar progreso desde Supabase cuando localStorage esté vacío
  const restoreProgressFromSupabase = useCallback(async (studentId: string, courseId: string) => {
    console.log('🔄 Restaurando progreso desde Supabase:', { studentId, courseId });
    
    try {
      setLoading(true);

      // Verificar si ya tenemos progreso en localStorage
      const localProgressKey = `completed_lessons_${studentId}_${courseId}`;
      const localCompletionKey = `course_completion_${studentId}_${courseId}`;
      
      const hasLocalProgress = localStorage.getItem(localProgressKey);
      const hasLocalCompletion = localStorage.getItem(localCompletionKey);

      // Si tenemos datos locales, no restaurar (evitar sobrescribir)
      if (hasLocalProgress && hasLocalCompletion) {
        console.log('✅ Progreso local encontrado - no es necesario restaurar');
        return { success: true, restored: false, reason: 'local_data_exists' };
      }

      // Obtener progreso de lecciones desde Supabase
      const { data: lessonProgressData, error: lessonError } = await supabase
        .from('lesson_progress')
        .select(`
          lesson_id,
          completed,
          completed_at,
          lessons!inner(
            id,
            modules!inner(
              course_id
            )
          )
        `)
        .eq('student_id', studentId)
        .eq('lessons.modules.course_id', courseId)
        .eq('completed', true);

      if (lessonError) {
        console.error('❌ Error obteniendo progreso de lecciones:', lessonError);
      }

      // Obtener completación del curso desde Supabase
      const { data: completionData, error: completionError } = await supabase
        .from('course_completions')
        .select('*')
        .eq('student_id', studentId)
        .eq('course_id', courseId)
        .single();

      if (completionError && completionError.code !== 'PGRST116') {
        console.error('❌ Error obteniendo completación del curso:', completionError);
      }

      let restoredItems = [];

      // Restaurar progreso de lecciones si existe en Supabase pero no localmente
      if (lessonProgressData && lessonProgressData.length > 0 && !hasLocalProgress) {
        const completedLessonIds = lessonProgressData.map(item => item.lesson_id);
        localStorage.setItem(localProgressKey, JSON.stringify(completedLessonIds));
        restoredItems.push(`${completedLessonIds.length} lecciones completadas`);
        console.log('✅ Progreso de lecciones restaurado:', completedLessonIds);
      }

      // Restaurar completación del curso si existe en Supabase pero no localmente
      if (completionData && !hasLocalCompletion) {
        const completionLocalData = {
          id: completionData.id,
          courseId: courseId,
          studentId: studentId,
          studentName: 'Usuario', // Se actualizará desde el contexto
          courseName: 'Curso', // Se actualizará desde el contexto
          instructorId: '',
          completedAt: completionData.completed_at,
          grade: completionData.final_grade
        };
        
        localStorage.setItem(localCompletionKey, JSON.stringify(completionLocalData));
        restoredItems.push('completación del curso');
        console.log('✅ Completación del curso restaurada:', completionData);
      }

      // Obtener progreso de exámenes desde Supabase
      const { data: examAttemptsData, error: examError } = await supabase
        .from('exam_attempts')
        .select(`
          exam_id,
          status,
          percentage,
          completed_at,
          exams!inner(
            id,
            modules!inner(
              course_id
            )
          )
        `)
        .eq('student_id', studentId)
        .eq('exams.modules.course_id', courseId)
        .eq('status', 'completed');

      if (examError) {
        console.error('❌ Error obteniendo intentos de exámenes:', examError);
      }

      // Restaurar progreso de exámenes si existe
      if (examAttemptsData && examAttemptsData.length > 0) {
        examAttemptsData.forEach(attempt => {
          const examProgressKey = `exam_progress_${studentId}_${courseId}_${attempt.exam_id}`;
          const existingExamProgress = localStorage.getItem(examProgressKey);
          
          if (!existingExamProgress) {
            const examProgressData = {
              examId: attempt.exam_id,
              completed: true,
              percentage: attempt.percentage,
              completedAt: attempt.completed_at
            };
            localStorage.setItem(examProgressKey, JSON.stringify(examProgressData));
            restoredItems.push(`examen ${attempt.exam_id}`);
          }
        });
      }

      if (restoredItems.length > 0) {
        console.log('✅ Progreso restaurado exitosamente:', {
          studentId,
          courseId,
          items: restoredItems
        });

        // Disparar evento para notificar a la UI
        window.dispatchEvent(new CustomEvent('courseProgressRestored', {
          detail: { studentId, courseId, restoredItems }
        }));

        return { 
          success: true, 
          restored: true, 
          items: restoredItems,
          hasCompletion: !!completionData 
        };
      }

      return { 
        success: true, 
        restored: false, 
        reason: 'no_supabase_data' 
      };

    } catch (error) {
      console.error('❌ Error inesperado restaurando progreso:', error);
      return { 
        success: false, 
        error: 'Error inesperado al restaurar progreso' 
      };
    } finally {
      setLoading(false);
    }
  }, []);

  // NUEVO: Función para verificar y sincronizar progreso al entrar a un curso
  const syncProgressOnCourseEntry = useCallback(async (studentId: string, courseId: string) => {
    console.log('🔍 Verificando necesidad de sincronización al entrar al curso:', { studentId, courseId });
    
    try {
      // Verificar si necesitamos restaurar progreso
      const result = await restoreProgressFromSupabase(studentId, courseId);
      
      if (result.success && result.restored) {
        console.log('🎯 Progreso restaurado exitosamente al entrar al curso');
        return result;
      }

      console.log('ℹ️ No se requirió restauración de progreso');
      return result;
    } catch (error) {
      console.error('❌ Error en sincronización al entrar al curso:', error);
      return { success: false, error };
    }
  }, [restoreProgressFromSupabase]);

  return {
    restoreProgressFromSupabase,
    syncProgressOnCourseEntry,
    loading
  };
};