import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useWines } from '@/hooks/useWines';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { User } from '@supabase/supabase-js';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

const mockUser = { id: 'user-123', email: 'test@example.com' } as User;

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

function mockWineQuery(result: { data: unknown; error: unknown }) {
  const builder = {
    or: vi.fn(),
    order: vi.fn().mockResolvedValue(result),
  };
  builder.or.mockReturnValue(builder);
  const mockSelect = vi.fn().mockReturnValue(builder);
  const mockFrom = vi.fn().mockReturnValue({ select: mockSelect });
  vi.mocked(supabase.from).mockImplementation(mockFrom as unknown as typeof supabase.from);
  return { builder, mockFrom };
}

describe('useWines searchWines', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('requires every word to match the winery or the name', async () => {
    signIn(mockUser);
    const { builder, mockFrom } = mockWineQuery({ data: [{ id: 'wine-1' }], error: null });
    const { result } = renderHook(() => useWines());

    const wines = await result.current.searchWines('argyle winery nuthouse');

    expect(mockFrom).toHaveBeenCalledWith('wines');
    expect(builder.or.mock.calls).toEqual([
      ['winery.ilike.%argyle%,name.ilike.%argyle%'],
      ['winery.ilike.%winery%,name.ilike.%winery%'],
      ['winery.ilike.%nuthouse%,name.ilike.%nuthouse%'],
    ]);
    expect(builder.order).toHaveBeenCalledWith('winery', { ascending: true });
    expect(wines).toEqual([{ id: 'wine-1' }]);
  });

  it('strips characters that could break the filter', async () => {
    signIn(mockUser);
    const { builder } = mockWineQuery({ data: [], error: null });
    const { result } = renderHook(() => useWines());

    await result.current.searchWines('a,b) 50%');

    expect(builder.or.mock.calls).toEqual([
      ['winery.ilike.%ab%,name.ilike.%ab%'],
      ['winery.ilike.%50%,name.ilike.%50%'],
    ]);
  });

  it('returns nothing without querying for a blank search', async () => {
    signIn(mockUser);
    const { mockFrom } = mockWineQuery({ data: [], error: null });
    const { result } = renderHook(() => useWines());

    expect(await result.current.searchWines('  ,% ')).toEqual([]);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('returns nothing when signed out', async () => {
    signIn(null);
    const { mockFrom } = mockWineQuery({ data: [], error: null });
    const { result } = renderHook(() => useWines());

    expect(await result.current.searchWines('argyle')).toEqual([]);
    expect(mockFrom).not.toHaveBeenCalled();
  });
});
