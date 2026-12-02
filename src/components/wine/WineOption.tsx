import { describeWineType } from '@/lib/wineUtils';
import type { Wine } from '@/lib/types';

interface WineOptionProps {
  wine: Wine;
  selected: boolean;
  onSelect: (wine: Wine) => void;
}

export function WineOption({ wine, selected, onSelect }: WineOptionProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(wine)}
      className={`w-full text-left p-3 rounded-lg border-2 transition-colors ${
        selected ? 'border-wine-red bg-wine-red/5' : 'border-gray-200 hover:border-gray-300'
      }`}
    >
      <div className="font-medium text-gray-900">{wine.winery}</div>
      <div className="text-sm text-gray-600">
        {wine.name} • {wine.year} • {describeWineType(wine)}
      </div>
      {wine.price && <div className="text-xs text-gray-500 mt-1">${wine.price}</div>}
    </button>
  );
}
