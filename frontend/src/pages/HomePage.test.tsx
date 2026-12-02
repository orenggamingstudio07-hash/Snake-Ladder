import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HomePage } from './HomePage';
import { useRoomStore } from '../store/useRoomStore';
import { useAuthStore } from '../store/useAuthStore';
import type { GameRoom } from '../types';

const mockRooms: GameRoom[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    name: 'Beginner',
    roomCode: 'BEGINNER',
    entryFee: 20,
    maxPlayers: 2,
    totalPool: 40,
    commissionRate: 0.05,
    commissionAmount: 2,
    winUpTo: 38,
    enabled: true,
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    name: 'Classic',
    roomCode: 'CLASSIC',
    entryFee: 50,
    maxPlayers: 3,
    totalPool: 150,
    commissionRate: 0.05,
    commissionAmount: 7.5,
    winUpTo: 142.5,
    enabled: true,
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    name: 'Pro',
    roomCode: 'PRO',
    entryFee: 100,
    maxPlayers: 4,
    totalPool: 400,
    commissionRate: 0.05,
    commissionAmount: 20,
    winUpTo: 380,
    enabled: true,
  },
];

describe('HomePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useRoomStore.setState({
      rooms: mockRooms,
      selectedRoom: null,
      isLoading: false,
      error: null,
      fetchRooms: vi.fn(),
    });

    useAuthStore.setState({
      user: {
        id: 'user-1234-5678',
        username: 'Roshan',
        email: 'roshan@example.com',
        displayName: 'Roshan Chaudhari',
        avatarUrl: null,
        isGuest: false,
        availableBalance: 500,
        reservedBalance: 0,
        createdAt: '2026-01-01T00:00:00Z',
      },
      token: 'mock_token',
      isAuthenticated: true,
      isLoading: false,
      isInitialLoading: false,
      error: null,
      initAuth: vi.fn(),
    });
  });

  it('renders the game header, player info, and quick actions', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getByText('Roshan Chaudhari')).toBeDefined();
    expect(screen.getAllByRole('button', { name: /^play$/i }).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByRole('button', { name: /play classic/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /play advanced/i })).toBeNull();
    expect(screen.queryByText('Wallet')).toBeNull();
    expect(screen.getByText('History')).toBeDefined();
    expect(screen.getByText('Rules')).toBeDefined();
  });

  it('renders only a single primary Play button without Classic or Advanced modes', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getAllByRole('button', { name: /^play$/i }).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByRole('button', { name: /play classic/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /play advanced/i })).toBeNull();
    expect(screen.getByText(/1-100 Standard Board • 2-4 Players/i)).toBeDefined();
    expect(screen.queryByText(/Higher Stakes • Extra Hazards • Fast Paced/i)).toBeNull();
  });

  it('opens game rules modal when Rules button is clicked', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    const rulesBtn = screen.getByRole('button', { name: /rules/i });
    fireEvent.click(rulesBtn);

    expect(screen.getByText('Game Rules')).toBeDefined();
    expect(screen.getByText(/Entry Fee & Winning Prize/i)).toBeDefined();
  });

  it('starts matchmaking even when player balance is below the room fee', () => {
    useAuthStore.setState({
      user: {
        id: 'user-low-balance',
        username: 'BrokePlayer',
        email: 'broke@example.com',
        displayName: 'Broke Player',
        avatarUrl: null,
        isGuest: false,
        availableBalance: 10,
        reservedBalance: 0,
        createdAt: '2026-01-01T00:00:00Z',
      },
    });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    // Free-play mode must not block entry when balance is 10 and room fee is 50.
    const [playBtn] = screen.getAllByRole('button', { name: /^play$/i });
    fireEvent.click(playBtn);

    expect(screen.queryByText('Low Balance')).toBeNull();
    expect(screen.queryByText(/Claim \+500 Demo Credits/i)).toBeNull();
  });
});

