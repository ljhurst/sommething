import { WineType } from './types';
import type { Wine, WineFormData } from './types';

export function getWineColor(type: WineType): string {
  const colors: Record<WineType, string> = {
    [WineType.RED]: '#722F37',
    [WineType.WHITE]: '#F4E8C1',
    [WineType.ROSE]: '#FFB6C1',
    [WineType.DESSERT]: '#D4A574',
    [WineType.OTHER]: '#9CA3AF',
  };

  return colors[type] ?? colors[WineType.OTHER];
}

export function describeWineType(wine: Pick<Wine, 'type' | 'sparkling'>): string {
  return wine.sparkling ? `${wine.type} · sparkling` : wine.type;
}

export function emptyWineFormData(): WineFormData {
  return {
    winery: '',
    name: '',
    type: WineType.RED,
    sparkling: false,
    year: new Date().getFullYear(),
    price: '',
    score: '',
    notes: '',
  };
}

export function splitSearchTerms(query: string): string[] {
  return query
    .split(/\s+/)
    .map((term) => term.replace(/[,()"%*_\\]/g, ''))
    .filter(Boolean);
}
