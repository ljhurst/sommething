import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { BottleCircle } from '@/components/bottle/BottleCircle';
import { WineType, type BottleInstance, type Wine } from '@/lib/types';

describe('BottleCircle', () => {
  const mockWine: Wine = {
    id: 'wine-1',
    created_by_user_id: 'user-1',
    winery: 'Test Winery',
    name: 'Test Wine',
    type: WineType.RED,
    sparkling: false,
    year: 2020,
    price: 25.0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const mockBottle: BottleInstance = {
    id: '1',
    wine_id: 'wine-1',
    space_id: 'space-1',
    slot_position: 5,
    added_at: new Date().toISOString(),
    added_by_user_id: 'user-1',
    wine: mockWine,
  };

  it('should render bottle with winery name', () => {
    const onClick = vi.fn();
    const { getByText } = render(<BottleCircle bottle={mockBottle} onClick={onClick} />);

    expect(getByText('Test Winery')).toBeInTheDocument();
  });

  it('should render bottle with wine name', () => {
    const onClick = vi.fn();
    const { getByText } = render(<BottleCircle bottle={mockBottle} onClick={onClick} />);

    expect(getByText('Test Wine')).toBeInTheDocument();
  });

  it('should display slot number', () => {
    const onClick = vi.fn();
    const { getByText } = render(<BottleCircle bottle={mockBottle} onClick={onClick} />);

    expect(getByText('5')).toBeInTheDocument();
  });

  it('should call onClick when clicked', () => {
    const onClick = vi.fn();
    const { getByRole } = render(<BottleCircle bottle={mockBottle} onClick={onClick} />);

    const button = getByRole('button');
    button.click();

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('should have correct aria-label', () => {
    const onClick = vi.fn();
    const { getByLabelText } = render(<BottleCircle bottle={mockBottle} onClick={onClick} />);

    const button = getByLabelText('Test Winery Test Wine');
    expect(button).toBeInTheDocument();
  });

  it('should draw bubbles on a sparkling wine', () => {
    const sparkling: BottleInstance = {
      ...mockBottle,
      wine: { ...mockWine, sparkling: true },
    };
    const { getByTestId } = render(<BottleCircle bottle={sparkling} onClick={vi.fn()} />);

    expect(getByTestId('bubble-pattern')).toBeInTheDocument();
  });

  it('should keep the bubbles off the winery text', () => {
    const sparkling: BottleInstance = {
      ...mockBottle,
      wine: { ...mockWine, sparkling: true },
    };
    const { getByTestId } = render(<BottleCircle bottle={sparkling} onClick={vi.fn()} />);

    const circles = Array.from(getByTestId('bubble-pattern').querySelectorAll('circle'));
    expect(circles.every((c) => Math.abs(Number(c.getAttribute('cy')) - 50) >= 10)).toBe(true);
  });

  it('should not draw bubbles on a still wine', () => {
    const { queryByTestId } = render(<BottleCircle bottle={mockBottle} onClick={vi.fn()} />);

    expect(queryByTestId('bubble-pattern')).not.toBeInTheDocument();
  });
});
