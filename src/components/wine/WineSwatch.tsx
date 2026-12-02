import { BubblePattern } from '@/components/bottle/BubblePattern';
import { getWineColor } from '@/lib/wineUtils';
import type { WineType } from '@/lib/types';

interface WineSwatchProps {
  type: WineType;
  sparkling: boolean;
  className?: string;
}

export function WineSwatch({ type, sparkling, className = '' }: WineSwatchProps) {
  return (
    <span
      data-testid="wine-swatch"
      className={`relative block flex-shrink-0 overflow-hidden rounded-full ${className}`.trim()}
      style={{ backgroundColor: getWineColor(type) }}
    >
      {sparkling && <BubblePattern />}
    </span>
  );
}
