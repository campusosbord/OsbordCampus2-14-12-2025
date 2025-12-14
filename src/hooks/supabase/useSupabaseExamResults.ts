
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface ExamResultData {
  id: string;
  examId: string;
  studentId: string;
  courseId: string;
  answers: Record<string, string>;
  score: number;
  percentage: number;
  completedAt: Date;
  attemptNumber: number;
}

export const useSupabaseExamResults = () => {
  const [loading, setLoading] = useState(false);

  const getExamResults = async (studentId: string, examId?: string) => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('exam_attempts')
        .select(`
          id,
          exam_id,
          student_id,
          attempt_number,
          score,
          percentage,
          completed_at,
          updated_at,
          status,
          exams!inner(
            id,
            module_id,
            modules!inner(
              id,
              course_id
            )
          ),
          exam_answers(
            question_id,
            answer
          )
        `)
        .eq('student_id', studentId)
        .eq('status', 'completed')
        .order('completed_at', { ascending: false })
        .order('attempt_number', { ascending: false });

      if (examId) {
        query = query.eq('exam_id', examId);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching exam results:', error);
        throw error;
      }

      const results: ExamResultData[] = (data || []).map(attempt => {
        const answersMap: Record<string, string> = {};
        if (attempt.exam_answers) {
          attempt.exam_answers.forEach((answer: any) => {
            answersMap[answer.question_id] = answer.answer;
          });
        }

        const result = {
          id: attempt.id,
          examId: attempt.exam_id,
          studentId: attempt.student_id,
          courseId: attempt.exams.modules.course_id,
          answers: answersMap,
          score: attempt.score || 0,
          percentage: attempt.percentage || 0,
          completedAt: new Date(attempt.completed_at || attempt.updated_at),
          attemptNumber: attempt.attempt_number
        };

        // Validation for suspicious data
        if (!result.completedAt || isNaN(result.completedAt.getTime())) {
          console.warn('Invalid completion date for result:', result);
        }
        if (!result.attemptNumber || result.attemptNumber < 1) {
          console.warn('Invalid attempt number for result:', result);
        }

        return result;
      });

      const validResults = results.filter(result => {
        const isValid = result.id && result.examId && result.studentId && 
                       result.completedAt && !isNaN(result.completedAt.getTime()) &&
                       result.attemptNumber > 0;
        
        if (!isValid) {
          console.warn('Filtering out invalid result:', result);
        }
        
        return isValid;
      });

      validResults.sort((a, b) => {
        const dateComparison = b.completedAt.getTime() - a.completedAt.getTime();
        if (dateComparison !== 0) return dateComparison;
        return b.attemptNumber - a.attemptNumber;
      });

      return { data: validResults, error: null };
    } catch (error) {
      console.error('Error in getExamResults:', error);
      return { data: [], error };
    } finally {
      setLoading(false);
    }
  };

  const getAllExamResults = async (studentId: string) => {
    return await getExamResults(studentId);
  };

  return {
    loading,
    getExamResults,
    getAllExamResults,
  };
};
