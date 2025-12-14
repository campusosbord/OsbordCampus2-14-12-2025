import { useRef, useCallback, useState } from 'react';

interface UseMegaFastTypingDetectionReturn {
  isUserTyping: boolean;
  markUserInput: () => void;
  clearUserInput: () => void;
}

export const useMegaFastTypingDetection = (): UseMegaFastTypingDetectionReturn => {
  const [isUserTyping, setIsUserTyping] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout>();

  const markUserInput = useCallback(() => {
    setIsUserTyping(true);
    
    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // MEGA FAST timeout - 25ms only
    timeoutRef.current = setTimeout(() => {
      setIsUserTyping(false);
    }, 25);
  }, []);

  const clearUserInput = useCallback(() => {
    setIsUserTyping(false);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  }, []);

  return {
    isUserTyping,
    markUserInput,
    clearUserInput
  };
};