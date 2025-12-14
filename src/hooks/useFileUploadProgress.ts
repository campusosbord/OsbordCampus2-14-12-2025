import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface UploadProgress {
  uploaded: number;
  total: number;
  percentage: number;
  speed: number; // bytes per second
  timeRemaining: number; // seconds
  phase: 'uploading' | 'processing';
}

export const useFileUploadProgress = () => {
  const [progress, setProgress] = useState<UploadProgress>({
    uploaded: 0,
    total: 0,
    percentage: 0,
    speed: 0,
    timeRemaining: 0,
    phase: 'uploading'
  });

  // Referencias para suavizado de métricas
  const speedHistory = useRef<number[]>([]);
  const timeHistory = useRef<number[]>([]);

  // Función para suavizar valores usando promedio móvil
  const smoothValue = (newValue: number, history: number[], maxHistory = 5): number => {
    history.push(newValue);
    if (history.length > maxHistory) {
      history.shift();
    }
    return history.reduce((sum, val) => sum + val, 0) / history.length;
  };

  const uploadFileWithProgress = useCallback(
    async (file: File, url: string, body: any): Promise<any> => {
      return new Promise(async (resolve, reject) => {
        try {
          // Obtener token de usuario autenticado
          const { data: session } = await supabase.auth.getSession();
          
          if (!session?.session?.access_token) {
            reject(new Error('Usuario no autenticado'));
            return;
          }

          const xhr = new XMLHttpRequest();
          const startTime = Date.now();
          let lastLoaded = 0;
          let lastTime = startTime;

          // Limpiar historial
          speedHistory.current = [];
          timeHistory.current = [];

          // Reset progress
          setProgress({
            uploaded: 0,
            total: file.size,
            percentage: 0,
            speed: 0,
            timeRemaining: 0,
            phase: 'uploading'
          });

          xhr.upload.addEventListener('progress', (event) => {
            if (event.lengthComputable) {
              const currentTime = Date.now();
              const timeDiff = (currentTime - lastTime) / 1000; // seconds
              const bytesDiff = event.loaded - lastLoaded;
              
              // Solo actualizar si ha pasado suficiente tiempo para obtener medición confiable
              if (timeDiff >= 0.5) {
                // Calcular velocidad instantánea
                const instantSpeed = bytesDiff / timeDiff;
                
                // Suavizar velocidad usando promedio móvil
                const smoothedSpeed = smoothValue(instantSpeed, speedHistory.current);
                
                // Calcular tiempo restante
                const remaining = event.total - event.loaded;
                const instantTimeRemaining = smoothedSpeed > 0 ? remaining / smoothedSpeed : 0;
                
                // Suavizar tiempo restante
                const smoothedTimeRemaining = smoothValue(instantTimeRemaining, timeHistory.current);
                
                // Progreso real basado en bytes subidos (0-100%)
                const uploadPercentage = (event.loaded / event.total) * 100;

                setProgress({
                  uploaded: event.loaded,
                  total: event.total,
                  percentage: Math.min(uploadPercentage, 100),
                  speed: Math.max(smoothedSpeed, 0),
                  timeRemaining: Math.max(smoothedTimeRemaining, 0),
                  phase: 'uploading'
                });

                // Actualizar variables de seguimiento
                lastLoaded = event.loaded;
                lastTime = currentTime;
              }
            }
          });

          xhr.addEventListener('load', () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              // Completar progreso al 100% cuando termine la carga
              setProgress(prev => ({
                ...prev,
                percentage: 100,
                speed: 0,
                timeRemaining: 0,
                phase: 'processing'
              }));

              try {
                const response = JSON.parse(xhr.responseText);
                resolve(response);
              } catch (error) {
                resolve(xhr.responseText);
              }
            } else {
              const errorMessage = xhr.status === 401 
                ? 'No tienes permisos para realizar esta acción'
                : `Error HTTP: ${xhr.status}`;
              reject(new Error(errorMessage));
            }
          });

          xhr.addEventListener('error', () => {
            reject(new Error('Error de conexión'));
          });

          xhr.addEventListener('timeout', () => {
            reject(new Error('Tiempo de espera agotado'));
          });

          xhr.open('POST', url);
          xhr.timeout = 300000; // 5 minutos timeout
          xhr.setRequestHeader('Content-Type', 'application/json');
          xhr.setRequestHeader('apikey', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6bGpxaGd6aGJzdmlza2l2bGR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxNjgyMTksImV4cCI6MjA2Nzc0NDIxOX0.FuiO8ryX1cFbCB9LmN3ChKo0anU-6LGxYJNnxMT1KGs');
          xhr.setRequestHeader('Authorization', `Bearer ${session.session.access_token}`);
          
          xhr.send(JSON.stringify(body));
        } catch (error) {
          reject(error);
        }
      });
    },
    []
  );

  const updateProcessingProgress = useCallback((percentage: number) => {
    // Processing phase is 80-100% of total progress
    const processingProgress = 80 + (percentage * 0.2);
    setProgress(prev => ({
      ...prev,
      percentage: Math.min(processingProgress, 100),
      phase: 'processing'
    }));
  }, []);

  const resetProgress = useCallback(() => {
    // Limpiar historial al resetear
    speedHistory.current = [];
    timeHistory.current = [];
    
    setProgress({
      uploaded: 0,
      total: 0,
      percentage: 0,
      speed: 0,
      timeRemaining: 0,
      phase: 'uploading'
    });
  }, []);

  const formatSpeed = useCallback((bytesPerSecond: number): string => {
    if (bytesPerSecond < 1024) return `${bytesPerSecond.toFixed(0)} B/s`;
    if (bytesPerSecond < 1024 * 1024) return `${(bytesPerSecond / 1024).toFixed(1)} KB/s`;
    return `${(bytesPerSecond / (1024 * 1024)).toFixed(1)} MB/s`;
  }, []);

  const formatFileSize = useCallback((bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }, []);

  const formatTime = useCallback((seconds: number): string => {
    if (!isFinite(seconds) || seconds <= 0) return '--';
    if (seconds < 60) return `${Math.ceil(seconds)}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.ceil(seconds % 60);
    return `${minutes}m ${remainingSeconds}s`;
  }, []);

  return {
    progress,
    uploadFileWithProgress,
    updateProcessingProgress,
    resetProgress,
    formatSpeed,
    formatFileSize,
    formatTime
  };
};