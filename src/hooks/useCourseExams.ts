import { useState } from "react";
import { User } from "@/contexts/LMSContext";
import { useSupabaseExamAttempts } from "@/hooks/supabase/useSupabaseExamAttempts";
import { useSupabaseExamResults } from "@/hooks/supabase/useSupabaseExamResults";
import { useExamAttemptValidator } from "@/hooks/exam/useExamAttemptValidator";
import { useExamAttemptManager } from "@/hooks/exam/useExamAttemptManager";
import { useValidExams } from "@/hooks/useValidExams";
import { devLog } from "@/utils/logger";

export const useCourseExams = (currentUser: User | null, getExamResults: (studentId: string, examId: string) => any[], modules: any[]) => {
  const [takingExam, setTakingExam] = useState<string | null>(null);
  const [viewingExamResults, setViewingExamResults] = useState<string | null>(null);
  const [processingResults, setProcessingResults] = useState<string | null>(null);
  const { getAttempts } = useSupabaseExamAttempts();
  const { getExamResults: getSupabaseResults, getAllExamResults: getAllSupabaseResults } = useSupabaseExamResults();
  const { validateExamAttempts } = useExamAttemptValidator();
  const { clearRemainingAttemptsForPerfectScore } = useExamAttemptManager();
  const { validExams } = useValidExams(modules);

  const getProgressKey = (studentId: string, examId: string, attemptNumber: number) => 
    `exam_progress_${studentId}_${examId}_attempt_${attemptNumber}`;

  const hasExamProgress = (studentId: string, examId: string, attemptNumber: number) => {
    const progressKey = getProgressKey(studentId, examId, attemptNumber);
    return localStorage.getItem(progressKey) !== null;
  };

  const clearPreviousAttemptProgress = (studentId: string, examId: string, currentAttempt: number) => {
    for (let i = 1; i < currentAttempt; i++) {
      const previousKey = getProgressKey(studentId, examId, i);
      localStorage.removeItem(previousKey);
      devLog.debug('Cleared previous attempt progress', { key: previousKey });
    }
  };

  const handleExamStart = async (examId: string, exam: any) => {
    if (!currentUser) return;

    // Verificar si el examen es válido (tiene preguntas)
    const isValidExam = validExams.some(validExam => validExam.id === examId);
    
    if (!isValidExam) {
      devLog.warning('Attempt to start invalid exam', { examId });
      return { 
        success: false, 
        message: 'Este examen no tiene preguntas configuradas y no se puede realizar'
      };
    }

    try {
      devLog.info('Starting valid exam with validation', { 
        examId, 
        userId: currentUser.id,
        isValidExam
      });
      
      const maxAttempts = exam?.maxAttempts || 2;
      
      const validation = await validateExamAttempts(
        examId, 
        currentUser.id, 
        maxAttempts
      );

      if (!validation.canAttempt) {
        devLog.warning('Validation failed', { message: validation.message });
        return { 
          success: false, 
          message: validation.message || 'No puedes realizar más intentos'
        };
      }

      const currentAttemptNumber = validation.currentAttemptNumber;
      
      devLog.success('Validation passed for valid exam', {
        examId,
        currentAttemptNumber,
        maxAttempts
      });
      
      clearPreviousAttemptProgress(currentUser.id, examId, currentAttemptNumber);
      
      const hasProgress = hasExamProgress(currentUser.id, examId, currentAttemptNumber);
      
      if (hasProgress) {
        devLog.info('Resuming valid exam with saved progress', { attemptNumber: currentAttemptNumber });
        setTakingExam(examId);
        return { success: true, message: "Reanudando examen donde lo dejaste..." };
      }
      
      devLog.success('Starting new valid exam attempt', { attemptNumber: currentAttemptNumber });
      setTakingExam(examId);
      return { success: true };
      
    } catch (error) {
      devLog.error('Error during valid exam start validation', error);
      
      // Fallback to local logic if validation service fails
      const existingResults = getExamResults(currentUser.id, examId);
      const maxAttempts = exam?.maxAttempts || 2;
      
      if (existingResults.length >= maxAttempts) {
        return { success: false, message: `Has agotado tus ${maxAttempts} intentos para este examen` };
      }
      
      setTakingExam(examId);
      return { success: true };
    }
  };

  const handleExamComplete = async (result: any, course: any, refreshExamResults?: () => void) => {    
    devLog.info('Valid exam completion started', {
      examId: result.examId,
      studentId: result.studentId,
      percentage: result.percentage
    });
    
    setProcessingResults(result.examId);
    setTakingExam(null);
    
    // NUEVA FUNCIONALIDAD: Eliminar intentos restantes si obtuvo 100%
    if (result.percentage === 100 && currentUser) {
      devLog.info('🎯 Perfect score detected, clearing remaining attempts');
      const clearResult = await clearRemainingAttemptsForPerfectScore(
        result.examId,
        currentUser.id,
        result.percentage
      );
      
      if (clearResult.success && clearResult.message) {
        devLog.success('✅ Remaining attempts cleared for perfect score');
      }
    }
    
    // Invalidate cache immediately
    if (refreshExamResults) {
      refreshExamResults();
    }
    
    // Wait for Supabase to process the result
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    try {
      // Verify the result is available in Supabase
      const { data: supabaseResults } = await getSupabaseResults(result.studentId, result.examId);
      
      if (supabaseResults && supabaseResults.length > 0) {
        devLog.success('Results verified in Supabase, showing results view');
        setProcessingResults(null);
        setViewingExamResults(result.examId);
      } else {
        devLog.warning('Results not yet available in Supabase, retrying...');
        await new Promise(resolve => setTimeout(resolve, 1000));
        setProcessingResults(null);
        setViewingExamResults(result.examId);
      }
    } catch (error) {
      devLog.error('Error verifying results', error);
      setProcessingResults(null);
      setViewingExamResults(result.examId);
    }
    
    return result;
  };

  const handleRetryExam = (examId: string) => {
    devLog.info('Retry exam handler', { examId });
    setViewingExamResults(null);
    setProcessingResults(null);
    setTakingExam(examId);
  };

  const getAllExamResults = (studentId: string) => {
    return getExamResults(studentId, '');
  };

  const clearExamProgress = (studentId: string, examId: string, attemptNumber: number) => {
    const progressKey = getProgressKey(studentId, examId, attemptNumber);
    localStorage.removeItem(progressKey);
    devLog.debug('Exam progress cleared', { progressKey });
  };

  return {
    takingExam,
    viewingExamResults,
    processingResults,
    setTakingExam,
    setViewingExamResults,
    setProcessingResults,
    handleExamStart,
    handleExamComplete,
    handleRetryExam,
    getAllExamResults,
    hasExamProgress,
    clearExamProgress,
  };
};
