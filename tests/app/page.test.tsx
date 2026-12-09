import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { User } from '@supabase/supabase-js';
import Home from '@/app/page';
import { useAuth } from '@/contexts/AuthContext';
import { useSpaces } from '@/hooks/useSpaces';

vi.mock('@/contexts/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('@/hooks/useSpaces', () => ({ useSpaces: vi.fn() }));
vi.mock('@/hooks/useCurrentSpace', () => ({
  useCurrentSpace: () => ({ currentSpace: null, selectSpace: vi.fn() }),
}));
vi.mock('@/hooks/useBottleOperations', () => ({
  useBottleOperations: () => ({
    bottles: [],
    loading: false,
    error: null,
    addBottleWithWine: vi.fn(),
    updateBottle: vi.fn(),
    refetch: vi.fn(),
  }),
}));
vi.mock('@/hooks/useSpaceBottleCounts', () => ({ useSpaceBottleCounts: () => ({}) }));
vi.mock('@/hooks/useWines', () => ({
  useWines: () => ({ updateWine: vi.fn(), getWine: vi.fn() }),
}));
vi.mock('@/hooks/useConsumption', () => ({ useConsumption: () => ({ consumeBottle: vi.fn() }) }));
vi.mock('@/hooks/useDragAndDrop', () => ({
  useDragAndDrop: () => ({
    isDragging: false,
    handleDragStart: vi.fn(),
    handleDragEnd: vi.fn(),
    handleDragCancel: vi.fn(),
  }),
}));
vi.mock('@/components/layout/PageLayout', () => ({
  PageLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/components/modals/AuthModal', () => ({ AuthModal: () => null }));
vi.mock('@/components/modals/BottleDetailModal', () => ({ BottleDetailModal: () => null }));
vi.mock('@/components/modals/EditWineModal', () => ({ EditWineModal: () => null }));
vi.mock('@/components/modals/CreateSpaceModal', () => ({ CreateSpaceModal: () => null }));

const signInLabel = 'Sign In or Create Account';
const loadingMessage = 'Loading your collection...';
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

function mockSpaces(loading: boolean) {
  vi.mocked(useSpaces).mockReturnValue({
    spaces: [],
    loading,
    addSpace: vi.fn(),
    getSpaceMembers: vi.fn(),
  } as unknown as ReturnType<typeof useSpaces>);
}

describe('Home', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSpaces(false);
  });

  it('shows the spinner, not the sign-in prompt, while the session is checked', () => {
    mockAuth({ user: null, loading: true });

    render(<Home />);

    expect(screen.getByText(loadingMessage)).toBeInTheDocument();
    expect(screen.queryByText(signInLabel)).not.toBeInTheDocument();
  });

  it('shows the sign-in prompt once the check finds no session', () => {
    mockAuth({ user: null, loading: false });

    render(<Home />);

    expect(screen.getByText(signInLabel)).toBeInTheDocument();
    expect(screen.queryByText(loadingMessage)).not.toBeInTheDocument();
  });

  it('shows the spinner while a signed-in user’s spaces load', () => {
    mockAuth({ user, loading: false });
    mockSpaces(true);

    render(<Home />);

    expect(screen.getByText(loadingMessage)).toBeInTheDocument();
    expect(screen.queryByText(signInLabel)).not.toBeInTheDocument();
  });
});
