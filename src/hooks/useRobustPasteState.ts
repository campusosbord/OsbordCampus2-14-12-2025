
import { useState, useRef, useCallback } from 'react';

interface UseRobustPasteStateReturn {
  isPasting: boolean;
  pasteProgress: number;
  pasteStatus: 'idle' | 'processing-text' | 'processing-images' | 'completed' | 'error';
  startPasteOperation: () => void;
  updatePasteProgress: (progress: number) => void;
  setPasteStatus: (status: 'idle' | 'processing-text' | 'processing-images' | 'completed' | 'error') => void;
  completePasteOperation: () => void;
  errorPasteOperation: (error: string) => void;
  retryPasteOperation: () => void;
}

export const useRobustPasteState = (): UseRobustPasteStateReturn => {
  const [isPasting, setIsPasting] = useState(false);
  const [pasteProgress, setPasteProgress] = useState(0);
  const [pasteStatus, setPasteStatus] = useState<'idle' | 'processing-text' | 'processing-images' | 'completed' | 'error'>('idle');
  const timeoutRef = useRef<NodeJS.Timeout>();
  const retryCountRef = useRef(0);

  const startPasteOperation = useCallback(() => {
    setIsPasting(true);
    setPasteProgress(0);
    setPasteStatus('processing-text');
    retryCountRef.current = 0;
    
    // Extended failsafe for complex operations
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setIsPasting(false);
      setPasteStatus('error');
    }, 30000); // 30 seconds for complex paste operations
  }, []);

  const updatePasteProgress = useCallback((progress: number) => {
    setPasteProgress(Math.min(100, Math.max(0, progress)));
  }, []);

  const completePasteOperation = useCallback(() => {
    setIsPasting(false);
    setPasteProgress(100);
    setPasteStatus('completed');
    
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    // Reset to idle after a brief moment
    setTimeout(() => {
      setPasteStatus('idle');
      setPasteProgress(0);
    }, 1000);
  }, []);

  const errorPasteOperation = useCallback((error: string) => {
    console.error('Paste operation failed:', error);
    setIsPasting(false);
    setPasteStatus('error');
    
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    // Auto-retry up to 3 times
    if (retryCountRef.current < 3) {
      retryCountRef.current++;
      setTimeout(() => {
        startPasteOperation();
      }, 1000 * retryCountRef.current); // Exponential backoff
    }
  }, []);

  const retryPasteOperation = useCallback(() => {
    retryCountRef.current = 0;
    startPasteOperation();
  }, [startPasteOperation]);

  return {
    isPasting,
    pasteProgress,
    pasteStatus,
    startPasteOperation,
    updatePasteProgress,
    setPasteStatus,
    completePasteOperation,
    errorPasteOperation,
    retryPasteOperation
  };
};
