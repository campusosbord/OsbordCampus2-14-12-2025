
import { useState, useEffect, useRef } from 'react';
import { Exam } from '@/contexts/LMSContext';
import { useSupabaseExamAttempts } from '@/hooks/supabase/useSupabaseExamAttempts';
import { useExamAttemptValidator } from './useExamAttemptValidator';
import { toast } from 'sonner';

interface ExamProgress {
  examId: string;
  studentId: string;
  attemptNumber: number;
  answers: Record<string, string>;
  currentQuestion: number;
  timeLeft: number;
  startedAt: Date;
}

export const useExamInitialization = (
  exam: Exam,
  studentId: string,
  attemptNumber: number
) => {
  const [currentAttemptId, setCurrentAttemptId] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [isTimerInitialized, setIsTimerInitialized] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  
  const { createAttempt, getRemainingTime, isAttemptExpired, updateAttempt, updateTimeRemaining } = useSupabaseExamAttempts();
  const { validateExamAttempts } = useExamAttemptValidator();
  const initializationRef = useRef(false);

  const getProgressKey = () => `exam_progress_${studentId}_${exam.id}_attempt_${attemptNumber}`;

  const clearPreviousAttemptProgress = () => {
    for (let i = 1; i < attemptNumber; i++) {
      const previousKey = `exam_progress_${studentId}_${exam.id}_attempt_${i}`;
      localStorage.removeItem(previousKey);
    }
  };

  const getTimeFromDatabase = async (attemptId: string) => {
    try {
      const { data: remainingTime, error } = await getRemainingTime(attemptId);
      if (error) {
        console.error('Error getting time from database:', error);
        return null;
      }
      console.log('Time from database:', remainingTime);
      return remainingTime;
    } catch (error) {
      console.error('Error in getTimeFromDatabase:', error);
      return null;
    }
  };

  const checkIfAttemptExpired = async (attemptId: string) => {
    try {
      const { data: expired, error } = await isAttemptExpired(attemptId);
      if (error) {
        console.error('Error checking expiration:', error);
        return false;
      }
      return expired;
    } catch (error) {
      console.error('Error in checkIfAttemptExpired:', error);
      return false;
    }
  };

  useEffect(() => {
    if (initializationRef.current || isInitialized) return;
    
    const initializeExam = async () => {
      try {
        initializationRef.current = true;
        console.log('Initializing exam for:', { examId: exam.id, studentId, attemptNumber });

        const validation = await validateExamAttempts(
          exam.id, 
          studentId, 
          exam.maxAttempts || 2
        );

        if (!validation.canAttempt) {
          setValidationError(validation.message || 'No puedes realizar más intentos');
          setIsInitialized(true);
          return;
        }

        const currentAttemptNumber = validation.currentAttemptNumber;
        console.log('Current attempt number:', currentAttemptNumber);
        
        // Crear o recuperar el intento (la función createAttempt ahora maneja la recuperación)
        const { data: attemptData } = await createAttempt(exam.id, currentAttemptNumber);
        if (!attemptData) {
          throw new Error('No se pudo crear o recuperar el intento del examen');
        }
        
        console.log('Using attempt:', attemptData.id);
        setCurrentAttemptId(attemptData.id);
        
        // Verificar si el examen ya expiró
        const expired = await checkIfAttemptExpired(attemptData.id);
        if (expired) {
          // Marcar como abandonado y bloquear acceso
          await updateAttempt(attemptData.id, {
            status: 'abandoned',
            completed_at: new Date().toISOString()
          });
          
          setValidationError('El tiempo para este examen ha expirado. El examen ha sido marcado como no aprobado.');
          setIsInitialized(true);
          return;
        }
        
        // PRIORIZAR LA BASE DE DATOS: Obtener tiempo desde la base de datos PRIMERO
        const dbTimeRemaining = await getTimeFromDatabase(attemptData.id);
        console.log('DB time remaining:', dbTimeRemaining);
        
        // Obtener progreso de localStorage como respaldo
        const progressKey = getProgressKey();
        const savedProgress = localStorage.getItem(progressKey);
        
        if (dbTimeRemaining !== null && dbTimeRemaining > 0) {
          // Usar tiempo de la base de datos como fuente principal
          console.log('Using database time:', dbTimeRemaining);
          
          if (savedProgress) {
            try {
              const progress: ExamProgress = JSON.parse(savedProgress);
              setAnswers(progress.answers);
              setCurrentQuestion(progress.currentQuestion);
              toast.success('Progreso restaurado desde la base de datos');
            } catch (error) {
              console.error('Error parsing saved progress:', error);
            }
          }
          
          setTimeLeft(dbTimeRemaining);
          setIsTimerInitialized(true);
          
        } else if (savedProgress) {
          // Solo usar localStorage si no hay tiempo en BD
          try {
            const progress: ExamProgress = JSON.parse(savedProgress);
            console.log('Using localStorage time:', progress.timeLeft);
            
            setAnswers(progress.answers);
            setCurrentQuestion(progress.currentQuestion);
            setTimeLeft(progress.timeLeft);
            setIsTimerInitialized(true);
            
            // Sincronizar con la base de datos
            await updateTimeRemaining(attemptData.id, progress.timeLeft);
            
            toast.success('Progreso restaurado desde localStorage');
          } catch (error) {
            console.error('Error loading progress, starting fresh:', error);
            await initializeNewExam(currentAttemptNumber, attemptData.id);
          }
        } else {
          // Inicializar nuevo examen
          await initializeNewExam(currentAttemptNumber, attemptData.id);
        }
        
        clearPreviousAttemptProgress();
        
      } catch (error) {
        console.error('Error initializing exam:', error);
        setValidationError('Error al inicializar el examen');
        toast.error('Error al inicializar el examen');
      } finally {
        setIsInitialized(true);
      }
    };

    const initializeNewExam = async (attemptNum: number, attemptId: string) => {
      try {
        console.log('Initializing new exam');
        
        // Calcular tiempo inicial desde la duración del examen
        const durationMatch = exam.duration.match(/(\d+)/);
        const minutes = durationMatch ? parseInt(durationMatch[1]) : 30;
        const initialTimeLeft = minutes * 60;
        
        console.log('New exam time:', initialTimeLeft);
        
        setTimeLeft(initialTimeLeft);
        setIsTimerInitialized(true);
        
        // Guardar tiempo inicial en la base de datos
        await updateTimeRemaining(attemptId, initialTimeLeft);
        
        toast.success('Examen iniciado correctamente');
        
      } catch (error) {
        console.error('Error creating new exam:', error);
        setValidationError('Error al iniciar el examen');
        toast.error('Error al iniciar el examen');
      }
    };

    initializeExam();
  }, [exam.id, studentId, attemptNumber]);

  return {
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
  };
};
