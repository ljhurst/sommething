import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddBottleModal } from '@/components/modals/AddBottleModal';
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
    scan.response = makeExtractResponse();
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

  it('prefills sparkling from a scan and submits it with the new wine', async () => {
    scan.response = makeExtractResponse({ wine_type: 'sparkling' });
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Mock scan' }));
    expect(await screen.findByRole('switch', { name: 'Sparkling' })).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Add Bottle' }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ type: WineType.WHITE, sparkling: true }),
        9
      )
    );
  });

  it('submits sparkling ticked on a manually entered wine', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Enter manually' }));
    await user.type(screen.getByLabelText('Winery *'), 'Roederer');
    await user.type(screen.getByLabelText('Wine Name *'), 'Brut Rosé');
    await user.click(screen.getByRole('button', { name: 'rose' }));
    await user.click(screen.getByRole('switch', { name: 'Sparkling' }));
    await user.click(screen.getByRole('button', { name: 'Add Bottle' }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ type: WineType.ROSE, sparkling: true }),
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
