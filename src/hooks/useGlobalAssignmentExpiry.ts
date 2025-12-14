
import { useEffect, useRef } from 'react';
import { useAssignmentExpiry } from '@/hooks/assignments/useAssignmentExpiry';
import type { Assignment } from '@/contexts/LMSContext';

interface UseGlobalAssignmentExpiryProps {
  assignments: Assignment[];
  setAssignments: (assignments: Assignment[]) => void;
  checkInterval?: number;
  shouldReducePolling?: boolean;
}

export const useGlobalAssignmentExpiry = ({ 
  assignments, 
  setAssignments,
  checkInterval,
  shouldReducePolling = false
}: UseGlobalAssignmentExpiryProps) => {
  // OPTIMIZED: Much longer intervals to reduce flicker
  const dynamicInterval = checkInterval || (shouldReducePolling ? 300000 : 120000); // 5 minutes vs 2 minutes
  const { checkExpiredAssignments } = useAssignmentExpiry();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastCheckRef = useRef<number>(0);
  const debugLoggedRef = useRef(false);

  // REDUCED LOGGING: Only log once per session
  if (!debugLoggedRef.current) {
    console.log('🚀 Global assignment expiry monitoring with optimized interval:', dynamicInterval);
    debugLoggedRef.current = true;
  }

  useEffect(() => {
    // Clear any existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    // OPTIMIZED: Much longer intervals to prevent flicker
    intervalRef.current = setInterval(() => {
      const now = Date.now();
      
      // ENHANCED DEBOUNCING: Skip if checked recently
      if (now - lastCheckRef.current < dynamicInterval * 0.8) {
        return;
      }
      
      lastCheckRef.current = now;
      
      if (assignments.length > 0) {
        // SILENT CHECK: Don't block UI
        Promise.resolve().then(() => {
          checkExpiredAssignments(assignments, setAssignments);
        });
      }
    }, dynamicInterval);

    // OPTIMIZED: Initial check with better debouncing
    const now = Date.now();
    if (now - lastCheckRef.current >= dynamicInterval * 0.8) {
      lastCheckRef.current = now;
      if (assignments.length > 0) {
        Promise.resolve().then(() => {
          checkExpiredAssignments(assignments, setAssignments);
        });
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [assignments.length, setAssignments, checkExpiredAssignments, dynamicInterval]); // OPTIMIZED: Use assignments.length instead of full array

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);
};
