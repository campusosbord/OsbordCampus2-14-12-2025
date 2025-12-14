
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { devLog } from '@/utils/logger';

export const useSupabaseExamAnswers = () => {
  const [loading, setLoading] = useState(false);

  const saveAnswer = async (attemptId: string, questionId: string, answer: string, isCorrect: boolean) => {
    try {
      devLog.debug('Saving answer', { attemptId, questionId, isCorrect });
      
      const { data, error } = await supabase
        .from('exam_answers')
        .upsert({
          attempt_id: attemptId,
          question_id: questionId,
          answer,
          is_correct: isCorrect
        }, {
          onConflict: 'attempt_id,question_id'
        })
        .select()
        .single();

      if (error) {
        devLog.error('Error saving exam answer', error);
        throw error;
      }

      devLog.success('Exam answer saved successfully', { id: data.id, attemptId, questionId, isCorrect });
      
      return { data, error: null };
    } catch (error) {
      devLog.error('Error in saveAnswer', error);
      return { data: null, error };
    }
  };

  const getAnswers = async (attemptId: string) => {
    try {
      setLoading(true);
      devLog.debug('Fetching exam answers for attempt', { attemptId });
      
      const { data, error } = await supabase
        .from('exam_answers')
        .select('*')
        .eq('attempt_id', attemptId);

      if (error) {
        devLog.error('Error fetching exam answers', error);
        throw error;
      }

      devLog.success('Fetched exam answers', { attemptId, count: data?.length || 0 });
      
      return { data: data || [], error: null };
    } catch (error) {
      devLog.error('Error in getAnswers', error);
      return { data: [], error };
    } finally {
      setLoading(false);
    }
  };

  const batchSaveAnswers = async (attemptId: string, answers: Array<{
    questionId: string;
    answer: string;
    isCorrect: boolean;
  }>) => {
    try {
      setLoading(true);
      devLog.debug('Batch saving answers with verified correctness', { 
        attemptId, 
        count: answers.length,
        correctAnswers: answers.filter(a => a.isCorrect).length
      });
      
      const examAnswers = answers.map(({ questionId, answer, isCorrect }) => ({
        attempt_id: attemptId,
        question_id: questionId,
        answer,
        is_correct: isCorrect
      }));

      const { data, error } = await supabase
        .from('exam_answers')
        .upsert(examAnswers, {
          onConflict: 'attempt_id,question_id'
        })
        .select();

      if (error) {
        devLog.error('Error batch saving exam answers', error);
        throw error;
      }

      devLog.success('Exam answers batch saved successfully', {
        attemptId,
        savedCount: data?.length || 0,
        requestedCount: answers.length,
        correctAnswers: answers.filter(a => a.isCorrect).length
      });
      
      return { data, error: null };
    } catch (error) {
      devLog.error('Error in batchSaveAnswers', error);
      return { data: null, error };
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    saveAnswer,
    getAnswers,
    batchSaveAnswers,
  };
};
