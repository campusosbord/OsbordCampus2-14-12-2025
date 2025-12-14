
import { useCallback } from 'react';
import { useSupabaseExamAttempts } from '@/hooks/supabase/useSupabaseExamAttempts';
import { supabase } from '@/integrations/supabase/client';
import { devLog } from '@/utils/logger';

export const useExamAttemptManager = () => {
  const { getAttempts } = useSupabaseExamAttempts();

  const clearRemainingAttemptsForPerfectScore = useCallback(async (
    examId: string, 
    studentId: string, 
    percentage: number
  ) => {
    // Solo eliminar intentos restantes si el estudiante obtuvo 100%
    if (percentage !== 100) {
      return { success: true, message: 'No es necesario eliminar intentos' };
    }

    try {
      devLog.info('🎯 Perfect score achieved, clearing remaining attempts', {
        examId,
        studentId: studentId.substring(0, 8) + '...',
        percentage
      });

      // Marcar todos los intentos futuros como "used" para este examen/estudiante
      const { error } = await supabase.rpc('block_remaining_exam_attempts', {
        p_exam_id: examId,
        p_student_id: studentId,
        p_reason: `Perfect score achieved: ${percentage}%`
      });

      if (error) {
        devLog.error('❌ Error blocking remaining attempts:', error);
        return { success: false, error };
      }

      devLog.success('✅ Remaining attempts blocked for perfect score', {
        examId,
        studentId: studentId.substring(0, 8) + '...'
      });

      return { 
        success: true, 
        message: '¡Examen completado perfectamente! No necesitas más intentos.' 
      };

    } catch (error) {
      devLog.error('❌ Error in clearRemainingAttemptsForPerfectScore:', error);
      return { success: false, error };
    }
  }, []);

  const checkIfExamIsPerfect = useCallback(async (examId: string, studentId: string) => {
    try {
      const { data: attempts } = await getAttempts(examId, studentId);
      const completedAttempts = attempts?.filter(a => a.status === 'completed') || [];
      
      // Buscar si hay algún intento con 100%
      const perfectAttempt = completedAttempts.find(attempt => attempt.percentage === 100);
      
      return {
        isPerfect: !!perfectAttempt,
        percentage: perfectAttempt?.percentage || 0,
        attemptId: perfectAttempt?.id
      };
    } catch (error) {
      devLog.error('Error checking if exam is perfect:', error);
      return { isPerfect: false, percentage: 0 };
    }
  }, [getAttempts]);

  return {
    clearRemainingAttemptsForPerfectScore,
    checkIfExamIsPerfect
  };
};
