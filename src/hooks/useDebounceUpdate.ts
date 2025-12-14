
import { useRef, useCallback, useState } from 'react';

interface UseDebounceUpdateOptions {
  delay?: number;
  onUpdate: (data: any) => Promise<void> | void;
  enableTypingDetection?: boolean;
}

export const useDebounceUpdate = ({ 
  delay = 500, // Reduced default from 3000ms to 500ms (0.5 seconds)
  onUpdate,
  enableTypingDetection = true 
}: UseDebounceUpdateOptions) => {
  const timeoutRef = useRef<NodeJS.Timeout>();
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const [isTyping, setIsTyping] = useState(false);
  const lastInputTimeRef = useRef<number>(0);
  
  const debouncedUpdate = useCallback((data: any) => {
    const now = Date.now();
    lastInputTimeRef.current = now;
    
    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Handle typing detection
    if (enableTypingDetection) {
      setIsTyping(true);
      
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      // User stops typing after 200ms (reduced from 500ms)
      typingTimeoutRef.current = setTimeout(() => {
        setIsTyping(false);
      }, 200);
    }
    
    // Set new timeout with reduced delay
    timeoutRef.current = setTimeout(() => {
      // Only update if user has stopped typing for at least 100ms (reduced from 300ms)
      const timeSinceLastInput = Date.now() - lastInputTimeRef.current;
      if (!enableTypingDetection || timeSinceLastInput >= 100) {
        if (process.env.NODE_ENV === 'development') {
          console.log('Debounced update triggered after', delay, 'ms');
        }
        onUpdate(data);
      } else {
        // If still typing, reschedule for 100ms later
        timeoutRef.current = setTimeout(() => onUpdate(data), 100);
      }
    }, delay);
  }, [delay, onUpdate, enableTypingDetection]);

  const cancelUpdate = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    setIsTyping(false);
  }, []);

  // Force immediate update - bypasses all delays and typing detection
  const updateNow = useCallback(async (data: any) => {
    cancelUpdate();
    if (process.env.NODE_ENV === 'development') {
      console.log('Immediate update triggered');
    }
    await onUpdate(data);
  }, [onUpdate, cancelUpdate]);

  return { 
    debouncedUpdate, 
    cancelUpdate, 
    updateNow, 
    isTyping 
  };
};
