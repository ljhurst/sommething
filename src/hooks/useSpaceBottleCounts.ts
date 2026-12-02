import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { TABLES } from '@/lib/constants';
import { logger } from '@/lib/logger';
import type { Space } from '@/lib/types';

export function useSpaceBottleCounts(spaces: Space[], refreshKey: string) {
  const { user } = useAuth();
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!user || spaces.length === 0) {
      setCounts({});
      return;
    }

    let cancelled = false;

    async function fetchCounts() {
      try {
        const { data, error: fetchError } = await supabase
          .from(TABLES.BOTTLES)
          .select('space_id')
          .in(
            'space_id',
            spaces.map((s) => s.id)
          );

        if (fetchError) throw fetchError;

        const tally: Record<string, number> = {};
        spaces.forEach((s) => {
          tally[s.id] = 0;
        });
        (data || []).forEach((row) => {
          if (tally[row.space_id] !== undefined) tally[row.space_id]++;
        });

        if (!cancelled) setCounts(tally);
      } catch (err) {
        if (!cancelled) logger.error('Failed to fetch bottle counts', err);
      }
    }

    fetchCounts();

    return () => {
      cancelled = true;
    };
    // refreshKey is not read here; a change to it is what triggers the refetch
  }, [user, spaces, refreshKey]);

  return counts;
}
