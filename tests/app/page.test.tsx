import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { User } from '@supabase/supabase-js';
import Home from '@/app/page';
import { useAuth } from '@/contexts/AuthContext';
import { useSpaces } from '@/hooks/useSpaces';
import { useCurrentSpace } from '@/hooks/useCurrentSpace';
import type { Space } from '@/lib/types';

vi.mock('@/contexts/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('@/hooks/useSpaces', () => ({ useSpaces: vi.fn() }));
vi.mock('@/hooks/useCurrentSpace', () => ({ useCurrentSpace: vi.fn() }));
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
vi.mock('@/components/grid/WineFridgeGrid', () => ({
  WineFridgeGrid: () => <div data-testid="fridge-grid" />,
}));

const signInLabel = 'Sign In or Create Account';
const loadingMessage = 'Loading your collection...';
const user = { id: 'user-123', email: 'test@example.com' } as User;
const space = { id: 'space-1', owner_user_id: 'user-123', rows: 4, columns: 6 } as Space;

function mockAuth(state: { user: User | null; loading: boolean }) {
  vi.mocked(useAuth).mockReturnValue({
    ...state,
    session: null,
    signUp: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(),
  });
}

function mockSpaces(loading: boolean, spaces: Space[] = []) {
  vi.mocked(useSpaces).mockReturnValue({
    spaces,
    loading,
    addSpace: vi.fn(),
    getSpaceMembers: vi.fn(),
  } as unknown as ReturnType<typeof useSpaces>);
}

function mockCurrentSpace(currentSpace: Space | null) {
  vi.mocked(useCurrentSpace).mockReturnValue({
    currentSpace,
    currentSpaceId: currentSpace?.id ?? null,
    selectSpace: vi.fn(),
  });
}

describe('Home', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSpaces(false);
    mockCurrentSpace(null);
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

  it('keeps the spinner while the current space is being picked', () => {
    mockAuth({ user, loading: false });
    mockSpaces(false, [space]);

    render(<Home />);

    expect(screen.getByText(loadingMessage)).toBeInTheDocument();
    expect(screen.queryByTestId('fridge-grid')).not.toBeInTheDocument();
  });

  it('shows the grid once the current space and its bottles are loaded', () => {
    mockAuth({ user, loading: false });
    mockSpaces(false, [space]);
    mockCurrentSpace(space);

    render(<Home />);

    expect(screen.getByTestId('fridge-grid')).toBeInTheDocument();
    expect(screen.queryByText(loadingMessage)).not.toBeInTheDocument();
  });
});
