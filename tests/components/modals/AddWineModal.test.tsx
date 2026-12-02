import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddWineModal } from '@/components/modals/AddWineModal';
import { WineType } from '@/lib/types';
import type { Wine } from '@/lib/types';
import type { DioExtractResponse } from '@/lib/dio/types';

const { mockSearchWines } = vi.hoisted(() => ({ mockSearchWines: vi.fn() }));

vi.mock('@/hooks/useWines', () => ({
  useWines: () => ({ searchWines: mockSearchWines }),
}));

vi.mock('@/components/wine/LabelScanner', () => ({
  LabelScanner: ({ onExtracted }: { onExtracted: (r: DioExtractResponse) => Promise<void> }) => (
    <button type="button" onClick={() => onExtracted(scanResponse)}>
      Mock scan
    </button>
  ),
}));

const scanResponse: DioExtractResponse = {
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
};

const cloudline: Wine = {
  id: 'wine-1',
  created_by_user_id: 'user-1',
  winery: 'Cloudline Cellars',
  name: 'Cloudline',
  type: WineType.RED,
  year: 2021,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

describe('AddWineModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchWines.mockResolvedValue([cloudline]);
  });

  it('prefills the form and warns about similar wines after a scan', async () => {
    const user = userEvent.setup();
    render(<AddWineModal isOpen onClose={vi.fn()} onSubmit={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Mock scan' }));

    expect(await screen.findByDisplayValue('Cloudline Cellars')).toBeInTheDocument();
    expect(screen.getByText(/Found 1 similar wine already in your cellar/)).toHaveTextContent(
      'Cloudline Cellars — Cloudline (2021)'
    );
  });

  it('fills the price from the listed price', async () => {
    const user = userEvent.setup();
    render(<AddWineModal isOpen onClose={vi.fn()} onSubmit={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Mock scan' }));
    await user.click(await screen.findByRole('button', { name: 'Use it' }));

    expect(screen.getByLabelText('Price (USD)')).toHaveValue(42);
    expect(screen.queryByText(/Listed price/)).not.toBeInTheDocument();
  });
});
