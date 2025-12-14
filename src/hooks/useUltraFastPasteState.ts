
import { useState, useRef, useCallback } from 'react';

interface UseUltraFastPasteStateReturn {
  isPasting: boolean;
  startPasteOperation: () => void;
  completePasteOperation: () => void;
  cancelPasteOperation: () => void;
}

export const useUltraFastPasteState = (): UseUltraFastPasteStateReturn => {
  const [isPasting, setIsPasting] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout>();

  const startPasteOperation = useCallback(() => {
    setIsPasting(true);
    
    // Ultra-short failsafe - complete after 100ms maximum
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setIsPasting(false);
    }, 100);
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
