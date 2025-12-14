
import { Exam } from '@/contexts/LMSContext';
import { devLog } from '@/utils/logger';

export const compareAnswers = (studentAnswer: string, correctAnswer: string): boolean => {
  if (!studentAnswer || !correctAnswer) {
    return false;
  }

  const normalizeAnswer = (answer: string): string => {
    return answer
      .toLowerCase()
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ');
  };

  const normalizedStudent = normalizeAnswer(studentAnswer);
  const normalizedCorrect = normalizeAnswer(correctAnswer);
  
  const exactMatch = studentAnswer === correctAnswer;
  const normalizedMatch = normalizedStudent === normalizedCorrect;
  const isCorrect = exactMatch || normalizedMatch;

  // Only log in development and only for debugging
  devLog.debug('Answer comparison', {
    studentAnswer: {
      original: studentAnswer,
      normalized: normalizedStudent
    },
    correctAnswer: {
      original: correctAnswer,
      normalized: normalizedCorrect
    },
    isCorrect,
    exactMatch,
    normalizedMatch
  });

  return isCorrect;
};

export const validateExamData = (exam: Exam) => {
  const errors: string[] = [];

  if (!exam) {
    errors.push('Examen no definido');
    return { isValid: false, errors };
  }

  if (!exam.id) {
    errors.push('ID del examen requerido');
  }

  if (!exam.title) {
    errors.push('Título del examen requerido');
  }

  if (!exam.questions || exam.questions.length === 0) {
    errors.push('El examen debe tener al menos una pregunta');
  } else {
    exam.questions.forEach((question, index) => {
      if (!question.id) {
        errors.push(`Pregunta ${index + 1}: ID requerido`);
      }
      if (!question.question) {
        errors.push(`Pregunta ${index + 1}: Texto requerido`);
      }
      if (!question.correctAnswer) {
        errors.push(`Pregunta ${index + 1}: Respuesta correcta requerida`);
      }
      if (!question.type || !['multiple_choice', 'text', 'true_false'].includes(question.type)) {
        errors.push(`Pregunta ${index + 1}: Tipo inválido`);
      }
    });
  }

  const isValid = errors.length === 0;
  
  if (!isValid) {
    devLog.warning('Exam validation failed', { errors });
  }

  return { isValid, errors };
};
