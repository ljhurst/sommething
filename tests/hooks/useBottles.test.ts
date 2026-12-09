import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useBottles } from '@/hooks/useBottles';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { WineType } from '@/lib/types';
import type { BottleInstance, NewBottleInstance } from '@/lib/types';
import type { User } from '@supabase/supabase-js';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
    rpc: vi.fn(),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

describe('useBottles', () => {
  const mockUser = {
    id: 'user-123',
    email: 'test@example.com',
    aud: 'authenticated',
    role: 'authenticated',
    created_at: '2024-01-01T00:00:00Z',
    app_metadata: {},
    user_metadata: {},
  } as User;
  const mockBottles: BottleInstance[] = [
    {
      id: 'bottle-1',
      wine_id: 'wine-1',
      space_id: 'space-1',
      slot_position: 1,
      added_at: '2024-01-01T00:00:00Z',
      added_by_user_id: 'user-1',
      wine: {
        id: 'wine-1',
        created_by_user_id: 'user-123',
        winery: 'Test Winery',
        name: 'Test Wine',
        type: WineType.RED,
        sparkling: false,
        year: 2020,
        price: 50,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      },
    },
    {
      id: 'bottle-2',
      wine_id: 'wine-2',
      space_id: 'space-1',
      slot_position: 2,
      added_at: '2024-01-01T00:00:00Z',
      added_by_user_id: 'user-1',
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('fetchBottles', () => {
    it('should fetch bottles successfully when user is authenticated', async () => {
      vi.mocked(useAuth).mockReturnValue({
        user: mockUser,
        session: null,
        loading: false,
        signUp: vi.fn(),
        signIn: vi.fn(),
        signOut: vi.fn(),
      });

      const mockEq = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockResolvedValue({ data: mockBottles, error: null });
      const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });
      const mockFrom = vi.fn().mockReturnValue({ select: mockSelect });
      const mockRpc = vi.fn().mockResolvedValue({ data: 'test@example.com', error: null });

      mockEq.mockReturnValue({ order: mockOrder });
      vi.mocked(supabase.from).mockImplementation(mockFrom as unknown as typeof supabase.from);
      vi.mocked(supabase.rpc).mockImplementation(mockRpc as unknown as typeof supabase.rpc);

      const { result } = renderHook(() => useBottles('space-1'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.bottles).toHaveLength(2);
      expect(result.current.error).toBeNull();
      expect(mockFrom).toHaveBeenCalledWith('bottle_instances');
    });

    it('should return empty array when user is not authenticated', async () => {
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        session: null,
        loading: false,
        signUp: vi.fn(),
        signIn: vi.fn(),
        signOut: vi.fn(),
      });

      const { result } = renderHook(() => useBottles('space-1'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.bottles).toEqual([]);
      expect(result.current.error).toBeNull();
    });

    it('should return empty array when spaceId is not provided', async () => {
      vi.mocked(useAuth).mockReturnValue({
        user: mockUser,
        session: null,
        loading: false,
        signUp: vi.fn(),
        signIn: vi.fn(),
        signOut: vi.fn(),
      });

      const { result } = renderHook(() => useBottles());

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.bottles).toEqual([]);
      expect(result.current.error).toBeNull();
    });

    it('should handle fetch errors', async () => {
      vi.mocked(useAuth).mockReturnValue({
        user: mockUser,
        session: null,
        loading: false,
        signUp: vi.fn(),
        signIn: vi.fn(),
        signOut: vi.fn(),
      });

      const mockError = new Error('Database error');
      const mockEq = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockResolvedValue({ data: null, error: mockError });
      const mockSelect = vi.fn().mockReturnValue({ eq: mockEq });
      const mockFrom = vi.fn().mockReturnValue({
        select: mockSelect,
      });

      mockEq.mockReturnValue({ order: mockOrder });
      vi.mocked(supabase.from).mockImplementation(mockFrom as unknown as typeof supabase.from);

      const { result } = renderHook(() => useBottles('space-1'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.error).toBe('Database error');
      expect(result.current.bottles).toEqual([]);
    });

    it('should filter by spaceId when provided', async () => {
      vi.mocked(useAuth).mockReturnValue({
        user: mockUser,
        session: null,
        loading: false,
        signUp: vi.fn(),
        signIn: vi.fn(),
        signOut: vi.fn(),
      });

      const mockEq = vi.fn().mockReturnThis();
      const mockSelect = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockResolvedValue({ data: mockBottles, error: null });
      const mockFrom = vi.fn().mockReturnValue({
        select: mockSelect,
      });

      mockSelect.mockReturnValue({ eq: mockEq });
      mockEq.mockReturnValue({ order: mockOrder });
      vi.mocked(supabase.from).mockImplementation(mockFrom as unknown as typeof supabase.from);

      renderHook(() => useBottles('space-123'));

      await waitFor(() => {
        expect(mockEq).toHaveBeenCalledWith('space_id', 'space-123');
      });
    });
  });

  describe('addBottle', () => {
    it('should add a bottle successfully', async () => {
      vi.mocked(useAuth).mockReturnValue({
        user: mockUser,
        session: null,
        loading: false,
        signUp: vi.fn(),
        signIn: vi.fn(),
        signOut: vi.fn(),
      });

      const newBottle: NewBottleInstance = {
        wine_id: 'wine-3',
        space_id: 'space-1',
        slot_position: 3,
      };

      const addedBottle: BottleInstance = {
        id: 'bottle-3',
        ...newBottle,
        added_at: '2024-01-02T00:00:00Z',
        added_by_user_id: 'user-1',
      };

      const mockSingle = vi.fn().mockResolvedValue({ data: addedBottle, error: null });
      const mockSelect = vi.fn().mockReturnValue({ single: mockSingle });
      const mockInsert = vi.fn().mockReturnValue({ select: mockSelect });
      const mockFrom = vi.fn().mockReturnValue({ insert: mockInsert });

      vi.mocked(supabase.from).mockImplementation(mockFrom as unknown as typeof supabase.from);

      const mockOrderSelect = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockResolvedValue({ data: [], error: null });
      mockOrderSelect.mockReturnValue({ order: mockOrder });

      const { result } = renderHook(() => useBottles());

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      const bottle = await result.current.addBottle(newBottle);

      expect(bottle).toEqual(addedBottle);
      expect(mockInsert).toHaveBeenCalledWith({
        ...newBottle,
        added_by_user_id: mockUser.id,
      });
    });

    it('should return null and set error when user is not authenticated', async () => {
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        session: null,
        loading: false,
        signUp: vi.fn(),
        signIn: vi.fn(),
        signOut: vi.fn(),
      });

      const { result } = renderHook(() => useBottles());

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      const newBottle: NewBottleInstance = {
        wine_id: 'wine-3',
        space_id: 'space-1',
        slot_position: 3,
      };

      const bottle = await result.current.addBottle(newBottle);

      await waitFor(() => {
        expect(result.current.error).toBe('You must be logged in to perform this action');
      });

      expect(bottle).toBeNull();
    });

    it('should handle insert errors', async () => {
      vi.mocked(useAuth).mockReturnValue({
        user: mockUser,
        session: null,
        loading: false,
        signUp: vi.fn(),
        signIn: vi.fn(),
        signOut: vi.fn(),
      });

      const mockError = new Error('Insert failed');
      const mockSingle = vi.fn().mockResolvedValue({ data: null, error: mockError });
      const mockSelect = vi.fn().mockReturnValue({ single: mockSingle });
      const mockInsert = vi.fn().mockReturnValue({ select: mockSelect });

      const mockOrderSelect = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockResolvedValue({ data: [], error: null });

      const mockFrom = vi.fn((table: string) => {
        if (table === 'bottle_instances') {
          return { insert: mockInsert, select: mockOrderSelect };
        }
        return { select: mockOrderSelect };
      });

      mockOrderSelect.mockReturnValue({ order: mockOrder });
      vi.mocked(supabase.from).mockImplementation(mockFrom as unknown as typeof supabase.from);

      const { result } = renderHook(() => useBottles());

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      const newBottle: NewBottleInstance = {
        wine_id: 'wine-3',
        space_id: 'space-1',
        slot_position: 3,
      };

      const bottle = await result.current.addBottle(newBottle);

      await waitFor(() => {
        expect(result.current.error).toBe('Insert failed');
      });

      expect(bottle).toBeNull();
    });
  });

  describe('updateBottle', () => {
    it('should update a bottle successfully', async () => {
      vi.mocked(useAuth).mockReturnValue({
        user: mockUser,
        session: null,
        loading: false,
        signUp: vi.fn(),
        signIn: vi.fn(),
        signOut: vi.fn(),
      });

      const mockEq = vi.fn().mockResolvedValue({ error: null });
      const mockUpdate = vi.fn().mockReturnValue({ eq: mockEq });
      const mockFrom = vi.fn().mockReturnValue({ update: mockUpdate });

      vi.mocked(supabase.from).mockImplementation(mockFrom as unknown as typeof supabase.from);

      const mockSelect = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockResolvedValue({ data: mockBottles, error: null });
      mockSelect.mockReturnValue({ order: mockOrder });

      const { result } = renderHook(() => useBottles());

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      const success = await result.current.updateBottle('bottle-1', { slot_position: 5 });

      expect(success).toBe(true);
      expect(mockUpdate).toHaveBeenCalledWith({ slot_position: 5 });
      expect(mockEq).toHaveBeenCalledWith('id', 'bottle-1');
    });

    it('should handle update errors', async () => {
      vi.mocked(useAuth).mockReturnValue({
        user: mockUser,
        session: null,
        loading: false,
        signUp: vi.fn(),
        signIn: vi.fn(),
        signOut: vi.fn(),
      });

      const mockError = new Error('Update failed');
      const mockEq = vi.fn().mockResolvedValue({ error: mockError });
      const mockUpdate = vi.fn().mockReturnValue({ eq: mockEq });

      const mockSelect = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockResolvedValue({ data: [], error: null });

      const mockFrom = vi.fn((table: string) => {
        if (table === 'bottle_instances') {
          return { update: mockUpdate, select: mockSelect };
        }
        return { select: mockSelect };
      });

      mockSelect.mockReturnValue({ order: mockOrder });
      vi.mocked(supabase.from).mockImplementation(mockFrom as unknown as typeof supabase.from);

      const { result } = renderHook(() => useBottles());

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      const success = await result.current.updateBottle('bottle-1', { slot_position: 5 });

      await waitFor(() => {
        expect(result.current.error).toBe('Update failed');
      });

      expect(success).toBe(false);
    });
  });

  describe('deleteBottle', () => {
    it('should delete a bottle successfully', async () => {
      vi.mocked(useAuth).mockReturnValue({
        user: mockUser,
        session: null,
        loading: false,
        signUp: vi.fn(),
        signIn: vi.fn(),
        signOut: vi.fn(),
      });

      const mockEq = vi.fn().mockResolvedValue({ error: null });
      const mockDelete = vi.fn().mockReturnValue({ eq: mockEq });
      const mockFrom = vi.fn().mockReturnValue({ delete: mockDelete });

      vi.mocked(supabase.from).mockImplementation(mockFrom as unknown as typeof supabase.from);

      const mockSelect = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockResolvedValue({ data: mockBottles, error: null });
      mockSelect.mockReturnValue({ order: mockOrder });

      const { result } = renderHook(() => useBottles());

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      const success = await result.current.deleteBottle('bottle-1');

      expect(success).toBe(true);
      expect(mockDelete).toHaveBeenCalled();
      expect(mockEq).toHaveBeenCalledWith('id', 'bottle-1');
    });

    it('should handle delete errors', async () => {
      vi.mocked(useAuth).mockReturnValue({
        user: mockUser,
        session: null,
        loading: false,
        signUp: vi.fn(),
        signIn: vi.fn(),
        signOut: vi.fn(),
      });

      const mockError = new Error('Delete failed');
      const mockEq = vi.fn().mockResolvedValue({ error: mockError });
      const mockDelete = vi.fn().mockReturnValue({ eq: mockEq });

      const mockSelect = vi.fn().mockReturnThis();
      const mockOrder = vi.fn().mockResolvedValue({ data: [], error: null });

      const mockFrom = vi.fn((table: string) => {
        if (table === 'bottle_instances') {
          return { delete: mockDelete, select: mockSelect };
        }
        return { select: mockSelect };
      });

      mockSelect.mockReturnValue({ order: mockOrder });
      vi.mocked(supabase.from).mockImplementation(mockFrom as unknown as typeof supabase.from);

      const { result } = renderHook(() => useBottles());

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      const success = await result.current.deleteBottle('bottle-1');

      await waitFor(() => {
        expect(result.current.error).toBe('Delete failed');
      });

      expect(success).toBe(false);
    });
  });

  type FetchResult = { data: BottleInstance[] | null; error: Error | null };

  function deferred<T>() {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>((r) => {
      resolve = r;
    });
    return { promise, resolve };
  }

  function signIn() {
    vi.mocked(useAuth).mockReturnValue({
      user: mockUser,
      session: null,
      loading: false,
      signUp: vi.fn(),
      signIn: vi.fn(),
      signOut: vi.fn(),
    });
    vi.mocked(supabase.rpc).mockImplementation(
      vi.fn().mockResolvedValue({
        data: 'test@example.com',
        error: null,
      }) as unknown as typeof supabase.rpc
    );
  }

  // Each fetch for a space resolves when the test says so, to control response order.
  function mockFetches() {
    const pending = new Map<string, ReturnType<typeof deferred<FetchResult>>[]>();
    const update = vi.fn();
    vi.mocked(supabase.from).mockImplementation((() => ({
      select: () => ({
        eq: (_column: string, spaceId: string) => ({
          order: () => {
            const d = deferred<FetchResult>();
            pending.set(spaceId, [...(pending.get(spaceId) ?? []), d]);
            return d.promise;
          },
        }),
      }),
      update,
    })) as unknown as typeof supabase.from);
    const respond = (
      spaceId: string,
      data: BottleInstance[] | null,
      error: Error | null = null
    ) => {
      const queue = pending.get(spaceId) ?? [];
      const next = queue.shift();
      if (!next) throw new Error(`no pending fetch for ${spaceId}`);
      next.resolve({ data, error });
    };
    return { respond, update };
  }

  describe('loading', () => {
    it('stays false while a bottle update is saving', async () => {
      signIn();
      const { respond, update } = mockFetches();
      const save = deferred<{ error: null }>();
      update.mockReturnValue({ eq: () => save.promise });

      const { result } = renderHook(() => useBottles('space-1'));
      respond('space-1', mockBottles);
      await waitFor(() => expect(result.current.loading).toBe(false));

      let saving!: Promise<boolean>;
      act(() => {
        saving = result.current.updateBottle('bottle-1', { slot_position: 5 });
      });
      expect(result.current.loading).toBe(false);

      await act(async () => {
        save.resolve({ error: null });
        await saving;
      });
      expect(result.current.loading).toBe(false);
    });

    it('stays false during a refetch and keeps the bottles in place', async () => {
      signIn();
      const { respond } = mockFetches();

      const { result } = renderHook(() => useBottles('space-1'));
      respond('space-1', mockBottles);
      await waitFor(() => expect(result.current.loading).toBe(false));

      let refetching!: Promise<void>;
      act(() => {
        refetching = result.current.refetch();
      });
      expect(result.current.loading).toBe(false);
      expect(result.current.bottles).toHaveLength(2);

      await act(async () => {
        respond('space-1', [mockBottles[0]]);
        await refetching;
      });
      expect(result.current.bottles).toHaveLength(1);
    });

    it('is true after switching space until that space has loaded', async () => {
      signIn();
      const { respond } = mockFetches();

      const { result, rerender } = renderHook(({ spaceId }) => useBottles(spaceId), {
        initialProps: { spaceId: 'space-1' },
      });
      respond('space-1', mockBottles);
      await waitFor(() => expect(result.current.loading).toBe(false));

      rerender({ spaceId: 'space-2' });
      expect(result.current.loading).toBe(true);

      await act(async () => respond('space-2', [mockBottles[1]]));
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.bottles).toEqual([expect.objectContaining({ id: 'bottle-2' })]);
    });

    it('ignores a slow response for a space that is no longer shown', async () => {
      signIn();
      const { respond } = mockFetches();

      const { result, rerender } = renderHook(({ spaceId }) => useBottles(spaceId), {
        initialProps: { spaceId: 'space-1' },
      });
      rerender({ spaceId: 'space-2' });

      await act(async () => respond('space-2', [mockBottles[1]]));
      await waitFor(() => expect(result.current.loading).toBe(false));

      await act(async () => respond('space-1', mockBottles));
      expect(result.current.loading).toBe(false);
      expect(result.current.bottles).toEqual([expect.objectContaining({ id: 'bottle-2' })]);
    });
  });

  describe('moveBottle', () => {
    // Records each save as [bottle id, slot] and resolves it when the test says so.
    function mockSaves(update: ReturnType<typeof vi.fn>) {
      const saves: [string, number][] = [];
      const gates: ReturnType<typeof deferred<{ error: Error | null }>>[] = [];
      update.mockImplementation((updates: { slot_position: number }) => ({
        eq: (_column: string, id: string) => {
          saves.push([id, updates.slot_position]);
          const gate = deferred<{ error: Error | null }>();
          gates.push(gate);
          return gate.promise;
        },
      }));
      const settleNext = async (error: Error | null = null) => {
        await waitFor(() => expect(gates.length).toBeGreaterThan(0));
        gates.shift()!.resolve({ error });
      };
      return { saves, settleNext };
    }

    async function renderLoaded() {
      signIn();
      const fetches = mockFetches();
      const hook = renderHook(() => useBottles('space-1'));
      fetches.respond('space-1', mockBottles);
      await waitFor(() => expect(hook.result.current.bottles).toHaveLength(2));
      return { ...fetches, result: hook.result };
    }

    const slotOf = (bottles: BottleInstance[], id: string) =>
      bottles.find((b) => b.id === id)?.slot_position;

    it('shows a bottle in an empty slot before the save finishes', async () => {
      const { result, update } = await renderLoaded();
      const { saves, settleNext } = mockSaves(update);

      let moving!: Promise<boolean>;
      act(() => {
        moving = result.current.moveBottle('bottle-1', 5);
      });
      expect(slotOf(result.current.bottles, 'bottle-1')).toBe(5);

      await act(async () => {
        await settleNext();
        expect(await moving).toBe(true);
      });
      expect(saves).toEqual([['bottle-1', 5]]);
      expect(slotOf(result.current.bottles, 'bottle-1')).toBe(5);
    });

    it('swaps two bottles at once, then saves through a temporary slot', async () => {
      const { result, update } = await renderLoaded();
      const { saves, settleNext } = mockSaves(update);

      let moving!: Promise<boolean>;
      act(() => {
        moving = result.current.moveBottle('bottle-1', 2);
      });
      expect(slotOf(result.current.bottles, 'bottle-1')).toBe(2);
      expect(slotOf(result.current.bottles, 'bottle-2')).toBe(1);

      await act(async () => {
        await settleNext();
        await settleNext();
        await settleNext();
        expect(await moving).toBe(true);
      });
      expect(saves).toEqual([
        ['bottle-2', 9999],
        ['bottle-1', 2],
        ['bottle-2', 1],
      ]);
    });

    it('reports a failed save and reloads what was saved', async () => {
      const { result, update, respond } = await renderLoaded();
      const { settleNext } = mockSaves(update);

      let moving!: Promise<boolean>;
      act(() => {
        moving = result.current.moveBottle('bottle-1', 5);
      });

      await act(async () => {
        await settleNext(new Error('Save failed'));
        expect(await moving).toBe(false);
      });
      expect(result.current.error).toBe('Save failed');

      await act(async () => respond('space-1', mockBottles));
      await waitFor(() => expect(slotOf(result.current.bottles, 'bottle-1')).toBe(1));
      expect(result.current.loading).toBe(false);
    });

    it('puts the bottles back when neither the save nor the reload gets through', async () => {
      const { result, update, respond } = await renderLoaded();
      const { settleNext } = mockSaves(update);

      let moving!: Promise<boolean>;
      act(() => {
        moving = result.current.moveBottle('bottle-1', 2);
      });

      await act(async () => {
        await settleNext(new Error('Offline'));
        expect(await moving).toBe(false);
      });
      await act(async () => respond('space-1', null, new Error('Offline')));

      expect(slotOf(result.current.bottles, 'bottle-1')).toBe(1);
      expect(slotOf(result.current.bottles, 'bottle-2')).toBe(2);
      expect(result.current.error).toBeTruthy();
    });
  });
});
