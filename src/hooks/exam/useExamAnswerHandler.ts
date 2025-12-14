
import { useCallback, useRef } from 'react';
import { Exam } from '@/contexts/LMSContext';
import { useSupabaseExamAnswers } from '@/hooks/supabase/useSupabaseExamAnswers';
import { toast } from 'sonner';
import { validateExamData } from '@/utils/examDataValidator';
import { devLog } from '@/utils/logger';

export const useExamAnswerHandler = (
  exam: Exam,
  currentAttemptId: string | null,
  answers: Record<string, string>,
  setAnswers: React.Dispatch<React.SetStateAction<Record<string, string>>>
) => {
  const { saveAnswer } = useSupabaseExamAnswers();
  const saveTimeoutRef = useRef<NodeJS.Timeout>();
  const validationDoneRef = useRef(false);

  // Validate exam data once
  const validateOnce = useCallback(() => {
    if (validationDoneRef.current) return;
    
    const validation = validateExamData(exam);
    if (!validation.isValid) {
      devLog.error('Exam validation failed', validation.errors);
      validation.errors.slice(0, 3).forEach(error => {
        toast.error(`Error en examen: ${error}`);
      });
    }
    validationDoneRef.current = true;
  }, [exam]);

  validateOnce();

  const handleAnswerChange = useCallback(async (questionId: string, answer: string) => {
    devLog.debug('Answer change handler', {
      questionId,
      answerLength: answer.length,
      attemptId: currentAttemptId
    });
    
    // Update local state immediately for responsive UI
    setAnswers(prev => {
      const newAnswers = { ...prev, [questionId]: answer };
      devLog.debug('Local state updated', {
        questionId,
        totalAnswers: Object.keys(newAnswers).length
      });
      return newAnswers;
    });
    
    // Debounce saving to Supabase
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    
    saveTimeoutRef.current = setTimeout(async () => {
      if (!currentAttemptId) {
        devLog.warning('No attempt ID available for saving answer');
        return;
      }

      try {
        const question = exam.questions.find(q => q.id === questionId);
        if (!question) {
          devLog.error('Question not found', { questionId });
          return;
        }

        devLog.debug('Saving student answer without correctness evaluation', {
          attemptId: currentAttemptId,
          questionId,
          questionType: question.type
        });

        // Save answer without revealing correctness during exam taking
        const { error } = await saveAnswer(currentAttemptId, questionId, answer, false);
        
        if (error) {
          devLog.error('Error saving answer', { error, attemptId: currentAttemptId, questionId });
          toast.error('Error al guardar respuesta');
        } else {
          devLog.success('Answer saved successfully', { attemptId: currentAttemptId, questionId });
        }
      } catch (error) {
        devLog.error('Error in handleAnswerChange', { error, questionId, currentAttemptId });
        toast.error('Error al procesar respuesta');
      }
    }, 500);
  }, [currentAttemptId, exam.questions, saveAnswer, setAnswers]);

  return { handleAnswerChange };
};
