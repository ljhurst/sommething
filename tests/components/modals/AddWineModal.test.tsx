import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddWineModal } from '@/components/modals/AddWineModal';
import { WineType } from '@/lib/types';
import type { Wine } from '@/lib/types';
import type { DioExtractResponse } from '@/lib/dio/types';
import { makeExtractResponse } from '../../fixtures/dio';

const { mockSearchWines, scan } = vi.hoisted(() => ({
  mockSearchWines: vi.fn(),
  scan: { response: undefined as DioExtractResponse | undefined },
}));

vi.mock('@/hooks/useWines', () => ({
  useWines: () => ({ searchWines: mockSearchWines }),
}));

vi.mock('@/components/wine/LabelScanner', () => ({
  LabelScanner: ({ onExtracted }: { onExtracted: (r: DioExtractResponse) => Promise<void> }) => (
    <button type="button" onClick={() => onExtracted(scan.response as DioExtractResponse)}>
      Mock scan
    </button>
  ),
}));

const cloudline: Wine = {
  id: 'wine-1',
  created_by_user_id: 'user-1',
  winery: 'Cloudline Cellars',
  name: 'Cloudline',
  type: WineType.RED,
  sparkling: false,
  year: 2021,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

describe('AddWineModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    scan.response = makeExtractResponse();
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

  it('prefills sparkling from a scan and submits it', async () => {
    scan.response = makeExtractResponse({ wine_type: 'sparkling' });
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<AddWineModal isOpen onClose={vi.fn()} onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: 'Mock scan' }));
    expect(await screen.findByRole('switch', { name: 'Sparkling' })).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Add Wine' }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ type: WineType.WHITE, sparkling: true })
      )
    );
  });
});
