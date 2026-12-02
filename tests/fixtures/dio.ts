import type { DioExtractResponse, DioLabel } from '@/lib/dio/types';

export function makeExtractResponse(label: Partial<DioLabel> = {}): DioExtractResponse {
  return {
    schema_version: 1,
    label: {
      producer: 'Cloudline Cellars',
      wine_name: 'Cloudline',
      vintage: 2023,
      country_iso_alpha_3: 'USA',
      region: 'Willamette Valley',
      appellation: 'Willamette Valley',
      grape_varieties: ['Pinot Noir'],
      abv_percent: 13.5,
      volume_ml: 750,
      wine_type: 'red',
      classification: null,
      closure: null,
      certifications: [],
      barcode: null,
      ...label,
    },
    enrichment: { matched: true, wine_searcher_url: null, price: 42, critic_score: null },
    meta: { model: 'claude-haiku-4-5', extracted_at: '2026-07-30T05:41:10Z', warnings: [] },
  };
}
