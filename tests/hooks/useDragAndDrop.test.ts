import { describe, it, expect, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import type { DragEndEvent } from '@dnd-kit/core';
import { useDragAndDrop } from '@/hooks/useDragAndDrop';

function dropEvent(activeId: string, overId: string | null): DragEndEvent {
  return {
    active: { id: activeId },
    over: overId === null ? null : { id: overId },
  } as unknown as DragEndEvent;
}

describe('useDragAndDrop', () => {
  it('moves the dragged bottle to the slot it was dropped on', async () => {
    const moveBottle = vi.fn().mockResolvedValue(true);
    const { result } = renderHook(() => useDragAndDrop({ moveBottle }));

    await act(() => result.current.handleDragEnd(dropEvent('bottle-1', '5')));

    expect(moveBottle).toHaveBeenCalledWith('bottle-1', 5);
  });

  it('does nothing when dropped outside the grid', async () => {
    const moveBottle = vi.fn();
    const { result } = renderHook(() => useDragAndDrop({ moveBottle }));

    await act(() => result.current.handleDragEnd(dropEvent('bottle-1', null)));

    expect(moveBottle).not.toHaveBeenCalled();
  });

  it('does nothing when dropped back on itself', async () => {
    const moveBottle = vi.fn();
    const { result } = renderHook(() => useDragAndDrop({ moveBottle }));

    await act(() => result.current.handleDragEnd(dropEvent('bottle-1', 'bottle-1')));

    expect(moveBottle).not.toHaveBeenCalled();
  });

  it('tracks whether a drag is in progress', () => {
    const { result } = renderHook(() => useDragAndDrop({ moveBottle: vi.fn() }));

    act(() => result.current.handleDragStart());
    expect(result.current.isDragging).toBe(true);

    act(() => result.current.handleDragCancel());
    expect(result.current.isDragging).toBe(false);
  });
});
