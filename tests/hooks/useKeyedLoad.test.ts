import { describe, it, expect } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useKeyedLoad } from '@/hooks/useKeyedLoad';

describe('useKeyedLoad', () => {
  it('is loading until the attempt for the key finishes', () => {
    const { result } = renderHook(() => useKeyedLoad('a'));
    expect(result.current.loading).toBe(true);

    act(() => result.current.start('a').finish());

    expect(result.current.loading).toBe(false);
  });

  it('stays loaded when the same key loads again', () => {
    const { result } = renderHook(() => useKeyedLoad('a'));
    act(() => result.current.start('a').finish());

    act(() => {
      result.current.start('a');
    });

    expect(result.current.loading).toBe(false);
  });

  it('is loading again when the key changes', () => {
    const { result, rerender } = renderHook(({ key }) => useKeyedLoad(key), {
      initialProps: { key: 'a' },
    });
    act(() => result.current.start('a').finish());

    rerender({ key: 'b' });

    expect(result.current.loading).toBe(true);
  });

  it('ignores an attempt overtaken by a newer key', () => {
    const { result, rerender } = renderHook(({ key }) => useKeyedLoad(key), {
      initialProps: { key: 'a' },
    });
    const stale = result.current.start('a');
    rerender({ key: 'b' });
    const current = result.current.start('b');

    expect(stale.isCurrent()).toBe(false);
    act(() => current.finish());
    act(() => stale.finish());

    expect(result.current.loading).toBe(false);
  });
});
