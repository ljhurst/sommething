import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useSupabaseOperation } from './useSupabaseQuery';
import { useKeyedLoad } from './useKeyedLoad';
import { TABLES, ERROR_MESSAGES } from '@/lib/constants';
import { getErrorMessage } from '@/lib/errorHandling';
import { getUserEmail } from '@/lib/userUtils';
import type { BottleInstance, NewBottleInstance, UpdateBottleInstance } from '@/lib/types';

// Parking slot for a swap: a space holds at most one bottle per slot.
const TEMP_SLOT = 9999;

export function useBottles(spaceId?: string) {
  const { user } = useAuth();
  const { error, setError, execute, executeWithBool } = useSupabaseOperation();
  const [bottles, setBottles] = useState<BottleInstance[]>([]);
  const key = `${user?.id ?? ''}:${spaceId ?? ''}`;
  const { loading, start } = useKeyedLoad(key);

  const fetchBottles = useCallback(async () => {
    const load = start(key);

    try {
      setError(null);

      if (!user || !spaceId) {
        setBottles([]);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from(TABLES.BOTTLES)
        .select(
          `
          *,
          wine:wines(*)
        `
        )
        .eq('space_id', spaceId)
        .order('slot_position', { ascending: true });

      if (fetchError) throw fetchError;

      const bottlesWithUsers = await Promise.all(
        (data || []).map(async (bottle) => ({
          ...bottle,
          added_by: bottle.added_by_user_id
            ? await getUserEmail(bottle.added_by_user_id, user)
            : undefined,
        }))
      );

      if (load.isCurrent()) setBottles(bottlesWithUsers);
    } catch (err) {
      if (load.isCurrent()) setError(getErrorMessage(err, ERROR_MESSAGES.FETCH_FAILED('bottles')));
    } finally {
      load.finish();
    }
  }, [user, spaceId, key, start, setError]);

  const addBottle = useCallback(
    async (bottle: NewBottleInstance): Promise<BottleInstance | null> => {
      if (!user) {
        setError(ERROR_MESSAGES.AUTH_REQUIRED);
        return null;
      }

      return execute(async () => {
        const { data, error: insertError } = await supabase
          .from(TABLES.BOTTLES)
          .insert({
            ...bottle,
            added_by_user_id: user.id,
          })
          .select(
            `
          *,
          wine:wines(*)
        `
          )
          .single();

        if (insertError) throw insertError;

        if (data) {
          setBottles((prev) => [...prev, data].sort((a, b) => a.slot_position - b.slot_position));
        }

        return data;
      }, ERROR_MESSAGES.ADD_FAILED('bottle'));
    },
    [user, execute, setError]
  );

  const updateBottle = useCallback(
    async (id: string, updates: UpdateBottleInstance): Promise<boolean> => {
      return executeWithBool(async () => {
        const { error: updateError } = await supabase
          .from(TABLES.BOTTLES)
          .update(updates)
          .eq('id', id);

        if (updateError) throw updateError;

        setBottles((prev) =>
          prev
            .map((b) => (b.id === id ? { ...b, ...updates } : b))
            .sort((a, b) => a.slot_position - b.slot_position)
        );
      }, ERROR_MESSAGES.UPDATE_FAILED('bottle'));
    },
    [executeWithBool]
  );

  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  const moveBottle = useCallback(
    async (bottleId: string, targetSlot: number): Promise<boolean> => {
      const source = bottles.find((b) => b.id === bottleId);
      if (!source || source.slot_position === targetSlot) return true;
      const sourceSlot = source.slot_position;
      const target = bottles.find((b) => b.slot_position === targetSlot);

      const moved = new Map([[source.id, targetSlot]]);
      const original = new Map([[source.id, sourceSlot]]);
      if (target) {
        moved.set(target.id, sourceSlot);
        original.set(target.id, targetSlot);
      }
      setBottles((prev) => withSlots(prev, moved));

      const saves: SlotSave[] = target
        ? [
            { id: target.id, slot: TEMP_SLOT },
            { id: source.id, slot: targetSlot },
            { id: target.id, slot: sourceSlot },
          ]
        : [{ id: source.id, slot: targetSlot }];

      // Chained so a second drag can't interleave its saves with this one's.
      const run = saveQueue.current.then(() => saveSlots(saves));
      saveQueue.current = run.catch(() => undefined);

      try {
        await run;
        return true;
      } catch (err) {
        // Put the move back, then reload in case a swap saved partway. The reload clears
        // errors as it starts, so set ours after it.
        setBottles((prev) => withSlots(prev, original));
        void fetchBottles();
        setError(getErrorMessage(err, ERROR_MESSAGES.UPDATE_FAILED('bottle')));
        return false;
      }
    },
    [bottles, fetchBottles, setError]
  );

  const deleteBottle = useCallback(
    async (id: string): Promise<boolean> => {
      return executeWithBool(async () => {
        const { error: deleteError } = await supabase.from(TABLES.BOTTLES).delete().eq('id', id);

        if (deleteError) throw deleteError;

        setBottles((prev) => prev.filter((b) => b.id !== id));
      }, ERROR_MESSAGES.DELETE_FAILED('bottle'));
    },
    [executeWithBool]
  );

  useEffect(() => {
    fetchBottles();
  }, [fetchBottles]);

  return {
    bottles,
    loading,
    error,
    addBottle,
    updateBottle,
    moveBottle,
    deleteBottle,
    refetch: fetchBottles,
  };
}

function withSlots(bottles: BottleInstance[], slots: Map<string, number>): BottleInstance[] {
  return bottles
    .map((b) => {
      const slot = slots.get(b.id);
      return slot === undefined ? b : { ...b, slot_position: slot };
    })
    .sort((a, b) => a.slot_position - b.slot_position);
}

interface SlotSave {
  id: string;
  slot: number;
}

async function saveSlots(saves: SlotSave[]): Promise<void> {
  for (const { id, slot } of saves) {
    const { error } = await supabase
      .from(TABLES.BOTTLES)
      .update({ slot_position: slot })
      .eq('id', id);
    if (error) throw error;
  }
}
