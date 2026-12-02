import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WineFridgeGrid } from '@/components/grid/WineFridgeGrid';
import { WineType, type BottleInstance } from '@/lib/types';

function renderGrid(rows: number, columns: number, bottles: BottleInstance[] = []) {
  return render(
    <WineFridgeGrid
      rows={rows}
      columns={columns}
      bottles={bottles}
      onBottleClick={vi.fn()}
      onEmptySlotClick={vi.fn()}
      onDragStart={vi.fn()}
      onDragEnd={vi.fn()}
      onDragCancel={vi.fn()}
      isDragging={false}
    />
  );
}

function emptySlots() {
  return screen.queryAllByRole('button', { name: /Add bottle to slot/ });
}

describe('WineFridgeGrid', () => {
  it('draws one slot per row and column of the space', () => {
    renderGrid(3, 5);

    expect(emptySlots()).toHaveLength(15);
    expect(screen.getByLabelText('Add bottle to slot 15')).toBeInTheDocument();
    expect(screen.queryByLabelText('Add bottle to slot 16')).not.toBeInTheDocument();
  });

  it('lays the slots out in the space’s number of columns', () => {
    const { container } = renderGrid(3, 5);

    const grid = container.querySelector('.grid') as HTMLElement;
    expect(grid.style.gridTemplateColumns).toBe('repeat(5, minmax(0, 1fr))');
  });

  it('still draws a 6 by 4 fridge as 24 slots in 4 columns', () => {
    const { container } = renderGrid(6, 4);

    expect(emptySlots()).toHaveLength(24);
    const grid = container.querySelector('.grid') as HTMLElement;
    expect(grid.style.gridTemplateColumns).toBe('repeat(4, minmax(0, 1fr))');
  });

  it('shows a bottle in its slot and leaves the others empty', () => {
    const bottle: BottleInstance = {
      id: 'bottle-1',
      wine_id: 'wine-1',
      space_id: 'space-1',
      slot_position: 7,
      added_at: '2024-01-01T00:00:00Z',
      added_by_user_id: 'user-1',
      wine: {
        id: 'wine-1',
        created_by_user_id: 'user-1',
        winery: 'Argyle Winery',
        name: 'Nuthouse',
        type: WineType.RED,
        sparkling: false,
        year: 2024,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      },
    };

    renderGrid(3, 5, [bottle]);

    expect(screen.getByText('Argyle Winery')).toBeInTheDocument();
    expect(emptySlots()).toHaveLength(14);
    expect(screen.queryByLabelText('Add bottle to slot 7')).not.toBeInTheDocument();
  });
});
