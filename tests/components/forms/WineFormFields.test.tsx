import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WineFormFields } from '@/components/forms/WineFormFields';
import { WineType, type WineFormData } from '@/lib/types';
import { getWineColor } from '@/lib/wineUtils';

describe('WineFormFields', () => {
  const defaultFormData: WineFormData = {
    winery: '',
    name: '',
    type: WineType.RED,
    sparkling: false,
    year: 2024,
    price: '',
    score: '',
    notes: '',
  };

  it('renders all wine form fields', () => {
    const handleChange = vi.fn();
    render(<WineFormFields value={defaultFormData} onChange={handleChange} />);

    expect(screen.getByLabelText(/winery/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/wine name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/year/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/price/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/score/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/tasting notes/i)).toBeInTheDocument();
  });

  it('displays current values', () => {
    const formData: WineFormData = {
      winery: 'Test Winery',
      name: 'Test Wine',
      type: WineType.RED,
      sparkling: false,
      year: 2020,
      price: '50',
      score: '95',
      notes: 'Great wine',
    };
    const handleChange = vi.fn();

    render(<WineFormFields value={formData} onChange={handleChange} />);

    expect(screen.getByDisplayValue('Test Winery')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Test Wine')).toBeInTheDocument();
    expect(screen.getByDisplayValue('2020')).toBeInTheDocument();
    expect(screen.getByDisplayValue('50')).toBeInTheDocument();
    expect(screen.getByDisplayValue('95')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Great wine')).toBeInTheDocument();
  });

  it('calls onChange when winery changes', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    render(<WineFormFields value={defaultFormData} onChange={handleChange} />);

    const wineryInput = screen.getByLabelText(/winery/i);
    await user.type(wineryInput, 'New Winery');

    expect(handleChange).toHaveBeenCalled();
    expect(handleChange.mock.calls[0][0].winery).toContain('N');
  });

  it('calls onChange when wine type button clicked', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();

    render(<WineFormFields value={defaultFormData} onChange={handleChange} />);

    const whiteButton = screen.getByRole('button', { name: /white/i });
    await user.click(whiteButton);

    expect(handleChange).toHaveBeenCalledWith(expect.objectContaining({ type: WineType.WHITE }));
  });

  it('highlights selected wine type', () => {
    const handleChange = vi.fn();
    const formData = { ...defaultFormData, type: WineType.ROSE };

    render(<WineFormFields value={formData} onChange={handleChange} />);

    const roseButton = screen.getByRole('button', { name: /^rose$/i });
    expect(roseButton.className).toContain('bg-wine-red');
  });

  it('toggles sparkling independently of the colour', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();
    const formData = { ...defaultFormData, type: WineType.ROSE };

    render(<WineFormFields value={formData} onChange={handleChange} />);

    const toggle = screen.getByRole('switch', { name: 'Sparkling' });
    expect(toggle).not.toBeChecked();

    await user.click(toggle);

    expect(handleChange).toHaveBeenCalledWith(
      expect.objectContaining({ type: WineType.ROSE, sparkling: true })
    );
  });

  it('shows the sparkling switch as on', () => {
    render(<WineFormFields value={{ ...defaultFormData, sparkling: true }} onChange={vi.fn()} />);

    expect(screen.getByRole('switch', { name: 'Sparkling' })).toBeChecked();
  });

  it('previews the selected colour in the sparkling row', () => {
    render(
      <WineFormFields value={{ ...defaultFormData, type: WineType.ROSE }} onChange={vi.fn()} />
    );

    expect(screen.getByTestId('wine-swatch')).toHaveStyle({
      backgroundColor: getWineColor(WineType.ROSE),
    });
  });

  it('draws bubbles on the preview only when sparkling is on', () => {
    const { rerender } = render(<WineFormFields value={defaultFormData} onChange={vi.fn()} />);
    expect(screen.queryByTestId('bubble-pattern')).not.toBeInTheDocument();

    rerender(<WineFormFields value={{ ...defaultFormData, sparkling: true }} onChange={vi.fn()} />);
    expect(screen.getByTestId('bubble-pattern')).toBeInTheDocument();
  });

  it('disables the sparkling switch with the form', () => {
    render(<WineFormFields value={defaultFormData} onChange={vi.fn()} disabled />);

    expect(screen.getByRole('switch', { name: 'Sparkling' })).toBeDisabled();
  });

  it('hides notes when showNotes is false', () => {
    const handleChange = vi.fn();

    render(<WineFormFields value={defaultFormData} onChange={handleChange} showNotes={false} />);

    expect(screen.queryByLabelText(/tasting notes/i)).not.toBeInTheDocument();
  });

  it('disables all fields when disabled prop is true', () => {
    const handleChange = vi.fn();

    render(<WineFormFields value={defaultFormData} onChange={handleChange} disabled />);

    expect(screen.getByLabelText(/winery/i)).toBeDisabled();
    expect(screen.getByLabelText(/wine name/i)).toBeDisabled();
    expect(screen.getByLabelText(/year/i)).toBeDisabled();
  });

  it('displays error messages', () => {
    const handleChange = vi.fn();
    const errors = {
      winery: 'Winery is required',
      name: 'Name is required',
    };

    render(<WineFormFields value={defaultFormData} onChange={handleChange} errors={errors} />);

    expect(screen.getByText('Winery is required')).toBeInTheDocument();
    expect(screen.getByText('Name is required')).toBeInTheDocument();
  });

  it('renders all wine type buttons', () => {
    const handleChange = vi.fn();

    render(<WineFormFields value={defaultFormData} onChange={handleChange} />);

    expect(screen.getByRole('button', { name: /^red$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^white$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^rose$/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^sparkling$/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^dessert$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^other$/i })).toBeInTheDocument();
  });
});
