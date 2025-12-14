
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface LightCourse {
  id: string;
  title: string;
  instructor_name: string;
  published: boolean;
}

export const useSupabaseCoursesLight = () => {
  const { isAuthenticated } = useAuth();
  const [courses, setCourses] = useState<LightCourse[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchCourses = async () => {
    if (!isAuthenticated) {
      setCourses([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      // Simplified query - only get essential data for assignments
      const { data, error } = await supabase
        .from('courses')
        .select(`
          id,
          title,
          published,
          instructor:profiles!courses_instructor_id_fkey(name)
        `)
        .eq('published', true)
        .order('title', { ascending: true });

      if (error) {
        console.error('Error fetching light courses:', error);
        toast.error('Error al cargar los cursos');
        return;
      }

      const lightCourses: LightCourse[] = (data || []).map(course => ({
        id: course.id,
        title: course.title,
        instructor_name: course.instructor?.name || 'Instructor desconocido',
        published: course.published
      }));

      setCourses(lightCourses);
    } catch (error) {
      console.error('Error fetching light courses:', error);
      toast.error('Error al cargar los cursos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, [isAuthenticated]);

  return {
    courses,
    loading,
    refetch: fetchCourses
  };
};
