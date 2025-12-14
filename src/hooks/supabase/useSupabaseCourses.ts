import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface SupabaseCourse {
  id: string;
  title: string;
  description: string;
  instructor_id: string;
  duration: string;
  category: string;
  cover_image?: string;
  thumbnail?: string;
  published: boolean;
  passing_grade: number;
  created_at: string;
  updated_at: string;
  // Relations
  modules?: SupabaseModule[];
  instructor?: { name: string; email: string };
  // ADDED: assignments relation to get enrolled students
  assignments?: Array<{
    id: string;
    student_id: string;
    status: 'active' | 'completed' | 'cancelled' | 'expired';
    expires_at?: string;
    duration_amount?: number;
    duration_unit?: string;
  }>;
}

export interface SupabaseModule {
  id: string;
  course_id: string;
  title: string;
  description: string;
  order_index: number;
  created_at: string;
  updated_at: string;
  lessons?: SupabaseLesson[];
  exams?: SupabaseExam[];
  live_classes?: SupabaseLiveClass[];
}

export interface SupabaseLesson {
  id: string;
  module_id: string;
  title: string;
  description: string;
  type: 'text' | 'image' | 'video';
  content: string;
  video_url?: string;
  image_url?: string;
  duration: string;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface SupabaseExam {
  id: string;
  module_id: string;
  title: string;
  description: string;
  duration: string;
  max_attempts: number;
  order_index: number;
  created_at: string;
  updated_at: string;
  questions?: SupabaseExamQuestion[];
}

export interface SupabaseExamQuestion {
  id: string;
  exam_id: string;
  question: string;
  type: 'multiple_choice' | 'true_false';
  options?: string[];
  correct_answer: string;
  points: number;
  order_index: number;
  created_at: string;
}

export interface SupabaseLiveClass {
  id: string;
  module_id: string;
  course_id: string;
  title: string;
  description: string;
  scheduled_date: string;
  scheduled_time: string;
  platform: 'zoom' | 'google-meet' | 'discord' | 'other';
  custom_platform_name?: string;
  meeting_link: string;
  notes?: string;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export const useSupabaseCourses = () => {
  const { user, isAuthenticated } = useAuth();
  const [courses, setCourses] = useState<SupabaseCourse[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchCourses = async () => {
    if (!isAuthenticated) {
      setCourses([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      // UPDATED: Enhanced query to include course assignments
      const { data, error } = await supabase
        .from('courses')
        .select(`
          *,
          instructor:profiles!courses_instructor_id_fkey(name, email),
          modules(
            *,
            lessons(*),
            exams(
              *,
              questions:exam_questions(*)
            ),
            live_classes(*)
          ),
          assignments:course_assignments!course_assignments_course_id_fkey(
            id,
            student_id,
            status,
            expires_at,
            duration_amount,
            duration_unit,
            assigned_at
          )
        `)
        // Top-level courses by creation time (newest first)
        .order('created_at', { ascending: false })
        // Ensure modules are ordered
        .order('order_index', { foreignTable: 'modules', ascending: true })
        // Ensure lessons are ordered inside modules
        .order('order_index', { foreignTable: 'modules.lessons', ascending: true })
        // Ensure exams and their questions are ordered inside modules
        .order('order_index', { foreignTable: 'modules.exams', ascending: true })
        .order('order_index', { foreignTable: 'modules.exams.exam_questions', ascending: true })
        // Ensure live classes are ordered inside modules
        .order('order_index', { foreignTable: 'modules.live_classes', ascending: true });

      if (error) {
        console.error('Error fetching courses:', error);
        toast.error('Error al cargar los cursos');
        return;
      }

      console.log('📚 Fetched courses with assignments:', data);
      setCourses(data || []);
    } catch (error) {
      console.error('Error fetching courses:', error);
      toast.error('Error al cargar los cursos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, [isAuthenticated]);

  const createCourse = async (courseData: Omit<SupabaseCourse, 'id' | 'created_at' | 'updated_at' | 'instructor_id'>) => {
    if (!user) return { error: 'No authenticated user' };

    try {
      const { data, error } = await supabase
        .from('courses')
        .insert({
          ...courseData,
          instructor_id: user.id
        })
        .select()
        .single();

      if (error) {
        toast.error('Error al crear el curso');
        return { error: error.message };
      }

      await fetchCourses(); // Refresh courses list
      toast.success('Curso creado exitosamente');
      return { data };
    } catch (error) {
      toast.error('Error al crear el curso');
      return { error: 'Error creating course' };
    }
  };

  const updateCourse = async (id: string, updates: Partial<SupabaseCourse>) => {
    try {
      const { data, error } = await supabase
        .from('courses')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        toast.error('Error al actualizar el curso');
        return { error: error.message };
      }

      await fetchCourses(); // Refresh courses list
      toast.success('Curso actualizado exitosamente');
      return { data };
    } catch (error) {
      toast.error('Error al actualizar el curso');
      return { error: 'Error updating course' };
    }
  };

  const deleteCourse = async (id: string) => {
    try {
      const { error } = await supabase
        .from('courses')
        .delete()
        .eq('id', id);

      if (error) {
        toast.error('Error al eliminar el curso');
        return { error: error.message };
      }

      await fetchCourses(); // Refresh courses list
      toast.success('Curso eliminado exitosamente');
      return { success: true };
    } catch (error) {
      toast.error('Error al eliminar el curso');
      return { error: 'Error deleting course' };
    }
  };

  const getCourseById = (id: string) => {
    return courses.find(course => course.id === id);
  };

  return {
    courses,
    loading,
    createCourse,
    updateCourse,
    deleteCourse,
    getCourseById,
    refetch: fetchCourses
  };
};
