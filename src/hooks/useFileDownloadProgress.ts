import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface DownloadProgress {
  downloaded: number;
  total: number;
  percentage: number;
  speed: number; // bytes per second
  timeRemaining: number; // seconds
  phase: 'processing' | 'downloading';
  currentCategory?: string;
  currentMessage?: string;
}

export const useFileDownloadProgress = () => {
  const [progress, setProgress] = useState<DownloadProgress>({
    downloaded: 0,
    total: 0,
    percentage: 0,
    speed: 0,
    timeRemaining: 0,
    phase: 'processing',
    currentCategory: undefined,
    currentMessage: undefined
  });

  // Referencias para suavizado de métricas
  const speedHistory = useRef<number[]>([]);
  const timeHistory = useRef<number[]>([]);

  // Función para suavizar valores usando promedio móvil simple y efectivo
  const smoothValue = (newValue: number, history: number[], maxHistory = 5): number => {
    history.push(newValue);
    if (history.length > maxHistory) {
      history.shift();
    }
    return history.reduce((sum, val) => sum + val, 0) / history.length;
  };

  const downloadFileWithProgress = useCallback(
    async (body: any, filename: string): Promise<void> => {
      return new Promise(async (resolve, reject) => {
        try {
          // Obtener token de usuario autenticado
          const { data: session } = await supabase.auth.getSession();
          
          if (!session?.session?.access_token) {
            reject(new Error('Usuario no autenticado'));
            return;
          }

          // Limpiar historial
          speedHistory.current = [];
          timeHistory.current = [];

          // Reset progress - empezar en fase de procesamiento
          setProgress({
            downloaded: 0,
            total: 0,
            percentage: 0,
            speed: 0,
            timeRemaining: 0,
            phase: 'processing',
            currentCategory: undefined,
            currentMessage: 'Iniciando exportación...'
          });

          const response = await fetch('https://pzljqhgzhbsviskivldx.supabase.co/functions/v1/export-backup', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6bGpxaGd6aGJzdmlza2l2bGR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxNjgyMTksImV4cCI6MjA2Nzc0NDIxOX0.FuiO8ryX1cFbCB9LmN3ChKo0anU-6LGxYJNnxMT1KGs',
              'Authorization': `Bearer ${session.session.access_token}`
            },
            body: JSON.stringify(body)
          });

          if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
          }

          const reader = response.body?.getReader();
          if (!reader) {
            throw new Error('No se pudo obtener el lector de respuesta');
          }

          let accumulatedData = '';
          let backupData = null;
          let estimatedTotalSize = 0;
          const decoder = new TextDecoder();
          const startTime = Date.now();
          let lastTime = startTime;
          let processedBytes = 0;
          let lastProgressUpdate = startTime;
          
          // Variables for speed calculation
          let lastProcessedBytes = 0;

          while (true) {
            const { done, value } = await reader.read();
            
            if (done) break;
            
            const chunk = decoder.decode(value, { stream: true });
            accumulatedData += chunk;
            processedBytes += value.length;

            // Process SSE-like messages
            const lines = accumulatedData.split('\n');
            accumulatedData = lines.pop() || ''; // Keep incomplete line

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                try {
                  const data = JSON.parse(line.substring(6));
                  console.log('📊 SSE Data received:', data);
                  
                  if (data.type === 'progress') {
                    const currentTime = Date.now();
                    const timeDiff = (currentTime - lastTime) / 1000;
                    const progressTimeDiff = (currentTime - lastProgressUpdate) / 1000;
                    
                    // Calculate speed and metrics
                    let currentSpeed = 0;
                    let timeRemaining = 0;
                    
                    // Always update speed calculation during processing
                    if (timeDiff >= 0.05) { // More frequent updates
                      const bytesDiff = processedBytes - lastProcessedBytes;
                      const instantSpeed = bytesDiff / timeDiff;
                      currentSpeed = smoothValue(instantSpeed, speedHistory.current, 3);
                      
                      lastProcessedBytes = processedBytes;
                      lastTime = currentTime;
                    } else if (speedHistory.current.length > 0) {
                      // Use last known speed if we have history
                      currentSpeed = speedHistory.current[speedHistory.current.length - 1];
                    }
                    
                    // Calculate time remaining based on processing progress
                    if (data.percentage > 0 && data.percentage < 95 && progressTimeDiff > 0.1) {
                      const elapsedTime = (currentTime - startTime) / 1000;
                      const progressRate = data.percentage / elapsedTime;
                      const remainingProgress = 100 - data.percentage;
                      timeRemaining = progressRate > 0 ? remainingProgress / progressRate : 0;
                      timeRemaining = smoothValue(timeRemaining, timeHistory.current, 3);
                      lastProgressUpdate = currentTime;
                    } else if (data.percentage < 95 && timeHistory.current.length > 0) {
                      // Use smoothed historical data if we have it
                      timeRemaining = Math.max(timeHistory.current[timeHistory.current.length - 1] - 1, 0);
                    }

                    // Estimate total size based on progress (improved estimation)
                    if (data.percentage > 5) {
                      const newEstimate = Math.ceil(processedBytes / (data.percentage / 100));
                      estimatedTotalSize = Math.max(estimatedTotalSize, newEstimate);
                    }

                    console.log('📈 Updating progress:', {
                      percentage: data.percentage,
                      phase: data.phase,
                      category: data.category,
                      message: data.details?.message,
                      speed: currentSpeed,
                      timeRemaining,
                      downloaded: processedBytes,
                      estimatedTotal: estimatedTotalSize
                    });

                    setProgress(prev => ({
                      downloaded: processedBytes,
                      total: estimatedTotalSize,
                      percentage: data.percentage || 0,
                      speed: Math.max(currentSpeed, 0),
                      timeRemaining: Math.max(timeRemaining, 0),
                      phase: data.phase as 'processing' | 'downloading' || 'processing',
                      currentCategory: data.category,
                      currentMessage: data.details?.message || `Procesando ${data.category || 'datos'}...`
                    }));
                  } else if (data.type === 'data') {
                    console.log('💾 Backup data received, size:', JSON.stringify(data.data).length);
                    backupData = data.data;
                    
                    // Update to download phase when data is received
                    setProgress(prev => ({
                      ...prev,
                      phase: 'downloading',
                      currentMessage: 'Preparando descarga del archivo...'
                    }));
                  } else if (data.type === 'error') {
                    console.error('❌ SSE Error:', data.error);
                    throw new Error(data.error);
                  }
                } catch (parseError) {
                  console.warn('⚠️ Error parsing SSE data:', parseError, 'Line:', line);
                }
              }
            }
          }

          if (!backupData) {
            throw new Error('No se recibieron datos del backup');
          }

          // Crear y descargar el archivo
          const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);

          // Completar al 100%
          setProgress(prev => ({
            ...prev,
            percentage: 100,
            speed: 0,
            timeRemaining: 0,
            phase: 'downloading',
            currentMessage: 'Descarga completada exitosamente'
          }));

          resolve();
        } catch (error) {
          reject(error);
        }
      });
    },
    []
  );

  const resetProgress = useCallback(() => {
    // Limpiar historial al resetear
    speedHistory.current = [];
    timeHistory.current = [];
    
    setProgress({
      downloaded: 0,
      total: 0,
      percentage: 0,
      speed: 0,
      timeRemaining: 0,
      phase: 'processing',
      currentCategory: undefined,
      currentMessage: undefined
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
    downloadFileWithProgress,
    resetProgress,
    formatSpeed,
    formatFileSize,
    formatTime
  };
};