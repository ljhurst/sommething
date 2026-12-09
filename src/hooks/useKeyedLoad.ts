import { useCallback, useRef, useState } from 'react';

export interface LoadAttempt {
  isCurrent: () => boolean;
  finish: () => void;
}

export interface KeyedLoad {
  loading: boolean;
  start: (key: string) => LoadAttempt;
}

/**
 * Tracks whether data has loaded for the current key (such as a user or space id).
 * Reloads for the same key keep `loading` false; results for a key that is no longer
 * current should be dropped via `isCurrent`.
 */
export function useKeyedLoad(key: string): KeyedLoad {
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const latestKey = useRef(key);

  const start = useCallback((requestKey: string): LoadAttempt => {
    latestKey.current = requestKey;
    const isCurrent = () => latestKey.current === requestKey;
    return {
      isCurrent,
      finish: () => {
        if (isCurrent()) setLoadedKey(requestKey);
      },
    };
  }, []);

  return { loading: loadedKey !== key, start };
}
