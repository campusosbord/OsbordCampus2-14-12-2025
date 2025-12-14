
import { useState, useEffect } from 'react';

interface ProgressiveLoadingOptions {
  enabled: boolean;
  delayMs?: number;
  dependencies?: any[];
}

export const useProgressiveLoading = <T>(
  loadFunction: () => Promise<T>,
  options: ProgressiveLoadingOptions
) => {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const { enabled, delayMs = 0, dependencies = [] } = options;

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let timeoutId: NodeJS.Timeout;
    let isCancelled = false;

    const executeLoad = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const result = await loadFunction();
        
        if (!isCancelled) {
          setData(result);
        }
      } catch (err) {
        if (!isCancelled) {
          setError(err instanceof Error ? err : new Error('Unknown error'));
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    if (delayMs > 0) {
      timeoutId = setTimeout(executeLoad, delayMs);
    } else {
      executeLoad();
    }

    return () => {
      isCancelled = true;
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [enabled, delayMs, ...dependencies]);

  return { data, loading, error };
};
