
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useSupabaseExams = () => {
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchExams = async (moduleId: string) => {
    if (!moduleId) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('exams')
        .select(`
          *,
          exam_questions (*)
        `)
        .eq('module_id', moduleId)
        .order('order_index');

      if (error) throw error;
      setExams(data || []);
    } catch (error) {
      console.error('Error fetching exams:', error);
      toast.error('No se pudieron cargar los exámenes');
    } finally {
      setLoading(false);
    }
  };

  const createExam = async (examData: any) => {
    try {
      const { data, error } = await supabase
        .from('exams')
        .insert(examData)
        .select()
        .single();

      if (error) throw error;
      
      setExams(prev => [...prev, { ...data, exam_questions: [] }]);
      toast.success('Examen creado exitosamente');
      
      return { data, error: null };
    } catch (error) {
      console.error('Error creating exam:', error);
      toast.error('No se pudo crear el examen');
      return { data: null, error };
    }
  };

  const updateExam = async (examId: string, updates: any) => {
    try {
      const { data, error } = await supabase
        .from('exams')
        .update(updates)
        .eq('id', examId)
        .select()
        .single();

      if (error) throw error;
      
      setExams(prev => prev.map(exam => 
        exam.id === examId ? { ...exam, ...data } : exam
      ));
      return { data, error: null };
    } catch (error) {
      console.error('Error updating exam:', error);
      return { data: null, error };
    }
  };

  const deleteExam = async (examId: string) => {
    try {
      const { error } = await supabase
        .from('exams')
        .delete()
        .eq('id', examId);

      if (error) throw error;
      
      setExams(prev => prev.filter(exam => exam.id !== examId));
      
      return { error: null };
    } catch (error) {
      console.error('Error deleting exam:', error);
      return { error };
    }
  };

  return {
    exams,
    loading,
    fetchExams,
    createExam,
    updateExam,
    deleteExam,
  };
};
