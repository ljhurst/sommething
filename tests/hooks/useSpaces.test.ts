import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { User } from '@supabase/supabase-js';
import { useSpaces } from '@/hooks/useSpaces';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Space } from '@/lib/types';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
    rpc: vi.fn(),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

const user = { id: 'user-123', email: 'test@example.com' } as User;
const space = { id: 'space-1', owner_user_id: 'user-123', rows: 4, columns: 6 } as Space;

describe('useSpaces loading', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user,
      session: null,
      loading: false,
      signUp: vi.fn(),
      signIn: vi.fn(),
      signOut: vi.fn(),
    });
  });

  it('is true until the first load, then false', async () => {
    let finishLoad!: (value: { data: Space[]; error: null }) => void;
    vi.mocked(supabase.from).mockImplementation((() => ({
      select: () => ({
        order: () =>
          new Promise((resolve) => {
            finishLoad = resolve;
          }),
      }),
    })) as unknown as typeof supabase.from);

    const { result } = renderHook(() => useSpaces());
    expect(result.current.loading).toBe(true);

    await act(async () => finishLoad({ data: [space], error: null }));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.spaces).toEqual([space]);
  });

  it('stays false while space members are being fetched', async () => {
    let finishMembers!: (value: { data: []; error: null }) => void;
    vi.mocked(supabase.from).mockImplementation(((table: string) =>
      table === 'space_members'
        ? {
            select: () => ({
              eq: () =>
                new Promise((resolve) => {
                  finishMembers = resolve;
                }),
            }),
          }
        : {
            select: () => ({ order: () => Promise.resolve({ data: [space], error: null }) }),
          }) as unknown as typeof supabase.from);

    const { result } = renderHook(() => useSpaces());
    await waitFor(() => expect(result.current.loading).toBe(false));

    let fetchingMembers!: Promise<unknown>;
    act(() => {
      fetchingMembers = result.current.getSpaceMembers('space-1');
    });
    expect(result.current.loading).toBe(false);

    await act(async () => {
      finishMembers({ data: [], error: null });
      await fetchingMembers;
    });
    expect(result.current.loading).toBe(false);
  });
});
