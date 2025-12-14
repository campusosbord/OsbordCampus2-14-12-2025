
import { useMemo } from 'react';

interface ExamResult {
  examId: string;
  studentId: string;
  percentage: number;
  attemptNumber?: number;
}

interface ExamAverageResult {
  averageGrade: number;
  examCount: number;
  hasAttemptedAllExams: boolean;
  examGrades: Record<string, number>;
  completedExamCount: number;
}

export const useExamAverageCalculator = (
  examIds: string[],
  examResults: ExamResult[],
  studentId: string
): ExamAverageResult => {
  return useMemo(() => {
    if (!studentId || examIds.length === 0) {
      return {
        averageGrade: 0,
        examCount: 0,
        hasAttemptedAllExams: false,
        examGrades: {},
        completedExamCount: 0
      };
    }

    const studentResults = examResults.filter(result => result.studentId === studentId);
    
    // Get the best score for each exam - ahora con mejor manejo de duplicados
    const examGrades: Record<string, number> = {};
    
    examIds.forEach(examId => {
      const examAttempts = studentResults.filter(result => result.examId === examId);
      if (examAttempts.length > 0) {
        // Get the highest percentage for this exam (mejor resultado)
        const bestScore = Math.max(...examAttempts.map(attempt => attempt.percentage || 0));
        examGrades[examId] = bestScore;
      }
    });

    const attemptedExamCount = Object.keys(examGrades).length;
    const hasAttemptedAllExams = attemptedExamCount === examIds.length;
    
    // FIXED: Calculate average considering ALL exams in the course, not just attempted ones
    // If an exam hasn't been attempted, it counts as 0% for average calculation
    let totalGrade = 0;
    examIds.forEach(examId => {
      totalGrade += examGrades[examId] || 0; // Use 0 if exam not attempted
    });
    
    // Average is based on ALL exams, not just attempted ones
    const averageGrade = examIds.length > 0 ? totalGrade / examIds.length : 0;

    console.log('📊 Exam Average Calculation (FIXED):', {
      studentId: studentId.substring(0, 8) + '...',
      totalExams: examIds.length,
      attemptedExams: attemptedExamCount,
      examGrades,
      averageGrade: averageGrade.toFixed(1),
      hasAttemptedAllExams,
      calculation: `${totalGrade}/${examIds.length} = ${averageGrade.toFixed(1)}%`
    });

    return {
      averageGrade,
      examCount: examIds.length,
      hasAttemptedAllExams,
      examGrades,
      completedExamCount: attemptedExamCount
    };
  }, [examIds, examResults, studentId]);
};
