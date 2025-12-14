
import { useState, useEffect } from 'react';
import { ExamResult } from '@/contexts/types';
import { useSupabaseExamResults } from '@/hooks/supabase/useSupabaseExamResults';

export const useExamResults = (initialResults: ExamResult[] = []) => {
  const [examResults, setExamResults] = useState<ExamResult[]>(initialResults);
  const [lastFetchTime, setLastFetchTime] = useState<number>(0);
  const { getExamResults: getSupabaseResults, getAllExamResults: getAllSupabaseResults } = useSupabaseExamResults();

  const addExamResult = (resultData: Omit<ExamResult, 'id'>) => {
    const newResult: ExamResult = {
      ...resultData,
      id: Date.now().toString(),
    };
    setExamResults(prev => [...prev, newResult]);
    console.log('Exam result added locally (fallback):', newResult);
  };

  const getExamResults = async (studentId: string, examId?: string, forceRefresh: boolean = false) => {
    try {
      const now = Date.now();
      const cacheExpiry = 5000; // 5 seconds cache
      
      // Skip cache if force refresh or cache expired
      if (!forceRefresh && (now - lastFetchTime) < cacheExpiry) {
        const localResults = examResults.filter(result => {
          if (examId) {
            return result.studentId === studentId && result.examId === examId;
          }
          return result.studentId === studentId;
        });
        return localResults;
      }
      
      console.log('🔍 Getting exam results - prioritizing Supabase:', { studentId, examId, forceRefresh });
      
      // First, try to get results from Supabase
      const { data: supabaseResults, error } = await getSupabaseResults(studentId, examId);
      
      if (!error && supabaseResults && supabaseResults.length > 0) {
        console.log('✅ Using Supabase exam results:', {
          studentId,
          examId,
          count: supabaseResults.length
        });
        
        // Convert Supabase results to local format
        const convertedResults = supabaseResults.map(result => ({
          id: result.id,
          examId: result.examId,
          studentId: result.studentId,
          courseId: result.courseId,
          answers: result.answers,
          score: result.score,
          percentage: result.percentage,
          completedAt: result.completedAt
        }));
        
        // Update cache
        setLastFetchTime(now);
        
        return convertedResults;
      }
      
      // Fallback to local results if Supabase fails or has no data
      console.log('⚠️ Falling back to local exam results');
      const localResults = examResults.filter(result => {
        if (examId) {
          return result.studentId === studentId && result.examId === examId;
        }
        return result.studentId === studentId;
      });
      
      console.log('📋 Using local exam results:', { studentId, examId, count: localResults.length });
      return localResults;
      
    } catch (error) {
      console.error('❌ Error fetching exam results, using local fallback:', error);
      
      // Fallback to local results in case of error
      const localResults = examResults.filter(result => {
        if (examId) {
          return result.studentId === studentId && result.examId === examId;
        }
        return result.studentId === studentId;
      });
      
      return localResults;
    }
  };

  const getAllExamResults = async (studentId: string, forceRefresh: boolean = false) => {
    try {
      console.log('🔍 Getting all exam results for student:', studentId);
      
      const { data: supabaseResults, error } = await getAllSupabaseResults(studentId);
      
      if (!error && supabaseResults && supabaseResults.length > 0) {
        console.log('✅ Using Supabase results for all exams:', {
          studentId,
          count: supabaseResults.length
        });
        
        // Convert and return Supabase results
        const converted = supabaseResults.map(result => ({
          id: result.id,
          examId: result.examId,
          studentId: result.studentId,
          courseId: result.courseId,
          answers: result.answers,
          score: result.score,
          percentage: result.percentage,
          completedAt: result.completedAt
        }));
        
        // Update cache timestamp
        if (forceRefresh) {
          setLastFetchTime(Date.now());
        }
        
        return converted;
      }
      
      // Fallback to local results
      const localResults = examResults.filter(result => result.studentId === studentId);
      console.log('📋 Using local results for all exams:', { studentId, count: localResults.length });
      return localResults;
      
    } catch (error) {
      console.error('❌ Error getting all exam results:', error);
      return examResults.filter(result => result.studentId === studentId);
    }
  };

  // Add method to force refresh
  const refreshExamResults = () => {
    setLastFetchTime(0);
    console.log('🔄 Exam results cache invalidated');
  };

  return {
    examResults,
    setExamResults,
    addExamResult,
    getExamResults,
    getAllExamResults,
    refreshExamResults,
  };
};
