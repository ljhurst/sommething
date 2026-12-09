import { useState, useCallback } from 'react';
import type { DragEndEvent } from '@dnd-kit/core';

interface UseDragAndDropProps {
  moveBottle: (bottleId: string, targetSlot: number) => Promise<boolean>;
}

export function useDragAndDrop({ moveBottle }: UseDragAndDropProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragStart = useCallback(() => {
    setIsDragging(true);
  }, []);

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      setIsDragging(false);

      const { active, over } = event;
      if (!over || active.id === over.id) return;

      await moveBottle(active.id as string, parseInt(over.id as string, 10));
    },
    [moveBottle]
  );

  const handleDragCancel = useCallback(() => {
    setIsDragging(false);
  }, []);

  return {
    isDragging,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
  };
}
