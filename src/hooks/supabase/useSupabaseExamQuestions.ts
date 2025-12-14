
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useSupabaseExamQuestions = () => {
  const [loading, setLoading] = useState(false);

  const createQuestion = async (questionData: any) => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('exam_questions')
        .insert(questionData)
        .select()
        .single();

      if (error) throw error;
      
      return { data, error: null };
    } catch (error) {
      console.error('Error creating question:', error);
      return { data: null, error };
    } finally {
      setLoading(false);
    }
  };

  const updateQuestion = async (questionId: string, updates: any) => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('exam_questions')
        .update(updates)
        .eq('id', questionId)
        .select()
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error updating question:', error);
      return { data: null, error };
    } finally {
      setLoading(false);
    }
  };

  const deleteQuestion = async (questionId: string) => {
    try {
      setLoading(true);
      const { error } = await supabase
        .from('exam_questions')
        .delete()
        .eq('id', questionId);

      if (error) throw error;
      
      return { error: null };
    } catch (error) {
      console.error('Error deleting question:', error);
      return { error };
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    createQuestion,
    updateQuestion,
    deleteQuestion,
  };
};
