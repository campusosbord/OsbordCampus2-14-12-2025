import { useState, useCallback } from 'react';
import { useSupabaseExamResults } from '@/hooks/supabase/useSupabaseExamResults';

export const useExamProgress = () => {
  const [completedExams, setCompletedExams] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const { getAllExamResults } = useSupabaseExamResults();

  const getCompletedExams = useCallback(async (studentId: string, courseId: string) => {
    try {
      setLoading(true);
      console.log('📊 Getting completed exams:', { studentId: studentId.substring(0, 8) + '...', courseId });
      
      const { data: examResults } = await getAllExamResults(studentId);
      
      if (examResults) {
        // Filter exams for the specific course and get unique exam IDs that are completed
        const courseExamIds = examResults
          .filter(result => result.courseId === courseId)
          .map(result => result.examId)
          .filter((examId, index, array) => array.indexOf(examId) === index); // Remove duplicates
        
        console.log('✅ Completed exams found:', {
          courseId,
          completedExams: courseExamIds.length,
          examIds: courseExamIds
        });
        
        setCompletedExams(courseExamIds);
        return { success: true, data: courseExamIds };
      }
      
      return { success: true, data: [] };
    } catch (error) {
      console.error('❌ Error getting completed exams:', error);
      return { success: false, data: [], error: error };
    } finally {
      setLoading(false);
    }
  }, [getAllExamResults]);

  return {
    completedExams,
    getCompletedExams,
    loading
  };
};