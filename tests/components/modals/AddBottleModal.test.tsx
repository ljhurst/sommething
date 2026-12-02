import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddBottleModal } from '@/components/modals/AddBottleModal';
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
  price: 30,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

function renderModal(overrides: { isOpen?: boolean } = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  const props = {
    isOpen: overrides.isOpen ?? true,
    slotNumber: 9,
    spaceId: 'space-1',
    onClose,
    onSubmit,
  };
  const view = render(<AddBottleModal {...props} />);
  return { ...view, props, onSubmit, onClose };
}

describe('AddBottleModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchWines.mockResolvedValue([]);
  });

  it('opens on the find step with scan and search, and no tabs', () => {
    renderModal();

    expect(screen.getByRole('button', { name: 'Mock scan' })).toBeInTheDocument();
    expect(screen.getByLabelText('Search your wines')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enter manually' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Select Existing' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Create New' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add Bottle' })).toBeDisabled();
  });

  it('shows cellar matches after a scan and adds the chosen wine', async () => {
    mockSearchWines.mockResolvedValue([cloudline]);
    const user = userEvent.setup();
    const { onSubmit, onClose } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Mock scan' }));

    expect(await screen.findByText('In your cellar')).toBeInTheDocument();
    expect(screen.getByText('Scanned: Cloudline Cellars Cloudline 2023')).toBeInTheDocument();
    expect(mockSearchWines).toHaveBeenCalledWith('Cloudline Cellars Cloudline');
    expect(screen.getByRole('button', { name: 'Add Bottle' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /Cloudline Cellars/ }));
    await user.click(screen.getByRole('button', { name: 'Add Bottle' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith('wine-1', 9));
    expect(onClose).toHaveBeenCalled();
  });

  it('goes straight to a prefilled form when a scan has no matches', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Mock scan' }));

    expect(await screen.findByDisplayValue('Cloudline Cellars')).toBeInTheDocument();
    expect(screen.queryByText('In your cellar')).not.toBeInTheDocument();
    expect(screen.getByText(/Listed price \$42\.00/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add Bottle' }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ winery: 'Cloudline Cellars', name: 'Cloudline', year: 2023 }),
        9
      )
    );
  });

  it('creates a new wine from the label when matches are not the right one', async () => {
    mockSearchWines.mockResolvedValue([cloudline]);
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Mock scan' }));
    await user.click(await screen.findByRole('button', { name: /Cloudline Cellars/ }));
    await user.click(screen.getByRole('button', { name: 'Create new instead' }));

    expect(await screen.findByDisplayValue('Cloudline Cellars')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add Bottle' }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: 'Cloudline' }), 9)
    );
  });

  it('adds a wine picked from search results', async () => {
    mockSearchWines.mockResolvedValue([cloudline]);
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.type(screen.getByLabelText('Search your wines'), 'cloud');
    await user.click(await screen.findByRole('button', { name: /Cloudline Cellars/ }));
    await user.click(screen.getByRole('button', { name: 'Add Bottle' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith('wine-1', 9));
  });

  it('shows searching right away and only reports no wines after the search returns', async () => {
    let finishSearch: (wines: Wine[]) => void = () => {};
    mockSearchWines.mockReturnValue(
      new Promise<Wine[]>((resolve) => {
        finishSearch = resolve;
      })
    );
    const user = userEvent.setup();
    renderModal();

    await user.type(screen.getByLabelText('Search your wines'), 'zz');

    expect(screen.getByText('Searching...')).toBeInTheDocument();
    expect(screen.queryByText('No wines found')).not.toBeInTheDocument();

    await waitFor(() => expect(mockSearchWines).toHaveBeenCalledWith('zz'));
    expect(screen.queryByText('No wines found')).not.toBeInTheDocument();

    await act(async () => finishSearch([]));

    expect(await screen.findByText('No wines found')).toBeInTheDocument();
    expect(screen.queryByText('Searching...')).not.toBeInTheDocument();
  });

  it('ignores an older slow search that resolves after a newer one', async () => {
    let finishOlder: (wines: Wine[]) => void = () => {};
    const older = new Promise<Wine[]>((resolve) => {
      finishOlder = resolve;
    });
    const newer = { ...cloudline, id: 'wine-2', winery: 'Newer Winery' };
    mockSearchWines.mockReturnValueOnce(older).mockResolvedValueOnce([newer]);
    const user = userEvent.setup();
    renderModal();

    const input = screen.getByLabelText('Search your wines');
    await user.type(input, 'cl');
    await waitFor(() => expect(mockSearchWines).toHaveBeenCalledTimes(1));
    await user.type(input, 'o');

    expect(await screen.findByText('Newer Winery')).toBeInTheDocument();

    await act(async () => finishOlder([cloudline]));

    expect(screen.getByText('Newer Winery')).toBeInTheDocument();
    expect(screen.queryByText('Cloudline Cellars')).not.toBeInTheDocument();
  });

  it('clears a selected search result when the query changes', async () => {
    mockSearchWines.mockResolvedValue([cloudline]);
    const user = userEvent.setup();
    renderModal();

    const input = screen.getByLabelText('Search your wines');
    await user.type(input, 'cloud');
    await user.click(await screen.findByRole('button', { name: /Cloudline Cellars/ }));
    expect(screen.getByRole('button', { name: 'Add Bottle' })).toBeEnabled();

    await user.type(input, 'x');

    expect(screen.getByRole('button', { name: 'Add Bottle' })).toBeDisabled();
  });

  it('opens an empty form for manual entry and goes back to the find step', async () => {
    const user = userEvent.setup();
    renderModal();

    await user.click(screen.getByRole('button', { name: 'Enter manually' }));

    expect(screen.getByLabelText('Winery *')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Add Bottle' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Back' }));

    expect(screen.getByLabelText('Search your wines')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add Bottle' })).toBeDisabled();
  });

  it('starts manual entry empty after a scan and back', async () => {
    const user = userEvent.setup();
    renderModal();

    await user.click(screen.getByRole('button', { name: 'Mock scan' }));
    await screen.findByDisplayValue('Cloudline Cellars');
    await user.click(screen.getByRole('button', { name: 'Back' }));
    await user.click(screen.getByRole('button', { name: 'Enter manually' }));

    expect(screen.getByLabelText('Winery *')).toHaveValue('');
  });

  it('returns to the find step when closed and reopened', async () => {
    const user = userEvent.setup();
    const { rerender, props } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Enter manually' }));
    rerender(<AddBottleModal {...props} isOpen={false} />);
    rerender(<AddBottleModal {...props} isOpen />);

    expect(screen.getByLabelText('Search your wines')).toBeInTheDocument();
  });
});
