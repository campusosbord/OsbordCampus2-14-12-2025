
import { useEffect, useRef, useCallback, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useUserTypingDetection } from './useUserTypingDetection';

interface UseOptimizedAutoSaveOptions {
  data: any;
  onSave: (data: any) => Promise<void>;
  delay?: number;
  enabled?: boolean;
  isValid?: boolean;
  isPasting?: boolean;
}

export const useOptimizedAutoSave = ({ 
  data, 
  onSave, 
  delay = 2000, // Reduced from 3000ms
  enabled = true,
  isValid = true,
  isPasting = false
}: UseOptimizedAutoSaveOptions) => {
  const { toast } = useToast();
  const timeoutRef = useRef<NodeJS.Timeout>();
  const lastSavedDataRef = useRef<string>('');
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSaveTime, setLastSaveTime] = useState<Date | null>(null);

  // Use faster typing detection during paste
  const { 
    isUserTyping, 
    timeSinceLastInput, 
    userInputFlag 
  } = useUserTypingDetection({
    enabled: true,
    typingTimeout: isPasting ? 1000 : 2000,  // Faster during paste
    inputTimeout: isPasting ? 3000 : 5000    // Faster during paste
  });

  // Optimized change detection
  const hasRealChanges = useCallback(() => {
    if (!data || !enabled) return false;
    
    try {
      const currentDataString = JSON.stringify(data);
      const hasChanges = currentDataString !== lastSavedDataRef.current && currentDataString.length > 0;
      return hasChanges;
    } catch (error) {
      return false;
    }
  }, [data, enabled]);

  // Core save execution function
  const executeSave = useCallback(async () => {
    if (!data) return;

    try {
      setAutoSaveStatus('saving');
      
      await onSave(data);
      
      lastSavedDataRef.current = JSON.stringify(data);
      setLastSaveTime(new Date());
      setAutoSaveStatus('saved');
      
      setTimeout(() => {
        setAutoSaveStatus('idle');
      }, 1500); // Reduced from 2000ms
      
    } catch (error) {
      setAutoSaveStatus('error');
      
      setTimeout(() => {
        setAutoSaveStatus('idle');
      }, 2000); // Reduced from 3000ms
      
      throw error;
    }
  }, [data, onSave]);

  // Faster auto-save with paste-awareness
  const performAutoSave = useCallback(async () => {
    if (!hasRealChanges()) return;

    // Less conservative checks during paste
    const waitTime = isPasting ? 1000 : 2000; // Reduced wait times
    if (isUserTyping || userInputFlag || timeSinceLastInput < waitTime) {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      // Faster reschedule during paste
      const rescheduleDelay = isPasting ? 3000 : Math.max(delay, 3000 - timeSinceLastInput);
      timeoutRef.current = setTimeout(performAutoSave, rescheduleDelay);
      return;
    }

    await executeSave();
  }, [data, onSave, hasRealChanges, isUserTyping, userInputFlag, timeSinceLastInput, delay, executeSave, isPasting]);

  // Schedule auto-save with faster timing
  useEffect(() => {
    if (!hasRealChanges() || !isValid) return;

    // During paste, be more permissive
    if (!isPasting && (isUserTyping || userInputFlag || timeSinceLastInput < 1000)) {
      return;
    }

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Faster delay during paste operations
    const saveDelay = isPasting ? delay : delay;
    timeoutRef.current = setTimeout(() => {
      performAutoSave();
    }, saveDelay);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [data, delay, performAutoSave, hasRealChanges, isValid, isUserTyping, userInputFlag, timeSinceLastInput, isPasting]);

  // FORCED manual save
  const saveNow = useCallback(async () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    await executeSave();
    
  }, [executeSave]);

  const cancelAutoSave = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setAutoSaveStatus('idle');
  }, []);

  const getStatusMessage = useCallback(() => {
    switch (autoSaveStatus) {
      case 'saving':
        return "Guardando...";
      case 'saved':
        return lastSaveTime ? `Guardado a las ${lastSaveTime.toLocaleTimeString()}` : "Guardado";
      case 'error':
        return "Error al guardar";
      default:
        if (hasRealChanges() && isValid) {
          if (isUserTyping || userInputFlag) {
            return isPasting ? "Pegando contenido..." : "Escribiendo...";
          }
          return `Autoguardado en ${Math.max(delay, 2000 - timeSinceLastInput)}ms`;
        }
        return lastSaveTime ? `Último guardado: ${lastSaveTime.toLocaleTimeString()}` : null;
    }
  }, [autoSaveStatus, lastSaveTime, hasRealChanges, delay, isValid, isUserTyping, userInputFlag, timeSinceLastInput, isPasting]);

  const getStatusColor = useCallback(() => {
    switch (autoSaveStatus) {
      case 'saving':
        return 'text-blue-600';
      case 'saved':
        return 'text-green-600';
      case 'error':
        return 'text-red-600';
      default:
        return hasRealChanges() && isValid ? 'text-amber-600' : 'text-green-600';
    }
  }, [autoSaveStatus, hasRealChanges, isValid]);

  return { 
    saveNow, 
    cancelAutoSave, 
    autoSaveStatus,
    getStatusMessage,
    getStatusColor,
    hasUnsavedChanges: hasRealChanges(),
    isUserActivelyTyping: isUserTyping || userInputFlag || isPasting
  };
};
