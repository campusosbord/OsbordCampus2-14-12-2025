
import { useState, useEffect, useRef } from "react";
import { useSupabaseCourseTimers } from "@/hooks/supabase/useSupabaseCourseTimers";

export const useCourseTimer = (courseId: string, userId: string, isActive: boolean = true, shouldReduceUpdates: boolean = false) => {
  const [elapsedTime, setElapsedTime] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastSyncRef = useRef<number>(0);
  const { updateCourseTimer, syncLocalStorageWithSupabase, ensureTimerExists } = useSupabaseCourseTimers();

  const storageKey = `course_timer_${userId}_${courseId}`;

  // OPTIMIZED: Initialize timer once with better caching
  useEffect(() => {
    const initializeTimer = async () => {
      const savedTime = localStorage.getItem(storageKey);
      let localTime = 0;
      
      if (savedTime) {
        try {
          localTime = parseInt(savedTime, 10);
        } catch (e) {
          console.error('Error loading saved time:', e);
          localTime = 0;
        }
      }
      
      try {
        await ensureTimerExists(courseId);
        const syncedTime = await syncLocalStorageWithSupabase(courseId, localTime);
        setElapsedTime(syncedTime);
        localStorage.setItem(storageKey, syncedTime.toString());
      } catch (error) {
        console.error('Error syncing with Supabase:', error);
        setElapsedTime(localTime);
      }
    };

    initializeTimer();
  }, [storageKey, courseId, syncLocalStorageWithSupabase, ensureTimerExists]);

  // OPTIMIZED: Improved timer with dynamic intervals and silent sync
  useEffect(() => {
    if (isActive && !shouldReduceUpdates) {
      intervalRef.current = setInterval(() => {
        setElapsedTime(prevTime => {
          const newTime = prevTime + 1;
          
          // SILENT UPDATE: Save to localStorage more frequently but silently
          const localSaveInterval = shouldReduceUpdates ? 30 : 10;
          if (newTime % localSaveInterval === 0) {
            // Use requestIdleCallback for non-blocking localStorage writes
            if (window.requestIdleCallback) {
              window.requestIdleCallback(() => {
                localStorage.setItem(storageKey, newTime.toString());
              });
            } else {
              setTimeout(() => {
                localStorage.setItem(storageKey, newTime.toString());
              }, 0);
            }
          }
          
          // OPTIMIZED: Much longer Supabase sync interval to reduce network requests
          const supabaseSyncInterval = shouldReduceUpdates ? 300 : 120; // 5 minutes vs 2 minutes
          if (newTime % supabaseSyncInterval === 0 && newTime !== lastSyncRef.current) {
            lastSyncRef.current = newTime;
            // SILENT SYNC: Don't block UI with async operations
            Promise.resolve().then(() => {
              updateCourseTimer(courseId, newTime).catch(error => {
                console.error('Silent timer sync error:', error);
              });
            });
          }
          
          return newTime;
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      // SILENT CLEANUP: Non-blocking final save
      if (elapsedTime > 0) {
        Promise.resolve().then(() => {
          localStorage.setItem(storageKey, elapsedTime.toString());
          updateCourseTimer(courseId, elapsedTime).catch(error => {
            console.error('Silent cleanup sync error:', error);
          });
        });
      }
    };
  }, [isActive, storageKey, shouldReduceUpdates, courseId, updateCourseTimer, elapsedTime]);

  // STABLE: Memoized formatters to prevent re-renders
  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}min ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}min ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  const getFormattedTimeForCompletion = (): string => {
    const totalMinutes = Math.floor(elapsedTime / 60);
    if (totalMinutes >= 60) {
      const hours = Math.floor(totalMinutes / 60);
      const mins = totalMinutes % 60;
      return `${hours}h ${mins}min`;
    } else {
      return `${totalMinutes} min`;
    }
  };

  // OPTIMIZED: Silent operations
  const resetTimer = async () => {
    setElapsedTime(0);
    localStorage.removeItem(storageKey);
    
    // SILENT RESET
    Promise.resolve().then(() => {
      updateCourseTimer(courseId, 0).catch(error => {
        console.error('Silent reset error:', error);
      });
    });
  };

  const stopTimer = async () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    localStorage.setItem(storageKey, elapsedTime.toString());
    
    // SILENT STOP
    Promise.resolve().then(() => {
      updateCourseTimer(courseId, elapsedTime).catch(error => {
        console.error('Silent stop error:', error);
      });
    });
  };

  return {
    elapsedTime,
    formattedTime: formatTime(elapsedTime),
    formattedTimeForCompletion: getFormattedTimeForCompletion(),
    resetTimer,
    stopTimer
  };
};
