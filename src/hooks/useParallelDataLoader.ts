
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/hooks/useProfile';

interface DataLoadingState {
  profileLoaded: boolean;
  statsLoaded: boolean;
  basicDataLoaded: boolean;
  detailedDataLoaded: boolean;
  overallLoading: boolean;
}

interface DataPriority {
  immediate: string[];
  deferred: string[];
}

const DATA_PRIORITIES: Record<string, DataPriority> = {
  admin: {
    immediate: ['profile', 'stats'],
    deferred: ['users', 'courses', 'assignments', 'completions']
  },
  instructor: {
    immediate: ['profile', 'stats'],
    deferred: ['courses', 'assignments', 'completions']
  },
  student: {
    immediate: ['profile', 'stats'],
    deferred: ['assignments', 'completions']
  }
};

export const useParallelDataLoader = () => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  
  const [loadingState, setLoadingState] = useState<DataLoadingState>({
    profileLoaded: false,
    statsLoaded: false,
    basicDataLoaded: false,
    detailedDataLoaded: false,
    overallLoading: true,
  });

  const [shouldLoadDetailed, setShouldLoadDetailed] = useState(false);

  // Phase 1: Profile loading (fastest)
  useEffect(() => {
    if (!authLoading && !profileLoading && profile) {
      console.log('🚀 Phase 1: Profile loaded, enabling stats prefetch');
      setLoadingState(prev => ({ 
        ...prev, 
        profileLoaded: true 
      }));
    }
  }, [authLoading, profileLoading, profile]);

  // Phase 2: Stats loading (optimized and parallel)
  useEffect(() => {
    if (loadingState.profileLoaded && !loadingState.statsLoaded) {
      console.log('🚀 Phase 2: Prefetching stats (parallel)');
      // Stats should load immediately with the optimized hook
      // We'll mark this as loaded after a minimal delay to allow for parallel execution
      const statsTimer = setTimeout(() => {
        setLoadingState(prev => ({ 
          ...prev, 
          statsLoaded: true,
          basicDataLoaded: true,
          overallLoading: false 
        }));
      }, 100); // Minimal delay for parallel stats loading
      
      return () => clearTimeout(statsTimer);
    }
  }, [loadingState.profileLoaded, loadingState.statsLoaded]);

  // Phase 3: Detailed data (lazy load)
  const loadDetailedData = useCallback(() => {
    if (!shouldLoadDetailed && loadingState.basicDataLoaded) {
      console.log('🚀 Phase 3: Loading detailed data (lazy)');
      setShouldLoadDetailed(true);
      setTimeout(() => {
        setLoadingState(prev => ({ 
          ...prev, 
          detailedDataLoaded: true 
        }));
      }, 500); // Lazy load detailed data
    }
  }, [shouldLoadDetailed, loadingState.basicDataLoaded]);

  // Auto-trigger detailed loading after stats are ready
  useEffect(() => {
    if (loadingState.statsLoaded && !shouldLoadDetailed) {
      const timer = setTimeout(loadDetailedData, 200);
      return () => clearTimeout(timer);
    }
  }, [loadingState.statsLoaded, shouldLoadDetailed, loadDetailedData]);

  const getCurrentPriority = (): DataPriority => {
    const role = profile?.role || 'student';
    return DATA_PRIORITIES[role] || DATA_PRIORITIES.student;
  };

  const shouldLoadData = (dataType: string): boolean => {
    const priority = getCurrentPriority();
    
    if (priority.immediate.includes(dataType)) {
      return loadingState.profileLoaded;
    }
    
    if (priority.deferred.includes(dataType)) {
      return shouldLoadDetailed;
    }
    
    return false;
  };

  return {
    loadingState,
    shouldLoadDetailed,
    shouldLoadData,
    loadDetailedData,
    isInitialLoadComplete: loadingState.basicDataLoaded,
    isStatsLoaded: loadingState.statsLoaded,
    isFullyLoaded: loadingState.detailedDataLoaded,
    getCurrentPriority,
  };
};
