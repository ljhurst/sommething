import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { User } from '@supabase/supabase-js';
import { Header } from '@/components/layout/Header';
import { useAuth } from '@/contexts/AuthContext';

vi.mock('@/contexts/AuthContext', () => ({ useAuth: vi.fn() }));

const tagline = 'Your wine fridge, visualized';
const user = { id: 'user-123', email: 'test@example.com' } as User;

function mockAuth(state: { user: User | null; loading: boolean }) {
  vi.mocked(useAuth).mockReturnValue({
    ...state,
    session: null,
    signUp: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(),
  });
}

describe('Header', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('holds the signed-in layout while the session is checked', () => {
    mockAuth({ user: null, loading: true });

    render(<Header onMenuClick={vi.fn()} />);

    expect(screen.getByLabelText('Open menu')).toBeInTheDocument();
    expect(screen.queryByText(tagline)).not.toBeInTheDocument();
    expect(screen.queryByText('Sign Out')).not.toBeInTheDocument();
  });

  it('shows the centred logged-out layout once no session is found', () => {
    mockAuth({ user: null, loading: false });

    render(<Header onMenuClick={vi.fn()} />);

    expect(screen.getByText(tagline)).toBeInTheDocument();
    expect(screen.queryByLabelText('Open menu')).not.toBeInTheDocument();
  });

  it('shows the signed-in user and sign-out', () => {
    mockAuth({ user, loading: false });

    render(<Header onMenuClick={vi.fn()} />);

    expect(screen.getByText('Welcome, test@example.com')).toBeInTheDocument();
    expect(screen.getByText('Sign Out')).toBeInTheDocument();
  });
});
