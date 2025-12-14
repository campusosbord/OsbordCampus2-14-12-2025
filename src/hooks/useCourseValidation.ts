
import { useMemo } from 'react';
import type { Course } from '@/contexts/LMSContext';
import { validateExamComplete, type ExamValidationError } from '@/utils/examValidationUtils';

interface ValidationError {
  type: 'exam_no_questions' | 'missing_title' | 'missing_description' | 'exam_incomplete';
  message: string;
  moduleTitle?: string;
  examTitle?: string;
  details?: ExamValidationError[];
}

export const useCourseValidation = (courseData: Course | null) => {
  const validationErrors = useMemo(() => {
    if (!courseData) return [];
    
    const errors: ValidationError[] = [];
    
    // Validar campos básicos del curso
    if (!courseData.title?.trim()) {
      errors.push({
        type: 'missing_title',
        message: 'El título del curso es obligatorio'
      });
    }
    
    if (!courseData.description?.trim()) {
      errors.push({
        type: 'missing_description',
        message: 'La descripción del curso es obligatoria'
      });
    }
    
    // Validar exámenes completos
    courseData.modules.forEach(module => {
      if (module.exams) {
        module.exams.forEach(exam => {
          // Validate if exam has questions
          if (!exam.questions || exam.questions.length === 0) {
            errors.push({
              type: 'exam_no_questions',
              message: `El examen "${exam.title}" en el módulo "${module.title}" no tiene preguntas configuradas`,
              moduleTitle: module.title,
              examTitle: exam.title
            });
          } else {
            // Validate if exam is complete
            const examErrors = validateExamComplete(exam);
            if (examErrors.length > 0) {
              errors.push({
                type: 'exam_incomplete',
                message: `El examen "${exam.title}" en el módulo "${module.title}" está incompleto`,
                moduleTitle: module.title,
                examTitle: exam.title,
                details: examErrors
              });
            }
          }
        });
      }
    });
    
    return errors;
  }, [courseData]);
  
  const hasErrors = validationErrors.length > 0;
  const hasExamErrors = validationErrors.some(error => 
    error.type === 'exam_no_questions' || error.type === 'exam_incomplete'
  );
  
  const getErrorsByType = (type: ValidationError['type']) => {
    return validationErrors.filter(error => error.type === type);
  };

  const getDetailedErrorMessage = (): string => {
    if (validationErrors.length === 0) return '';
    
    const basicErrors = validationErrors.filter(e => e.type === 'missing_title' || e.type === 'missing_description');
    const examErrors = validationErrors.filter(e => e.type === 'exam_no_questions' || e.type === 'exam_incomplete');
    
    let message = '';
    
    if (basicErrors.length > 0) {
      message += 'Información básica incompleta:\n';
      basicErrors.forEach(error => {
        message += `• ${error.message}\n`;
      });
      message += '\n';
    }
    
    if (examErrors.length > 0) {
      message += 'Exámenes incompletos:\n';
      examErrors.forEach(error => {
        message += `• ${error.message}\n`;
        if (error.details && error.details.length > 0) {
          error.details.slice(0, 2).forEach(detail => { // Show first 2 details
            message += `  - ${detail.message}\n`;
          });
          if (error.details.length > 2) {
            message += `  - Y ${error.details.length - 2} problema(s) más...\n`;
          }
        }
      });
    }
    
    return message.trim();
  };
  
  return {
    validationErrors,
    hasErrors,
    hasExamErrors,
    getErrorsByType,
    getDetailedErrorMessage,
    isValid: !hasErrors
  };
};
