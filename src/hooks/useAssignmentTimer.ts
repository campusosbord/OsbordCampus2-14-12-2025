
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLMS } from '@/contexts/LMSContext';

export const useAssignmentTimer = (courseId: string, studentId: string) => {
  const { assignments } = useLMS();
  const [isExpired, setIsExpired] = useState(false);
  const [remainingTime, setRemainingTime] = useState<{
    days?: number;
    hours?: number;
    minutes?: number;
    expired: boolean;
  } | null>(null);
  const [hasExpiredDuringSession, setHasExpiredDuringSession] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastCalculationRef = useRef<number>(0);

  // STABLE: Memoized assignment to prevent recalculations
  const assignment = useMemo(() => 
    assignments.find(a => 
      a.courseId === courseId && 
      a.studentId === studentId && 
      a.status === 'active'
    ), [assignments, courseId, studentId]
  );

  // OPTIMIZED: Stable calculation function with better caching
  const calculateRemainingTime = useCallback(() => {
    if (!assignment || !assignment.expiresAt) {
      setRemainingTime(null);
      setIsExpired(false);
      return;
    }

    const now = new Date();
    const expiresAt = typeof assignment.expiresAt === 'string' 
      ? new Date(assignment.expiresAt) 
      : assignment.expiresAt;
    
    const timeRemaining = expiresAt.getTime() - now.getTime();

    // REDUCED LOGGING: Only log every 2 minutes instead of 30 seconds
    const shouldLog = now.getTime() - lastCalculationRef.current > 120000;
    if (shouldLog) {
      console.log('⏰ Assignment timer check:', {
        assignmentId: assignment.id,
        courseId,
        studentId: studentId.substring(0, 8) + '...',
        timeRemaining,
        isExpiredCalc: timeRemaining <= 0
      });
      lastCalculationRef.current = now.getTime();
    }

    if (timeRemaining <= 0) {
      if (!isExpired) {
        console.log('🚨 Assignment expired during session!', {
          assignmentId: assignment.id,
          courseName: assignment.courseName
        });
        
        setIsExpired(true);
        setHasExpiredDuringSession(true);
        setRemainingTime({ expired: true });
      }
      return;
    }

    const totalMinutes = Math.floor(timeRemaining / (1000 * 60));
    const totalHours = Math.floor(totalMinutes / 60);
    const totalDays = Math.floor(totalHours / 24);

    const remaining = {
      days: totalDays > 0 ? totalDays : undefined,
      hours: totalHours > 0 ? totalHours % 24 : undefined,
      minutes: totalMinutes > 0 ? totalMinutes % 60 : undefined,
      expired: false
    };

    setRemainingTime(remaining);
    setIsExpired(false);
  }, [assignment, courseId, studentId, isExpired]);

  useEffect(() => {
    if (!assignment || !assignment.expiresAt) {
      setIsExpired(false);
      setRemainingTime(null);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Initial calculation
    calculateRemainingTime();

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    // OPTIMIZED: Much longer interval to prevent flicker (2 minutes instead of 1 minute)
    intervalRef.current = setInterval(calculateRemainingTime, 120000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [assignment?.id, assignment?.expiresAt, calculateRemainingTime]);

  const resetExpiredFlag = useCallback(() => {
    setHasExpiredDuringSession(false);
  }, []);

  return {
    isExpired,
    remainingTime,
    hasExpiredDuringSession,
    resetExpiredFlag,
  };
};
