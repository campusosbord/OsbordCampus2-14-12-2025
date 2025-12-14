
import type { Exam, ExamQuestion } from '@/contexts/LMSContext';

export interface ExamValidationError {
  type: 'missing_title' | 'missing_description' | 'no_questions' | 'question_missing_text' | 'question_missing_correct_answer' | 'question_empty_options' | 'question_invalid_type';
  message: string;
  examTitle?: string;
  questionIndex?: number;
}

export const validateExamQuestion = (question: ExamQuestion, questionIndex: number, examTitle: string): ExamValidationError[] => {
  const errors: ExamValidationError[] = [];

  // Validate question text
  if (!question.question || question.question.trim() === '') {
    errors.push({
      type: 'question_missing_text',
      message: `Pregunta ${questionIndex + 1} en "${examTitle}": El texto de la pregunta es obligatorio`,
      examTitle,
      questionIndex
    });
  }

  // Validate correct answer
  if (!question.correctAnswer || question.correctAnswer.trim() === '') {
    errors.push({
      type: 'question_missing_correct_answer',
      message: `Pregunta ${questionIndex + 1} en "${examTitle}": Debe seleccionar una respuesta correcta`,
      examTitle,
      questionIndex
    });
  }

  // Validate multiple choice options
  if (question.type === 'multiple_choice') {
    if (!question.options || question.options.length === 0) {
      errors.push({
        type: 'question_empty_options',
        message: `Pregunta ${questionIndex + 1} en "${examTitle}": Las preguntas de opción múltiple deben tener opciones`,
        examTitle,
        questionIndex
      });
    } else {
      const hasEmptyOptions = question.options.some(option => !option || option.trim() === '');
      if (hasEmptyOptions) {
        errors.push({
          type: 'question_empty_options',
          message: `Pregunta ${questionIndex + 1} en "${examTitle}": Todas las opciones deben tener contenido`,
          examTitle,
          questionIndex
        });
      }
    }
  }

  return errors;
};

export const validateExamComplete = (exam: Exam): ExamValidationError[] => {
  const errors: ExamValidationError[] = [];

  // Validate basic exam fields
  if (!exam.title || exam.title.trim() === '') {
    errors.push({
      type: 'missing_title',
      message: `El examen debe tener un título`,
      examTitle: exam.title
    });
  }

  if (!exam.description || exam.description.trim() === '') {
    errors.push({
      type: 'missing_description',
      message: `El examen "${exam.title}" debe tener una descripción`,
      examTitle: exam.title
    });
  }

  // Validate questions exist
  if (!exam.questions || exam.questions.length === 0) {
    errors.push({
      type: 'no_questions',
      message: `El examen "${exam.title}" debe tener al menos una pregunta`,
      examTitle: exam.title
    });
    return errors; // Return early if no questions
  }

  // Validate each question
  exam.questions.forEach((question, index) => {
    const questionErrors = validateExamQuestion(question, index, exam.title);
    errors.push(...questionErrors);
  });

  return errors;
};

export const isExamReadyForStudents = (exam: Exam): boolean => {
  const errors = validateExamComplete(exam);
  return errors.length === 0;
};
