
import { useRef, useEffect, useCallback, useState } from 'react';

interface UseUserTypingDetectionOptions {
  enabled?: boolean;
  typingTimeout?: number;
  inputTimeout?: number;
}

interface UseUserTypingDetectionReturn {
  isUserTyping: boolean;
  timeSinceLastInput: number;
  userInputFlag: boolean;
  markUserInput: () => void;
  clearUserInput: () => void;
}

export const useUserTypingDetection = ({
  enabled = true,
  typingTimeout = 2000, // 2 seconds - increased from 500ms
  inputTimeout = 5000   // 5 seconds - increased from 1000ms
}: UseUserTypingDetectionOptions = {}): UseUserTypingDetectionReturn => {
  const [isUserTyping, setIsUserTyping] = useState(false);
  const [timeSinceLastInput, setTimeSinceLastInput] = useState(Infinity);
  const [userInputFlag, setUserInputFlag] = useState(false);
  
  const lastInputTimeRef = useRef<number>(0);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const inputTimeoutRef = useRef<NodeJS.Timeout>();
  const updateIntervalRef = useRef<NodeJS.Timeout>();

  // Update time since last input periodically
  useEffect(() => {
    if (!enabled) return;

    const updateTimeSinceInput = () => {
      const now = Date.now();
      setTimeSinceLastInput(now - lastInputTimeRef.current);
    };

    updateTimeSinceInput();
    updateIntervalRef.current = setInterval(updateTimeSinceInput, 100);

    return () => {
      if (updateIntervalRef.current) {
        clearInterval(updateIntervalRef.current);
      }
    };
  }, [enabled]);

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

    // Set typing timeout (when user stops being actively typing)
    typingTimeoutRef.current = setTimeout(() => {
      setIsUserTyping(false);
    }, typingTimeout);

    // Set input flag timeout (when we consider input "old")
    inputTimeoutRef.current = setTimeout(() => {
      setUserInputFlag(false);
    }, inputTimeout);
  }, [enabled, typingTimeout, inputTimeout]);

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

  // Global keydown listener
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Only mark as user input for content-changing keys
      if (e.key.length === 1 || 
          ['Backspace', 'Delete', 'Enter', 'Tab'].includes(e.key)) {
        markUserInput();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (inputTimeoutRef.current) {
        clearTimeout(inputTimeoutRef.current);
      }
    };
  }, [enabled, markUserInput]);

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
