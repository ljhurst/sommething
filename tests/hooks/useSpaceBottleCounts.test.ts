import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useSpaceBottleCounts } from '@/hooks/useSpaceBottleCounts';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { logger } from '@/lib/logger';
import type { Space } from '@/lib/types';
import type { User } from '@supabase/supabase-js';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/lib/logger', () => ({
  logger: { error: vi.fn() },
}));

const mockUser = { id: 'user-123', email: 'test@example.com' } as User;

const makeSpace = (id: string): Space => ({ id, name: id, rows: 4, columns: 6 }) as Space;

const spaces = [makeSpace('space-1'), makeSpace('space-2')];

type QueryResult = { data: unknown; error: unknown };

function signIn(user: User | null) {
  vi.mocked(useAuth).mockReturnValue({
    user,
    session: null,
    loading: false,
    signUp: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(),
  });
}

function mockBottleQueries(...results: Array<QueryResult | Promise<QueryResult>>) {
  const mockIn = vi.fn();
  results.forEach((result) => mockIn.mockReturnValueOnce(Promise.resolve(result)));
  const mockSelect = vi.fn().mockReturnValue({ in: mockIn });
  const mockFrom = vi.fn().mockReturnValue({ select: mockSelect });
  vi.mocked(supabase.from).mockImplementation(mockFrom as unknown as typeof supabase.from);
  return { mockFrom, mockSelect, mockIn };
}

describe('useSpaceBottleCounts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('counts bottles in spaces other than the one being viewed', async () => {
    signIn(mockUser);
    const { mockFrom, mockSelect, mockIn } = mockBottleQueries({
      data: [{ space_id: 'space-2' }],
      error: null,
    });

    const { result } = renderHook(() => useSpaceBottleCounts(spaces, 'space-1:0'));

    await waitFor(() => {
      expect(result.current).toEqual({ 'space-1': 0, 'space-2': 1 });
    });
    expect(mockFrom).toHaveBeenCalledWith('bottle_instances');
    expect(mockSelect).toHaveBeenCalledWith('space_id');
    expect(mockIn).toHaveBeenCalledWith('space_id', ['space-1', 'space-2']);
  });

  it('tallies several bottles per space', async () => {
    signIn(mockUser);
    mockBottleQueries({
      data: [{ space_id: 'space-1' }, { space_id: 'space-2' }, { space_id: 'space-2' }],
      error: null,
    });

    const { result } = renderHook(() => useSpaceBottleCounts(spaces, 'space-1:1'));

    await waitFor(() => {
      expect(result.current).toEqual({ 'space-1': 1, 'space-2': 2 });
    });
  });

  it('skips the query when the user is signed out', async () => {
    signIn(null);
    const { mockFrom } = mockBottleQueries();

    const { result } = renderHook(() => useSpaceBottleCounts(spaces, 'space-1:0'));

    await act(async () => {});
    expect(result.current).toEqual({});
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('refetches when the refresh key changes', async () => {
    signIn(mockUser);
    const { mockIn } = mockBottleQueries(
      { data: [{ space_id: 'space-2' }], error: null },
      { data: [{ space_id: 'space-2' }, { space_id: 'space-2' }], error: null }
    );

    const { result, rerender } = renderHook(({ key }) => useSpaceBottleCounts(spaces, key), {
      initialProps: { key: 'space-2:1' },
    });
    await waitFor(() => {
      expect(result.current['space-2']).toBe(1);
    });

    rerender({ key: 'space-2:2' });

    await waitFor(() => {
      expect(result.current['space-2']).toBe(2);
    });
    expect(mockIn).toHaveBeenCalledTimes(2);
  });

  it('does not query again when the refresh key is unchanged', async () => {
    signIn(mockUser);
    const { mockIn } = mockBottleQueries({ data: [{ space_id: 'space-2' }], error: null });

    const { result, rerender } = renderHook(({ key }) => useSpaceBottleCounts(spaces, key), {
      initialProps: { key: 'space-2:1' },
    });
    await waitFor(() => {
      expect(result.current['space-2']).toBe(1);
    });

    rerender({ key: 'space-2:1' });
    await act(async () => {});

    expect(mockIn).toHaveBeenCalledTimes(1);
  });

  it('keeps the previous counts and logs when a refetch fails', async () => {
    signIn(mockUser);
    const failure = new Error('boom');
    mockBottleQueries(
      { data: [{ space_id: 'space-2' }], error: null },
      { data: null, error: failure }
    );

    const { result, rerender } = renderHook(({ key }) => useSpaceBottleCounts(spaces, key), {
      initialProps: { key: 'space-2:1' },
    });
    await waitFor(() => {
      expect(result.current['space-2']).toBe(1);
    });

    rerender({ key: 'space-2:2' });

    await waitFor(() => {
      expect(logger.error).toHaveBeenCalledTimes(1);
    });
    expect(logger.error).toHaveBeenCalledWith('Failed to fetch bottle counts', failure);
    expect(result.current['space-2']).toBe(1);
  });

  it('ignores a slower response that arrives after a newer one', async () => {
    signIn(mockUser);
    let resolveOlder: (value: QueryResult) => void = () => {};
    const older = new Promise<QueryResult>((resolve) => {
      resolveOlder = resolve;
    });
    const mockIn = vi
      .fn()
      .mockReturnValueOnce(older)
      .mockReturnValueOnce(
        Promise.resolve({ data: [{ space_id: 'space-2' }, { space_id: 'space-2' }], error: null })
      );
    const mockSelect = vi.fn().mockReturnValue({ in: mockIn });
    vi.mocked(supabase.from).mockImplementation(
      vi.fn().mockReturnValue({ select: mockSelect }) as unknown as typeof supabase.from
    );

    const { result, rerender } = renderHook(({ key }) => useSpaceBottleCounts(spaces, key), {
      initialProps: { key: 'space-2:1' },
    });
    rerender({ key: 'space-2:2' });
    await waitFor(() => {
      expect(result.current['space-2']).toBe(2);
    });

    await act(async () => {
      resolveOlder({ data: [{ space_id: 'space-2' }], error: null });
    });

    expect(result.current['space-2']).toBe(2);
  });
});
