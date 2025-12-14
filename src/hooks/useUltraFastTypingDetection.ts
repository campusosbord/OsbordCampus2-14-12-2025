
import { useRef, useEffect, useCallback, useState } from 'react';

interface UseUltraFastTypingDetectionOptions {
  enabled?: boolean;
  typingTimeout?: number;
  inputTimeout?: number;
  pasteMode?: boolean;
}

interface UseUltraFastTypingDetectionReturn {
  isUserTyping: boolean;
  timeSinceLastInput: number;
  userInputFlag: boolean;
  markUserInput: () => void;
  clearUserInput: () => void;
}

export const useUltraFastTypingDetection = ({
  enabled = true,
  typingTimeout = 100,    // Ultra-fast in paste mode
  inputTimeout = 200,     // Ultra-fast in paste mode  
  pasteMode = false
}: UseUltraFastTypingDetectionOptions = {}): UseUltraFastTypingDetectionReturn => {
  const [isUserTyping, setIsUserTyping] = useState(false);
  const [timeSinceLastInput, setTimeSinceLastInput] = useState(Infinity);
  const [userInputFlag, setUserInputFlag] = useState(false);
  
  const lastInputTimeRef = useRef<number>(0);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const inputTimeoutRef = useRef<NodeJS.Timeout>();
  const updateIntervalRef = useRef<NodeJS.Timeout>();

  // Ultra-fast updates during paste mode
  useEffect(() => {
    if (!enabled) return;

    const updateTimeSinceInput = () => {
      const now = Date.now();
      setTimeSinceLastInput(now - lastInputTimeRef.current);
    };

    updateTimeSinceInput();
    const interval = pasteMode ? 16 : 50; // 60fps updates during paste
    updateIntervalRef.current = setInterval(updateTimeSinceInput, interval);

    return () => {
      if (updateIntervalRef.current) {
        clearInterval(updateIntervalRef.current);
      }
    };
  }, [enabled, pasteMode]);

  const markUserInput = useCallback(() => {
    if (!enabled) return;

    const now = Date.now();
    lastInputTimeRef.current = now;
    setIsUserTyping(true);
    setUserInputFlag(true);
    setTimeSinceLastInput(0);

    // Clear existing timeouts
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    if (inputTimeoutRef.current) {
      clearTimeout(inputTimeoutRef.current);
    }

    // Ultra-fast timeouts during paste mode
    const actualTypingTimeout = pasteMode ? 50 : typingTimeout;
    const actualInputTimeout = pasteMode ? 100 : inputTimeout;

    // Set typing timeout
    typingTimeoutRef.current = setTimeout(() => {
      setIsUserTyping(false);
    }, actualTypingTimeout);

    // Set input flag timeout
    inputTimeoutRef.current = setTimeout(() => {
      setUserInputFlag(false);
    }, actualInputTimeout);
  }, [enabled, typingTimeout, inputTimeout, pasteMode]);

  const clearUserInput = useCallback(() => {
    setIsUserTyping(false);
    setUserInputFlag(false);
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    if (inputTimeoutRef.current) {
      clearTimeout(inputTimeoutRef.current);
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (inputTimeoutRef.current) {
        clearTimeout(inputTimeoutRef.current);
      }
      if (updateIntervalRef.current) {
        clearInterval(updateIntervalRef.current);
      }
    };
  }, []);

  return {
    isUserTyping,
    timeSinceLastInput,
    userInputFlag,
    markUserInput,
    clearUserInput
  };
};
