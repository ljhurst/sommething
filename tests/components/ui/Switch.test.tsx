import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Switch } from '@/components/ui/Switch';

describe('Switch', () => {
  it('renders a switch named by its label', () => {
    render(<Switch label="Sparkling" checked={false} onChange={vi.fn()} />);

    expect(screen.getByRole('switch', { name: 'Sparkling' })).toBeInTheDocument();
  });

  it('reflects the checked state', () => {
    const { rerender } = render(<Switch label="Sparkling" checked={false} onChange={vi.fn()} />);
    expect(screen.getByRole('switch')).not.toBeChecked();

    rerender(<Switch label="Sparkling" checked onChange={vi.fn()} />);
    expect(screen.getByRole('switch')).toBeChecked();
  });

  it('reports the new value when toggled', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<Switch label="Sparkling" checked={false} onChange={onChange} />);

    await user.click(screen.getByRole('switch'));
    expect(onChange).toHaveBeenLastCalledWith(true);

    rerender(<Switch label="Sparkling" checked onChange={onChange} />);
    await user.click(screen.getByRole('switch'));
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it('toggles when the label text is clicked', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Switch label="Sparkling" checked={false} onChange={onChange} />);

    await user.click(screen.getByText('Sparkling'));

    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('cannot be toggled when disabled', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Switch label="Sparkling" checked={false} onChange={onChange} disabled />);

    await user.click(screen.getByText('Sparkling'));

    expect(screen.getByRole('switch')).toBeDisabled();
    expect(onChange).not.toHaveBeenCalled();
  });
});
