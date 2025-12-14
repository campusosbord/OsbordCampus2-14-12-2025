import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { devLog } from '@/utils/logger';

export interface ReadModeState {
  isReadOnlyMode: boolean;
  isCourseCompleted: boolean;
  courseGrade: number;
  shouldReducePolling: boolean;
  scrollPosition: number;
}

interface UseOptimizedReadModeProps {
  isCourseCompleted: boolean;
  courseGrade: number;
  assignmentExpired: boolean;
  userId?: string;
  courseId?: string;
}

export const useOptimizedReadMode = ({
  isCourseCompleted,
  courseGrade,
  assignmentExpired,
  userId,
  courseId
}: UseOptimizedReadModeProps) => {
  const [scrollPosition, setScrollPosition] = useState(0);
  const lastScrollSaveRef = useRef(0);
  const readModeLoggedRef = useRef(false);
  const stableStateRef = useRef<ReadModeState>({
    isReadOnlyMode: false,
    isCourseCompleted: false,
    courseGrade: 0,
    shouldReducePolling: false,
    scrollPosition: 0
  });

  // Determine if we're in read-only mode
  const isReadOnlyMode = useMemo(() => {
    return isCourseCompleted && !assignmentExpired;
  }, [isCourseCompleted, assignmentExpired]);

  // Determine if we should reduce polling/intervals
  const shouldReducePolling = useMemo(() => {
    return isReadOnlyMode || isCourseCompleted;
  }, [isReadOnlyMode, isCourseCompleted]);

  // Create stable read mode state
  const readModeState = useMemo(() => {
    const newState = {
      isReadOnlyMode,
      isCourseCompleted,
      courseGrade,
      shouldReducePolling,
      scrollPosition
    };

    // Only update ref if there are meaningful changes
    const hasChanges = (
      stableStateRef.current.isReadOnlyMode !== newState.isReadOnlyMode ||
      stableStateRef.current.isCourseCompleted !== newState.isCourseCompleted ||
      stableStateRef.current.courseGrade !== newState.courseGrade ||
      stableStateRef.current.shouldReducePolling !== newState.shouldReducePolling
    );

    if (hasChanges) {
      stableStateRef.current = newState;
      
      // Log mode changes only once or when significant changes occur
      if (!readModeLoggedRef.current || hasChanges) {
        devLog.debug('Read mode state updated:', {
          courseId,
          userId: userId?.substring(0, 8) + '...',
          isReadOnlyMode,
          isCourseCompleted,
          shouldReducePolling,
          courseGrade
        });
        readModeLoggedRef.current = true;
      }
    }

    return stableStateRef.current;
  }, [isReadOnlyMode, isCourseCompleted, courseGrade, shouldReducePolling, scrollPosition, userId, courseId]);

  // Scroll position preservation
  const saveScrollPosition = useCallback(() => {
    const now = Date.now();
    
    // Throttle scroll saves to prevent excessive calls
    if (now - lastScrollSaveRef.current < 1000) {
      return;
    }

    const currentScrollY = window.scrollY;
    if (currentScrollY !== scrollPosition) {
      setScrollPosition(currentScrollY);
      lastScrollSaveRef.current = now;
    }
  }, [scrollPosition]);

  const restoreScrollPosition = useCallback(() => {
    if (scrollPosition > 0) {
      // Use requestAnimationFrame to ensure DOM is ready
      requestAnimationFrame(() => {
        window.scrollTo({ top: scrollPosition, behavior: 'instant' });
      });
    }
  }, [scrollPosition]);

  // Set up scroll position monitoring in read-only mode
  useEffect(() => {
    if (!isReadOnlyMode) {
      return;
    }

    const handleScroll = () => {
      saveScrollPosition();
    };

    // Throttled scroll listener
    let ticking = false;
    const throttledHandleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          handleScroll();
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', throttledHandleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', throttledHandleScroll);
    };
  }, [isReadOnlyMode, saveScrollPosition]);

  // Get optimized intervals for polling/timers
  const getOptimizedIntervals = useCallback(() => {
    return {
      // Assignment expiry checking
      assignmentExpiry: shouldReducePolling ? 120000 : 30000, // 2 minutes vs 30 seconds
      
      // Assignment timer updates
      assignmentTimer: shouldReducePolling ? 60000 : 30000, // 1 minute vs 30 seconds
      
      // Progress synchronization
      progressSync: shouldReducePolling ? 300000 : 10000, // 5 minutes vs 10 seconds
      
      // Course timer updates
      courseTimer: shouldReducePolling ? 0 : 1000, // Disabled vs 1 second
      
      // Auto-save intervals
      autoSave: shouldReducePolling ? 30000 : 500, // 30 seconds vs 0.5 seconds
    };
  }, [shouldReducePolling]);

  // Prevent unnecessary re-renders by returning stable functions
  const stableFunctions = useMemo(() => ({
    saveScrollPosition,
    restoreScrollPosition,
    getOptimizedIntervals
  }), [saveScrollPosition, restoreScrollPosition, getOptimizedIntervals]);

  return {
    readModeState,
    ...stableFunctions
  };
};