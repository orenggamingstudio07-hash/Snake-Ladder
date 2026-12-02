import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HistoryPage } from '../HistoryPage';
import { useAuthStore } from '../../store/useAuthStore';
import { useOperatorStore } from '../../store/useOperatorStore';
import * as api from '../../services/api';

vi.mock('../../services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api')>();
  return {
    ...actual,
    getMatchHistoryApi: vi.fn(),
  };
});

describe('HistoryPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.clearAllMocks();
    useAuthStore.setState({ user: null, isAuthenticated: false });
    useOperatorStore.setState({ session: null });
  });

  it('fetches separate history for authenticated player and renders their matches', async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: {
        id: 'player-a-uuid',
        username: 'playerA',
        email: 'a@example.com',
        displayName: 'Player A',
        avatarUrl: null,
        isGuest: false,
        availableBalance: 500,
        reservedBalance: 0,
        createdAt: '2026-12-01T00:00:00Z',
      },
    });

    vi.mocked(api.getMatchHistoryApi).mockResolvedValueOnce([
      {
        matchId: 'm-1',
        roundId: 'SL-A1B2C3',
        roomName: 'Classic',
        playersCount: 2,
        mode: 'Online',
        completedAt: '2026-12-02T10:00:00Z',
        result: 'won',
        bet: 50,
        win: 95,
        profitLoss: 45,
      },
    ]);

    render(
      <MemoryRouter>
        <HistoryPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('SL-A1B2C3')).toBeDefined();
    });
    expect(api.getMatchHistoryApi).toHaveBeenCalledWith({
      playerId: 'player-a-uuid',
      partnerCode: null,
      operatorUserId: null,
    });
    expect(screen.getByText('won')).toBeDefined();
  });

  it('shows empty state instead of shared mock history when a player has no matches', async () => {
    useOperatorStore.setState({
      session: {
        token: 'tok-b',
        partnerCode: 'GAMO',
        userId: 'user-b-99',
        username: 'PlayerB',
        currency: 'INR',
        lang: 'en',
        gid: '101',
        gameCode: 'snakeladder',
        extsess: 'ext-1',
        closeUrl: 'https://lobby.example.com',
      },
    });

    vi.mocked(api.getMatchHistoryApi).mockResolvedValueOnce([]);

    render(
      <MemoryRouter>
        <HistoryPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('No games played yet')).toBeDefined();
    });
    expect(api.getMatchHistoryApi).toHaveBeenCalledWith({
      playerId: null,
      partnerCode: 'GAMO',
      operatorUserId: 'user-b-99',
    });
    expect(screen.queryByText('RD-9142')).toBeNull();
  });
});
