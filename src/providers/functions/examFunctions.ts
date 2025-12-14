
import type { ExamResult } from '@/contexts/types';

export const createExamFunctions = (
  examResults: ExamResult[],
  setExamResults: React.Dispatch<React.SetStateAction<ExamResult[]>>
) => {
  const addExamResult = (result: Omit<ExamResult, 'id'>) => {
    const newResult: ExamResult = {
      ...result,
      id: Date.now().toString()
    };
    setExamResults(prev => [...prev, newResult]);
  };

  const getExamResults = (studentId: string, examId?: string) => {
    return examResults.filter(result => result.studentId === studentId && (!examId || result.examId === examId));
  };

  return {
    addExamResult,
    getExamResults,
  };
};
