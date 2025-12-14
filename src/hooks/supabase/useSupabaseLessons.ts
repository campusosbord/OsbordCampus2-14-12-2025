
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface SupabaseLessonData {
  title: string;
  description: string;
  type: 'text' | 'image' | 'video';
  content: string;
  duration: string;
  module_id: string;
  order_index: number;
  video_url?: string;
  image_url?: string;
}

export const useSupabaseLessons = () => {
  const [loading, setLoading] = useState(false);

  const createLesson = async (lessonData: SupabaseLessonData) => {
    setLoading(true);
    try {
      console.log('Creating lesson with data:', lessonData);
      
      const { data, error } = await supabase
        .from('lessons')
        .insert(lessonData)
        .select('*')
        .single();

      if (error) {
        console.error('Error creating lesson:', error);
        toast.error('Error al crear la lección');
        return { error: error.message };
      }

      console.log('Lesson created successfully:', data);
      toast.success('Lección creada exitosamente');
      return { data };
    } catch (error) {
      console.error('Error creating lesson:', error);
      toast.error('Error al crear la lección');
      return { error: 'Error creating lesson' };
    } finally {
      setLoading(false);
    }
  };

  const updateLesson = async (id: string, updates: Partial<SupabaseLessonData>) => {
    setLoading(true);
    try {
      console.log('Updating lesson:', id, updates);
      
      const { data, error } = await supabase
        .from('lessons')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();

      if (error) {
        console.error('Error updating lesson:', error);
        return { error: error.message };
      }

      console.log('Lesson updated successfully:', data);
      // ELIMINADO: refetchCourses() - esta era la causa del loop infinito
      return { data };
    } catch (error) {
      console.error('Error updating lesson:', error);
      return { error: 'Error updating lesson' };
    } finally {
      setLoading(false);
    }
  };

  const deleteLesson = async (id: string) => {
    setLoading(true);
    try {
      console.log('Deleting lesson:', id);
      
      const { error } = await supabase
        .from('lessons')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error deleting lesson:', error);
        return { error: error.message };
      }

      console.log('Lesson deleted successfully');
      return { success: true };
    } catch (error) {
      console.error('Error deleting lesson:', error);
      return { error: 'Error deleting lesson' };
    } finally {
      setLoading(false);
    }
  };

  return {
    createLesson,
    updateLesson,
    deleteLesson,
    loading
  };
};
