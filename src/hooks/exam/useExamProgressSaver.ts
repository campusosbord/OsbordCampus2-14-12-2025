
import { useEffect, useRef } from 'react';
import { Exam } from '@/contexts/LMSContext';
import { useSupabaseExamAttempts } from '@/hooks/supabase/useSupabaseExamAttempts';

interface ExamProgress {
  examId: string;
  studentId: string;
  attemptNumber: number;
  answers: Record<string, string>;
  currentQuestion: number;
  timeLeft: number;
  startedAt: Date;
}

export const useExamProgressSaver = (
  exam: Exam,
  studentId: string,
  attemptNumber: number,
  answers: Record<string, string>,
  currentQuestion: number,
  timeLeft: number,
  isTimerInitialized: boolean,
  isSubmitted: boolean,
  getProgressKey: () => string,
  currentAttemptId: string | null
) => {
  const saveTimeoutRef = useRef<NodeJS.Timeout>();
  const lastSavedRef = useRef<string>('');
  const dbSaveTimeoutRef = useRef<NodeJS.Timeout>();
  const lastDbSaveTimeRef = useRef<number>(0);
  const { updateTimeRemaining } = useSupabaseExamAttempts();
  const currentTimeRef = useRef(timeLeft);

  // Mantener referencia actual del tiempo
  useEffect(() => {
    currentTimeRef.current = timeLeft;
  }, [timeLeft]);

  // **CRÍTICO**: Listener para beforeunload - guardar tiempo antes de salir
  useEffect(() => {
    if (!isTimerInitialized || isSubmitted || !currentAttemptId) return;

    const handleBeforeUnload = () => {
      const currentTime = currentTimeRef.current;
      if (currentTime > 0) {
        console.log('Page unloading, saving time via navigator.sendBeacon:', currentTime);
        
        // Usar navigator.sendBeacon para garantizar que se envíe antes de cerrar
        const url = `https://pzljqhgzhbsviskivldx.supabase.co/functions/v1/exam-heartbeat`;
        const data = JSON.stringify({
          attempt_id: currentAttemptId,
          remaining_seconds: currentTime
        });
        
        if (navigator.sendBeacon) {
          navigator.sendBeacon(url, data);
        } else {
          // Fallback síncrono para navegadores antiguos
          try {
            const xhr = new XMLHttpRequest();
            xhr.open('POST', url, false); // síncrono
            xhr.setRequestHeader('Content-Type', 'application/json');
            xhr.send(data);
          } catch (error) {
            console.error('Error in fallback save:', error);
          }
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
    };
  }, [isTimerInitialized, isSubmitted, currentAttemptId]);

  // Guardado regular mejorado - más frecuente en BD
  useEffect(() => {
    if (!isTimerInitialized || isSubmitted || !currentAttemptId) return;

    // Create a hash of current state to avoid unnecessary saves
    const currentState = JSON.stringify({
      answers: Object.keys(answers).length,
      currentQuestion,
      timeLeft: Math.floor(timeLeft / 5) * 5 // Round to 5s para mayor precisión
    });

    if (currentState === lastSavedRef.current) return;
    lastSavedRef.current = currentState;

    // Guardar en localStorage (solo para respuestas y pregunta actual)
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      const progressKey = getProgressKey();
      const progress: ExamProgress = {
        examId: exam.id,
        studentId,
        attemptNumber,
        answers,
        currentQuestion,
        timeLeft, // Solo para backup, BD es la fuente de verdad
        startedAt: new Date()
      };
      
      localStorage.setItem(progressKey, JSON.stringify(progress));
      console.log('Progress saved to localStorage (answers/question only)');
    }, 300); // Más rápido para respuestas

    // **CRÍTICO**: Guardar tiempo en BD más frecuentemente (cada 2 segundos)
    const now = Date.now();
    const timeSinceLastDbSave = now - lastDbSaveTimeRef.current;
    
    if (timeSinceLastDbSave >= 2000) { // Reducido de 3s a 2s
      if (dbSaveTimeoutRef.current) {
        clearTimeout(dbSaveTimeoutRef.current);
      }

      dbSaveTimeoutRef.current = setTimeout(async () => {
        try {
          console.log('Heartbeat: Saving time to database:', timeLeft);
          const result = await updateTimeRemaining(currentAttemptId, timeLeft);
          
          if (result.error) {
            console.error('Failed to save time to database:', result.error);
            // Reintentar inmediatamente
            setTimeout(async () => {
              console.log('Retrying save to database:', timeLeft);
              await updateTimeRemaining(currentAttemptId, timeLeft);
            }, 1000);
          } else {
            console.log('Time successfully saved to database');
            lastDbSaveTimeRef.current = Date.now();
          }
        } catch (error) {
          console.error('Error saving time to database:', error);
        }
      }, 500); // Más rápido para BD
    }

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      if (dbSaveTimeoutRef.current) {
        clearTimeout(dbSaveTimeoutRef.current);
      }
    };
  }, [answers, currentQuestion, timeLeft, isTimerInitialized, isSubmitted, currentAttemptId]);

  // Guardar inmediatamente cuando el componente se desmonta
  useEffect(() => {
    return () => {
      if (isTimerInitialized && !isSubmitted && currentAttemptId && timeLeft > 0) {
        console.log('Component unmounting, saving final time:', timeLeft);
        updateTimeRemaining(currentAttemptId, timeLeft);
      }
    };
  }, []);
};
