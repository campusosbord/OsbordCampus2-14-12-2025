
import { useState, useRef, useCallback } from 'react';

interface UsePasteStateReturn {
  isPasting: boolean;
  startPasteOperation: () => void;
  completePasteOperation: () => void;
  cancelPasteOperation: () => void;
}

export const usePasteState = (): UsePasteStateReturn => {
  const [isPasting, setIsPasting] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout>();

  const startPasteOperation = useCallback(() => {
    setIsPasting(true);
    
    // Failsafe - auto-complete after 2 seconds (reduced from 10)
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setIsPasting(false);
    }, 2000);
  }, []);

  const completePasteOperation = useCallback(() => {
    setIsPasting(false);
    
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  }, []);

  const cancelPasteOperation = useCallback(() => {
    setIsPasting(false);
    
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  }, []);

  return {
    isPasting,
    startPasteOperation,
    completePasteOperation,
    cancelPasteOperation
  };
};
