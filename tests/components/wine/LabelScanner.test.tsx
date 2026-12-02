import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { LabelScanner } from '@/components/wine/LabelScanner';
import type { DioExtractResponse } from '@/lib/dio/types';

const mockResponse: DioExtractResponse = {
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
  enrichment: { matched: false, wine_searcher_url: null, price: null, critic_score: null },
  meta: { model: 'claude-haiku-4-5', extracted_at: '2026-07-30T05:41:10.081662Z', warnings: [] },
};

let nextBlobId = 0;

function makeFile(name = 'label.jpg'): File {
  return new File(['fake-image-bytes'], name, { type: 'image/jpeg' });
}

function selectFiles(input: HTMLElement, files: File[]) {
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  fireEvent.change(input);
}

describe('LabelScanner', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    vi.stubGlobal(
      'FileReader',
      class {
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        result: string | null = null;

        readAsDataURL() {
          this.result = 'data:image/jpeg;base64,ZmFrZS1pbWFnZS1ieXRlcw==';
          this.onload?.();
        }
      }
    );
    vi.stubGlobal(
      'URL',
      Object.assign(Object.create(URL), {
        createObjectURL: vi.fn(() => `blob:mock-${nextBlobId++}`),
        revokeObjectURL: vi.fn(),
      })
    );
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 2000, height: 1000 }));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => {
      callback(new Blob(['resized-bytes'], { type: 'image/jpeg' }));
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('offers to snap the label and hides the scan button until one exists', () => {
    render(<LabelScanner onExtracted={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Snap the label' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Scan label' })).not.toBeInTheDocument();
  });

  it('swaps to scan label with a snap another link once a photo is selected', () => {
    render(<LabelScanner onExtracted={vi.fn()} />);

    selectFiles(screen.getByLabelText('Label photo'), [makeFile()]);

    expect(screen.getByRole('button', { name: 'Scan label' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Snap another' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Snap the label' })).not.toBeInTheDocument();
  });

  it('hides snap another once the photo limit is reached', () => {
    render(<LabelScanner onExtracted={vi.fn()} />);

    selectFiles(screen.getByLabelText('Label photo'), [
      makeFile('1.jpg'),
      makeFile('2.jpg'),
      makeFile('3.jpg'),
      makeFile('4.jpg'),
    ]);

    expect(screen.getByRole('button', { name: 'Scan label' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Snap another' })).not.toBeInTheDocument();
  });

  it('scans selected photos and calls onExtracted on success', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockResponse),
    } as Response);

    const onExtracted = vi.fn();
    render(<LabelScanner onExtracted={onExtracted} />);

    selectFiles(screen.getByLabelText('Label photo'), [makeFile()]);
    fireEvent.click(screen.getByRole('button', { name: 'Scan label' }));

    await waitFor(() => expect(onExtracted).toHaveBeenCalledWith(mockResponse));

    expect(fetch).toHaveBeenCalledWith(
      '/api/extract-label',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('stays on scanning until onExtracted finishes, then clears the photos', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockResponse),
    } as Response);

    let finishExtracting: () => void = () => {};
    const onExtracted = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finishExtracting = resolve;
        })
    );
    render(<LabelScanner onExtracted={onExtracted} />);

    selectFiles(screen.getByLabelText('Label photo'), [makeFile()]);
    fireEvent.click(screen.getByRole('button', { name: 'Scan label' }));

    await waitFor(() => expect(onExtracted).toHaveBeenCalled());
    expect(screen.getByRole('button', { name: 'Scanning…' })).toBeDisabled();
    expect(screen.getByAltText('Label photo 1')).toBeInTheDocument();

    await act(async () => finishExtracting());

    await waitFor(() => expect(screen.queryByAltText('Label photo 1')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Snap the label' })).toBeInTheDocument();
  });

  it('shows an error and keeps photos selected when the scan fails', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: 'boom' }),
    } as Response);

    const onExtracted = vi.fn();
    render(<LabelScanner onExtracted={onExtracted} />);

    selectFiles(screen.getByLabelText('Label photo'), [makeFile()]);
    fireEvent.click(screen.getByRole('button', { name: 'Scan label' }));

    await waitFor(() => expect(screen.getByText('boom')).toBeInTheDocument());
    expect(onExtracted).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Scan label' })).toBeEnabled();
    expect(screen.getByAltText('Label photo 1')).toBeInTheDocument();
  });
});
