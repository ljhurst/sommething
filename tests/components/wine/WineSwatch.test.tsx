import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WineSwatch } from '@/components/wine/WineSwatch';
import { getWineColor } from '@/lib/wineUtils';
import { WineType } from '@/lib/types';

describe('WineSwatch', () => {
  it('is filled with the colour of the wine type', () => {
    render(<WineSwatch type={WineType.ROSE} sparkling={false} />);

    expect(screen.getByTestId('wine-swatch')).toHaveStyle({
      backgroundColor: getWineColor(WineType.ROSE),
    });
  });

  it('draws bubbles only when the wine is sparkling', () => {
    const { rerender } = render(<WineSwatch type={WineType.RED} sparkling={false} />);
    expect(screen.queryByTestId('bubble-pattern')).not.toBeInTheDocument();

    rerender(<WineSwatch type={WineType.RED} sparkling />);
    expect(screen.getByTestId('bubble-pattern')).toBeInTheDocument();
  });

  it('applies the size classes it is given', () => {
    render(<WineSwatch type={WineType.WHITE} sparkling={false} className="h-8 w-8" />);

    expect(screen.getByTestId('wine-swatch')).toHaveClass('h-8', 'w-8');
  });
});
