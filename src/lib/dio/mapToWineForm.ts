import { WineType } from '@/lib/types';
import type { WineFormData } from '@/lib/types';
import type { DioLabel } from '@/lib/dio/types';

interface WineStyle {
  type: WineType;
  sparkling: boolean;
}

export function matchWineStyle(raw: string | null): WineStyle {
  if (!raw) {
    return { type: WineType.OTHER, sparkling: false };
  }

  const normalized = raw.trim().toLowerCase();
  if (normalized === 'sparkling') {
    return { type: WineType.WHITE, sparkling: true };
  }

  const match = Object.values(WineType).find((type) => type === normalized);
  return { type: match ?? WineType.OTHER, sparkling: false };
}

export function mapLabelToWineForm(label: DioLabel, currentYear: number): Partial<WineFormData> {
  return {
    winery: label.producer ?? '',
    name: label.wine_name ?? '',
    ...matchWineStyle(label.wine_type),
    year: label.vintage ?? currentYear,
  };
}

export function describeLabel(label: DioLabel): string {
  return [label.producer, label.wine_name, label.vintage].filter(Boolean).join(' ');
}

export function summarizeLabelDetails(label: DioLabel): string {
  const parts: string[] = [];

  if (label.region) {
    parts.push(label.region);
  }

  if (label.appellation && label.appellation !== label.region) {
    parts.push(label.appellation);
  }

  if (label.grape_varieties.length > 0) {
    parts.push(label.grape_varieties.join(', '));
  }

  if (label.abv_percent != null) {
    parts.push(`${label.abv_percent}% ABV`);
  }

  if (label.volume_ml != null) {
    parts.push(`${label.volume_ml}ml`);
  }

  if (label.classification) {
    parts.push(label.classification);
  }

  if (label.closure) {
    parts.push(label.closure);
  }

  if (label.certifications.length > 0) {
    parts.push(label.certifications.join(', '));
  }

  return parts.join(' · ');
}
