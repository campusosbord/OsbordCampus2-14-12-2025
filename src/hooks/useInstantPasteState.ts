
import { useState, useRef, useCallback } from 'react';

interface UseInstantPasteStateReturn {
  isPasting: boolean;
  startPasteOperation: () => void;
  completePasteOperation: () => void;
  cancelPasteOperation: () => void;
}

export const useInstantPasteState = (): UseInstantPasteStateReturn => {
  const [isPasting, setIsPasting] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout>();

  const startPasteOperation = useCallback(() => {
    setIsPasting(true);
    
    // Much shorter failsafe - complete after 500ms maximum
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setIsPasting(false);
    }, 500);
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
