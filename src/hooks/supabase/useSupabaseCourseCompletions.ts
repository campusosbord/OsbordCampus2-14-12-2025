
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

type CourseCompletionRow = Database['public']['Tables']['course_completions']['Row'];
type CourseCompletionInsert = Database['public']['Tables']['course_completions']['Insert'];

type CourseCompletion = CourseCompletionRow & {
  student?: {
    id: string;
    name: string;
    email: string;
  };
  course?: {
    id: string;
    title: string;
    instructor_id: string;
  };
};

export const useSupabaseCourseCompletions = () => {
  const [completions, setCompletions] = useState<CourseCompletion[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCompletions = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('course_completions')
        .select(`
          *,
          student:profiles!course_completions_student_id_fkey(
            id,
            name,
            email
          ),
          course:courses!course_completions_course_id_fkey(
            id,
            title,
            instructor_id
          )
        `)
        .order('completed_at', { ascending: false });

      if (error) {
        console.error('Error fetching course completions:', error);
        return;
      }

      console.log('✅ Course completions loaded with student and course data:', data?.length || 0);
      setCompletions(data || []);
    } catch (error) {
      console.error('Error fetching course completions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompletions();
  }, []);

  const getCourseCompletion = (studentId: string, courseId: string) => {
    return completions.find(
      completion => completion.student_id === studentId && completion.course_id === courseId
    );
  };

  const isCourseCompleted = (studentId: string, courseId: string) => {
    return getCourseCompletion(studentId, courseId) !== undefined;
  };

  const getCourseGrade = (studentId: string, courseId: string) => {
    const completion = getCourseCompletion(studentId, courseId);
    return completion ? Number(completion.final_grade) : null;
  };

  const isCourseApproved = (studentId: string, courseId: string, passingGrade: number = 70) => {
    const grade = getCourseGrade(studentId, courseId);
    if (grade === null) return null;
    return grade >= passingGrade;
  };

  const createCompletion = async (studentId: string, courseId: string, finalGrade: number) => {
    try {
      const completionData: CourseCompletionInsert = {
        student_id: studentId,
        course_id: courseId,
        final_grade: finalGrade,
        completed_at: new Date().toISOString(),
        hidden: false
      };

      const { data, error } = await supabase
        .from('course_completions')
        .insert(completionData)
        .select(`
          *,
          student:profiles!course_completions_student_id_fkey(
            id,
            name,
            email
          ),
          course:courses!course_completions_course_id_fkey(
            id,
            title,
            instructor_id
          )
        `)
        .single();

      if (error) {
        console.error('Error creating course completion:', error);
        return { error };
      }

      // Refresh completions after creating new one
      await fetchCompletions();
      return { data };
    } catch (error) {
      console.error('Error creating course completion:', error);
      return { error };
    }
  };

  return {
    completions,
    loading,
    getCourseCompletion,
    isCourseCompleted,
    getCourseGrade,
    isCourseApproved,
    createCompletion,
    refetch: fetchCompletions
  };
};
