import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ExamHeader } from './exam/ExamHeader';
import { ExamProgress } from './exam/ExamProgress';
import { ExamQuestion } from './exam/ExamQuestion';
import { ExamNavigation } from './exam/ExamNavigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { Exam } from '@/contexts/LMSContext';
import { useSupabaseExamAttempts } from '@/hooks/supabase/useSupabaseExamAttempts';
import { useSupabaseExamAnswers } from '@/hooks/supabase/useSupabaseExamAnswers';
import { useExamInitialization } from '@/hooks/exam/useExamInitialization';
import { useExamAnswerHandler } from '@/hooks/exam/useExamAnswerHandler';
import { useExamProgressSaver } from '@/hooks/exam/useExamProgressSaver';
import { compareAnswers, validateExamData } from '@/utils/examDataValidator';

interface ExamResult {
  examId: string;
  studentId: string;
  answers: Record<string, string>;
  score: number;
  percentage: number;
  completedAt: Date;
}

interface ExamTakingProps {
  exam: Exam;
  studentId: string;
  onComplete: (result: ExamResult) => void;
  onCancel: () => void;
  attemptNumber: number;
  maxAttempts: number;
}

export const ExamTaking = ({ 
  exam, 
  studentId, 
  onComplete, 
  onCancel, 
  attemptNumber, 
  maxAttempts 
}: ExamTakingProps) => {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { updateAttempt, updateTimeRemaining } = useSupabaseExamAttempts();
  const { batchSaveAnswers } = useSupabaseExamAnswers();

  // Validate exam data once on initialization
  useEffect(() => {
    const validation = validateExamData(exam);
    if (!validation.isValid) {
      console.error('Critical exam validation errors:', validation.errors);
      if (validation.errors.length > 0) {
        toast.error(`Error crítico: ${validation.errors[0]}`);
      }
    }
  }, [exam.id]);

  const {
    currentAttemptId,
    timeLeft,
    setTimeLeft,
    answers,
    setAnswers,
    currentQuestion,
    setCurrentQuestion,
    isTimerInitialized,
    isInitialized,
    validationError,
    getProgressKey
  } = useExamInitialization(exam, studentId, attemptNumber);

  const { handleAnswerChange } = useExamAnswerHandler(exam, currentAttemptId, answers, setAnswers);

  const handleQuestionAnswerChange = useCallback((answer: string) => {
    const question = exam.questions[currentQuestion];
    if (question) {
      handleAnswerChange(question.id, answer);
    }
  }, [handleAnswerChange, exam.questions, currentQuestion]);

  useExamProgressSaver(
    exam,
    studentId,
    attemptNumber,
    answers,
    currentQuestion,
    timeLeft,
    isTimerInitialized,
    isSubmitted,
    getProgressKey,
    currentAttemptId
  );

  const calculateScore = useMemo(() => {
    return () => {
      let correctAnswers = 0;
      let totalPoints = 0;
      let earnedPoints = 0;

      exam.questions.forEach((question) => {
        const questionPoints = question.points || 1;
        totalPoints += questionPoints;
        
        const studentAnswer = answers[question.id] || '';
        const correctAnswer = question.correctAnswer || '';
        
        const isCorrect = compareAnswers(studentAnswer, correctAnswer);
        
        if (isCorrect) {
          correctAnswers++;
          earnedPoints += questionPoints;
        }
      });

      const percentage = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;

      return {
        correct: correctAnswers,
        total: exam.questions.length,
        score: earnedPoints,
        maxScore: totalPoints,
        percentage
      };
    };
  }, [answers, exam.questions, exam.id, studentId]);

  // Timer effect with automatic failure on time expiry
  useEffect(() => {
    if (!isTimerInitialized || timeLeft <= 0 || isSubmitted) return;

    const timer = setTimeout(() => {
      const newTimeLeft = timeLeft - 1;
      setTimeLeft(newTimeLeft);
      
      // Save time to database every 30 seconds
      if (newTimeLeft % 30 === 0 && currentAttemptId) {
        updateTimeRemaining(currentAttemptId, newTimeLeft);
      }
      
      if (newTimeLeft <= 0) {
        toast.error('¡Tiempo agotado! El examen ha sido reprobado automáticamente.');
        handleTimeExpired();
      } else if (newTimeLeft === 60) {
        toast.warning('¡Solo queda 1 minuto!', { duration: 5000 });
      } else if (newTimeLeft === 300) {
        toast.warning('¡Solo quedan 5 minutos!', { duration: 5000 });
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [timeLeft, isSubmitted, isTimerInitialized, currentAttemptId]);

  const handleTimeExpired = useCallback(async () => {
    if (isSubmitted || isSubmitting || !currentAttemptId) return;
    
    setIsSubmitting(true);
    
    try {
      // Save final answers
      const finalAnswers = exam.questions.map((question) => {
        const studentAnswer = answers[question.id] || '';
        const isCorrect = compareAnswers(studentAnswer, question.correctAnswer);
        
        return {
          questionId: question.id,
          answer: studentAnswer,
          isCorrect
        };
      });

      await batchSaveAnswers(currentAttemptId, finalAnswers);

      // Mark as completed with 0 score due to time expiry
      await updateAttempt(currentAttemptId, {
        score: 0,
        percentage: 0,
        status: 'completed',
        completed_at: new Date().toISOString(),
        time_remaining: 0
      });
      
      const result: ExamResult = {
        examId: exam.id,
        studentId,
        answers,
        score: 0,
        percentage: 0,
        completedAt: new Date(),
      };
      
      const progressKey = getProgressKey();
      localStorage.removeItem(progressKey);
      
      setIsSubmitted(true);

      toast.error('Examen reprobado por tiempo agotado (0%)');
      
      await onComplete(result);
      
    } catch (error) {
      console.error('Error handling time expired:', error);
      toast.error('Error al procesar el examen por tiempo agotado');
    }
  }, [isSubmitted, isSubmitting, currentAttemptId, exam, answers, studentId, onComplete, getProgressKey]);

  const handleSubmit = useCallback(async () => {
    if (isSubmitted || isSubmitting) return;
    
    setIsSubmitting(true);
    
    try {
      if (!currentAttemptId) {
        console.error('No attempt ID available for submission');
        toast.error('Error: No se pudo identificar el intento del examen');
        setIsSubmitting(false);
        return;
      }

      const finalAnswers = exam.questions.map((question) => {
        const studentAnswer = answers[question.id] || '';
        const isCorrect = compareAnswers(studentAnswer, question.correctAnswer);
        
        return {
          questionId: question.id,
          answer: studentAnswer,
          isCorrect
        };
      });

      const { error: batchError } = await batchSaveAnswers(currentAttemptId, finalAnswers);
      
      if (batchError) {
        console.error('Error saving final answers:', batchError);
        toast.error('Error al guardar respuestas finales');
        throw batchError;
      }

      const scoreData = calculateScore();

      const { error: updateError } = await updateAttempt(currentAttemptId, {
        score: scoreData.score,
        percentage: scoreData.percentage,
        status: 'completed',
        completed_at: new Date().toISOString(),
        time_remaining: timeLeft
      });

      if (updateError) {
        console.error('Error updating attempt:', updateError);
        toast.error('Error al finalizar el examen');
        throw updateError;
      }
      
      const result: ExamResult = {
        examId: exam.id,
        studentId,
        answers,
        score: scoreData.score,
        percentage: scoreData.percentage,
        completedAt: new Date(),
      };
      
      const progressKey = getProgressKey();
      localStorage.removeItem(progressKey);
      
      setIsSubmitted(true);

      toast.success(`¡Examen completado! Calificación: ${scoreData.percentage}%`);
      
      await onComplete(result);
      
    } catch (error) {
      console.error('Error submitting exam:', error);
      setIsSubmitting(false);
      toast.error('Error al enviar el examen. Por favor, inténtalo de nuevo.');
    }
  }, [isSubmitted, isSubmitting, answers, calculateScore, exam.id, exam.questions, studentId, onComplete, getProgressKey, currentAttemptId, updateAttempt, batchSaveAnswers, timeLeft]);

  const handleCancel = useCallback(() => {
    toast.info('Examen pausado. Tu progreso y tiempo restante han sido guardados.');
    onCancel();
  }, [onCancel]);

  if (!isInitialized) {
    return (
      <div className="w-full max-w-4xl mx-auto p-4">
        <Card>
          <CardContent className="p-6 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p>Inicializando examen...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (validationError) {
    return (
      <div className="w-full max-w-4xl mx-auto p-4">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-6 text-center">
            <AlertTriangle className="h-12 w-12 text-red-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-red-800 mb-2">No puedes realizar el examen</h3>
            <p className="text-red-700 mb-4">{validationError}</p>
            <Button onClick={handleCancel} variant="outline">
              Volver al Curso
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const question = exam.questions[currentQuestion];

  if (!question) {
    return (
      <div className="w-full max-w-4xl mx-auto p-4">
        <Card>
          <CardContent className="p-6 text-center">
            <AlertTriangle className="h-12 w-12 text-yellow-600 mx-auto mb-4" />
            <p className="mb-4">No hay preguntas disponibles en este examen.</p>
            <Button onClick={handleCancel}>Volver</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 p-4">
      <ExamHeader
        title={exam.title}
        description={exam.description}
        timeLeft={timeLeft}
        onCancel={handleCancel}
      />

      {attemptNumber > 1 && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-sm">
            Este es tu intento #{attemptNumber} de {maxAttempts}. 
            {attemptNumber === maxAttempts && " Este es tu último intento."}
          </AlertDescription>
        </Alert>
      )}

      <ExamProgress
        currentQuestion={currentQuestion}
        totalQuestions={exam.questions.length}
      />

      <ExamQuestion
        question={question}
        answer={answers[question.id] || ''}
        onAnswerChange={handleQuestionAnswerChange}
      />

      <ExamNavigation
        currentQuestion={currentQuestion}
        totalQuestions={exam.questions.length}
        onPrevious={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
        onNext={() => setCurrentQuestion(Math.min(exam.questions.length - 1, currentQuestion + 1))}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        isSubmitted={isSubmitted}
      />
    </div>
  );
};
