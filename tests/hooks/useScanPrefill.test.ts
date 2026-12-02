import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useScanPrefill } from '@/hooks/useScanPrefill';
import { emptyWineFormData } from '@/lib/wineUtils';
import { WineType } from '@/lib/types';
import type { Wine, WineFormData } from '@/lib/types';
import type { DioExtractResponse } from '@/lib/dio/types';

const { mockSearchWines } = vi.hoisted(() => ({ mockSearchWines: vi.fn() }));

vi.mock('@/hooks/useWines', () => ({
  useWines: () => ({ searchWines: mockSearchWines }),
}));

function makeResponse(overrides: Partial<DioExtractResponse> = {}): DioExtractResponse {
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
    },
    enrichment: { matched: true, wine_searcher_url: null, price: 42, critic_score: null },
    meta: { model: 'claude-haiku-4-5', extracted_at: '2026-07-30T05:41:10Z', warnings: [] },
    ...overrides,
  };
}

const cloudline = { id: 'wine-1', winery: 'Cloudline Cellars', name: 'Cloudline' } as Wine;

function renderPrefill() {
  const setFormData = vi.fn();
  const view = renderHook(() => useScanPrefill(setFormData));
  return { ...view, setFormData };
}

function applyUpdater(setFormData: ReturnType<typeof vi.fn>, from: WineFormData): WineFormData {
  const updater = setFormData.mock.calls[0][0] as (prev: WineFormData) => WineFormData;
  return updater(from);
}

describe('useScanPrefill', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchWines.mockResolvedValue([]);
  });

  it('merges the scanned label into the form', async () => {
    const { result, setFormData } = renderPrefill();

    await act(async () => {
      await result.current.applyScan(makeResponse());
    });

    expect(applyUpdater(setFormData, emptyWineFormData())).toMatchObject({
      winery: 'Cloudline Cellars',
      name: 'Cloudline',
      type: WineType.RED,
      year: 2023,
      notes: expect.stringContaining('Willamette Valley'),
    });
  });

  it('returns cellar matches and a description of the scan', async () => {
    mockSearchWines.mockResolvedValue([cloudline]);
    const { result } = renderPrefill();

    let outcome;
    await act(async () => {
      outcome = await result.current.applyScan(makeResponse());
    });

    expect(mockSearchWines).toHaveBeenCalledWith('Cloudline Cellars Cloudline');
    expect(outcome).toEqual({ matches: [cloudline], scanned: 'Cloudline Cellars Cloudline 2023' });
  });

  it('skips the cellar search when the label has no producer or name', async () => {
    const response = makeResponse();
    response.label.producer = null;
    response.label.wine_name = null;
    const { result } = renderPrefill();

    let outcome;
    await act(async () => {
      outcome = await result.current.applyScan(response);
    });

    expect(mockSearchWines).not.toHaveBeenCalled();
    expect(outcome).toMatchObject({ matches: [] });
  });

  it('suggests a price only when the enrichment matched', async () => {
    const { result } = renderPrefill();

    await act(async () => {
      await result.current.applyScan(makeResponse());
    });
    expect(result.current.priceSuggestion).toBe(42);

    await act(async () => {
      await result.current.applyScan(
        makeResponse({
          enrichment: { matched: false, wine_searcher_url: null, price: 42, critic_score: null },
        })
      );
    });
    expect(result.current.priceSuggestion).toBeNull();
  });

  it('fills the price from the suggestion and clears it', async () => {
    const { result, setFormData } = renderPrefill();

    await act(async () => {
      await result.current.applyScan(makeResponse());
    });
    setFormData.mockClear();

    act(() => result.current.applySuggestedPrice());

    expect(applyUpdater(setFormData, emptyWineFormData()).price).toBe('42');
    expect(result.current.priceSuggestion).toBeNull();
  });
});
