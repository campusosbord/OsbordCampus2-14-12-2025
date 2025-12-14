
import { useMemo } from 'react';
import { useExamAverageCalculator } from './useExamAverageCalculator';
import { useValidExams } from '../useValidExams';
import type { Module } from '@/contexts/LMSContext';

interface ExamResult {
  examId: string;
  studentId: string;
  percentage: number;
  attemptNumber?: number;
}

interface ExamCompletionRequirements {
  canFinishCourse: boolean;
  mustUseRemainingAttempts: boolean;
  averageGrade: number;
  reason: string;
  hasAttemptedAllExams: boolean;
  remainingAttempts: { examId: string; attempts: number }[];
}

export const useExamCompletionRequirements = (
  modules: Module[], // FIXED: Use proper Module[] type
  examResults: ExamResult[],
  studentId: string,
  passingGrade: number = 70
): ExamCompletionRequirements => {
  // Solo considerar exámenes válidos (con preguntas)
  const { validExams } = useValidExams(modules);
  const validExamIds = validExams.map(exam => exam.id);
  
  const { averageGrade, hasAttemptedAllExams, examGrades } = useExamAverageCalculator(
    validExamIds, 
    examResults, 
    studentId
  );

  return useMemo(() => {
    // Si no hay exámenes válidos, el curso se puede completar inmediatamente
    if (validExams.length === 0) {
      console.log('🎯 No valid exams found - course can be completed immediately');
      return {
        canFinishCourse: true,
        mustUseRemainingAttempts: false,
        averageGrade: 100,
        reason: '✅ Curso sin exámenes válidos - Completado',
        hasAttemptedAllExams: true,
        remainingAttempts: []
      };
    }

    if (!studentId) {
      return {
        canFinishCourse: false,
        mustUseRemainingAttempts: false,
        averageGrade: 0,
        reason: 'No se encontró información del estudiante',
        hasAttemptedAllExams: false,
        remainingAttempts: []
      };
    }

    // Calcular intentos restantes solo para exámenes válidos
    const remainingAttempts = validExams.map(exam => {
      const examAttempts = examResults.filter(
        result => result.examId === exam.id && result.studentId === studentId
      );
      
      // Si el examen ya está aprobado, no hay intentos restantes
      const bestScore = examAttempts.length > 0 ? 
        Math.max(...examAttempts.map(attempt => attempt.percentage || 0)) : 0;
      
      if (bestScore >= passingGrade) {
        return {
          examId: exam.id,
          attempts: 0 // Sin intentos restantes para exámenes aprobados
        };
      }
      
      // Solo contar intentos restantes para exámenes no aprobados
      const uniqueAttempts = new Set(
        examAttempts.map(attempt => attempt.attemptNumber || 1)
      ).size;
      
      const maxAttempts = exam.maxAttempts || 2;
      return {
        examId: exam.id,
        attempts: Math.max(0, maxAttempts - uniqueAttempts)
      };
    });

    // Verificar si hay intentos restantes SOLO en exámenes no aprobados
    const unapprovedExamsWithRemainingAttempts = remainingAttempts.filter(exam => {
      const examGrade = examGrades[exam.examId];
      const isApproved = examGrade >= passingGrade;
      return !isApproved && exam.attempts > 0;
    });

    const hasRemainingAttemptsInUnapprovedExams = unapprovedExamsWithRemainingAttempts.length > 0;

    console.log('🔍 Exam completion requirements analysis (FIXED FOR VALID EXAMS):', {
      studentId: studentId.substring(0, 8) + '...',
      totalValidExams: validExams.length,
      totalModuleExams: modules.reduce((total, module) => total + (module.exams?.length || 0), 0),
      averageGrade: averageGrade.toFixed(1),
      passingGrade,
      hasAttemptedAllExams,
      attemptedExams: Object.keys(examGrades).length,
      examGrades,
      remainingAttempts,
      unapprovedExamsWithRemainingAttempts: unapprovedExamsWithRemainingAttempts.length,
      hasRemainingAttemptsInUnapprovedExams
    });

    // CRITICAL FIX: Si no has intentado TODOS los exámenes VÁLIDOS, NO puedes finalizar
    if (!hasAttemptedAllExams) {
      const unattemptedExamsCount = validExams.length - Object.keys(examGrades).length;
      return {
        canFinishCourse: false,
        mustUseRemainingAttempts: true,
        averageGrade,
        reason: `Debes completar todos los exámenes válidos. Te faltan ${unattemptedExamsCount} examen${unattemptedExamsCount > 1 ? 'es' : ''} por intentar`,
        hasAttemptedAllExams: false,
        remainingAttempts
      };
    }

    // LÓGICA PRINCIPAL: Solo después de intentar todos los exámenes válidos, verificar promedio
    if (hasAttemptedAllExams && averageGrade >= passingGrade) {
      console.log('✅ Course can be finished - all valid exams attempted and passing average achieved:', {
        averageGrade: averageGrade.toFixed(1),
        passingGrade,
        reason: 'All valid exams attempted with passing average'
      });
      
      return {
        canFinishCourse: true,
        mustUseRemainingAttempts: false,
        averageGrade,
        reason: `✅ Aprobado con promedio: ${averageGrade.toFixed(1)}% (≥${passingGrade}%)`,
        hasAttemptedAllExams,
        remainingAttempts
      };
    }

    // NUEVA LÓGICA: Si todos los exámenes válidos intentados están aprobados individualmente Y se han intentado todos
    const allAttemptedExamsApproved = Object.entries(examGrades).every(([examId, grade]) => {
      const isApproved = grade >= passingGrade;
      console.log(`📊 Valid Exam ${examId}: ${grade.toFixed(1)}% (${isApproved ? 'APPROVED' : 'NOT APPROVED'})`);
      return isApproved;
    });

    if (allAttemptedExamsApproved && hasAttemptedAllExams) {
      console.log('✅ All valid exams are attempted and approved individually');
      
      return {
        canFinishCourse: true,
        mustUseRemainingAttempts: false,
        averageGrade,
        reason: `✅ Todos los exámenes válidos aprobados. Promedio: ${averageGrade.toFixed(1)}%`,
        hasAttemptedAllExams,
        remainingAttempts
      };
    }

    // FIXED: Si el promedio está por debajo pero tienes intentos restantes en exámenes NO aprobados
    if (hasAttemptedAllExams && averageGrade < passingGrade && hasRemainingAttemptsInUnapprovedExams) {
      return {
        canFinishCourse: false,
        mustUseRemainingAttempts: true,
        averageGrade,
        reason: `Promedio: ${averageGrade.toFixed(1)}% (<${passingGrade}%). Puedes mejorar exámenes no aprobados`,
        hasAttemptedAllExams,
        remainingAttempts
      };
    }

    // CRITICAL FIX: Si has intentado todos los exámenes válidos y NO quedan intentos, SIEMPRE permitir finalizar
    if (hasAttemptedAllExams && !hasRemainingAttemptsInUnapprovedExams) {
      console.log('✅ All valid exams attempted, no remaining attempts - allowing course completion');
      return {
        canFinishCourse: true,
        mustUseRemainingAttempts: false,
        averageGrade,
        reason: averageGrade >= passingGrade 
          ? `✅ Aprobado: ${averageGrade.toFixed(1)}% (≥${passingGrade}%)`
          : `⚠️ Intentos agotados. Promedio final: ${averageGrade.toFixed(1)}%`,
        hasAttemptedAllExams,
        remainingAttempts
      };
    }

    // Fallback: no permitir finalización
    return {
      canFinishCourse: false,
      mustUseRemainingAttempts: true,
      averageGrade,
      reason: `Promedio insuficiente: ${averageGrade.toFixed(1)}% (<${passingGrade}%)`,
      hasAttemptedAllExams,
      remainingAttempts
    };
  }, [validExams, examResults, studentId, passingGrade, averageGrade, hasAttemptedAllExams, examGrades]);
};
