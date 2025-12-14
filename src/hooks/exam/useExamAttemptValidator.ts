
import { useSupabaseExamAttempts } from '@/hooks/supabase/useSupabaseExamAttempts';
import { useSupabaseExamResults } from '@/hooks/supabase/useSupabaseExamResults';
import { toast } from 'sonner';

export const useExamAttemptValidator = () => {
  const { getAttempts } = useSupabaseExamAttempts();
  const { getExamResults } = useSupabaseExamResults();

  const validateExamAttempts = async (
    examId: string,
    studentId: string,
    maxAttempts: number = 2
  ): Promise<{
    canAttempt: boolean;
    currentAttemptNumber: number;
    message?: string;
  }> => {
    try {
      // Obtener resultados del examen
      const { data: examResults } = await getExamResults(studentId, examId);
      const completedResults = examResults || [];

      // NUEVA LÓGICA: Verificar si ya aprobó el examen
      if (completedResults.length > 0) {
        const bestScore = Math.max(...completedResults.map(r => r.percentage));
        const passingGrade = 70;
        
        if (bestScore >= passingGrade) {
          // Si ya aprobó, no permitir más intentos
          return {
            canAttempt: false,
            currentAttemptNumber: completedResults.length + 1,
            message: `✅ Ya has aprobado este examen con ${bestScore}%. ¡Felicitaciones! No necesitas repetirlo.`
          };
        }
      }

      // Obtener intentos completados de Supabase
      const { data: supabaseAttempts } = await getAttempts(examId, studentId);
      const completedAttempts = supabaseAttempts ? 
        supabaseAttempts.filter(a => a.status === 'completed') : [];

      // Contar intentos únicos de manera conservadora
      const uniqueAttemptNumbers = new Set(
        completedAttempts.map(a => a.attempt_number).filter(n => n != null)
      );
      
      const totalCompletedAttempts = uniqueAttemptNumbers.size > 0 ? 
        uniqueAttemptNumbers.size : 
        Math.max(completedAttempts.length, completedResults.length);

      const currentAttemptNumber = totalCompletedAttempts + 1;

      // Verificar si agotó todos los intentos
      if (totalCompletedAttempts >= maxAttempts) {
        return {
          canAttempt: false,
          currentAttemptNumber,
          message: `Has agotado tus ${maxAttempts} intentos para este examen`
        };
      }

      // Permitir intento si está bajo el límite y no ha aprobado
      return {
        canAttempt: true,
        currentAttemptNumber
      };

    } catch (error) {
      console.error('Error validating exam attempts:', error);
      toast.error('Error al validar intentos del examen');
      
      return {
        canAttempt: false,
        currentAttemptNumber: 1,
        message: 'Error al validar intentos del examen'
      };
    }
  };

  return {
    validateExamAttempts
  };
};
