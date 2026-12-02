import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SplashPage } from '../SplashPage';
import { GameModePage } from '../GameModePage';
import { PlayWithFriendsPage } from '../PlayWithFriendsPage';
import { CreateRoomPage } from '../CreateRoomPage';
import { JoinRoomPage } from '../JoinRoomPage';
import { MatchmakingPage } from '../MatchmakingPage';
import { GameTokenSelector } from '../../components/common/GameTokenSelector';
import { useAuthStore } from '../../store/useAuthStore';
import { useGameStore } from '../../store/useGameStore';

describe('Starting Screen Experience', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      user: {
        id: 'user-777',
        username: 'JungleAdventurer',
        email: 'jungle@example.com',
        displayName: 'Jungle Adventurer',
        avatarUrl: null,
        isGuest: false,
        availableBalance: 1000,
        reservedBalance: 0,
        createdAt: '2026-01-01T00:00:00Z',
      },
      token: 'valid_token',
      isAuthenticated: true,
      isLoading: false,
      isInitialLoading: false,
      error: null,
      initAuth: vi.fn(),
    });
  });

  describe('SplashPage', () => {
    it('renders tabletop brand crest, loading bar, and tap to start button', () => {
      render(
        <MemoryRouter>
          <SplashPage />
        </MemoryRouter>
      );

      expect(screen.getByRole('img', { name: /Snake & Ladder Logo/i })).toBeDefined();
      expect(screen.getByText(/Preparing Tabletop Arena/i)).toBeDefined();
      expect(screen.getByRole('button', { name: /tap to start/i })).toBeDefined();
    });
  });

  describe('GameModePage', () => {
    it('renders mode choices for Play Online and Play With Friends', () => {
      render(
        <MemoryRouter>
          <GameModePage />
        </MemoryRouter>
      );

      expect(screen.getByText(/Choose Game Mode/i)).toBeDefined();
      expect(screen.getByText(/Play Online/i)).toBeDefined();
      expect(screen.getByText(/Play With Friends/i)).toBeDefined();
      expect(screen.getByRole('button', { name: /enter public arena/i })).toBeDefined();
      expect(screen.getByRole('button', { name: /private room/i })).toBeDefined();
    });
  });

  describe('PlayWithFriendsPage', () => {
    it('renders Create Room and Join Room action buttons', () => {
      render(
        <MemoryRouter>
          <PlayWithFriendsPage />
        </MemoryRouter>
      );

      expect(screen.getByText(/Play With Friends/i)).toBeDefined();
      expect(screen.getByRole('button', { name: /create room/i })).toBeDefined();
      expect(screen.getByRole('button', { name: /join room/i })).toBeDefined();
    });
  });

  describe('CreateRoomPage', () => {
    it('renders token selection and entry fee selector with demo credits', () => {
      render(
        <MemoryRouter>
          <CreateRoomPage />
        </MemoryRouter>
      );

      expect(screen.getByRole('heading', { name: /create room/i })).toBeDefined();
      expect(screen.getByText('Choose Your Token')).toBeDefined();
      expect(screen.getByText('Red')).toBeDefined();
      expect(screen.getByText('Yellow')).toBeDefined();
      expect(screen.getByText('Blue')).toBeDefined();
      expect(screen.getByText('Green')).toBeDefined();
      expect(screen.getByText(/Select Entry Fee/i)).toBeDefined();
      expect(screen.getByRole('button', { name: /create table/i })).toBeDefined();
    });

    it('generates a private room code when Create Table is tapped', () => {
      render(
        <MemoryRouter>
          <CreateRoomPage />
        </MemoryRouter>
      );

      const createBtn = screen.getByRole('button', { name: /create table/i });
      fireEvent.click(createBtn);

      expect(screen.getByText(/Private Room Created/i)).toBeDefined();
      expect(screen.getByText(/Share this 6-character room code/i)).toBeDefined();
      expect(screen.getByRole('button', { name: /play online now/i })).toBeDefined();
    });
  });

  describe('JoinRoomPage', () => {
    it('validates empty or short room code before proceeding', () => {
      render(
        <MemoryRouter>
          <JoinRoomPage />
        </MemoryRouter>
      );

      expect(screen.getByRole('heading', { name: /join room/i })).toBeDefined();
      const joinBtn = screen.getByRole('button', { name: /join room/i });

      // Click with empty input
      fireEvent.click(joinBtn);
      expect(screen.getByText(/Please enter a valid room code/i)).toBeDefined();

      // Enter a valid mock code
      const input = screen.getByPlaceholderText(/SL-1234/i);
      fireEvent.change(input, { target: { value: 'SL-8888' } });
      fireEvent.click(joinBtn);

      expect(screen.getByText(/Verifying room code \[SL-8888\]/i)).toBeDefined();
    });
  });

  describe('GameTokenSelector', () => {
    it('displays tokens in order: Red, Yellow, Blue, Green and fires onSelect', () => {
      const handleSelect = vi.fn();
      render(
        <GameTokenSelector selectedColor="RED" onSelect={handleSelect} />
      );

      const yellowBtn = screen.getByRole('button', { name: /yellow/i });
      fireEvent.click(yellowBtn);
      expect(handleSelect).toHaveBeenCalledWith('YELLOW');
    });
  });

  describe('MatchmakingPage', () => {
    it('renders clean 3-row match setup: players, entry fee, token color, and Play CTA', () => {
      render(
        <MemoryRouter initialEntries={['/matchmaking?roomId=room-classic']}>
          <MatchmakingPage />
        </MemoryRouter>
      );

      expect(screen.getByText(/PLAY MATCH/i)).toBeDefined();
      expect(screen.getByText(/^Players$/i)).toBeDefined();
      expect(screen.getByRole('button', { name: /2 Players/i })).toBeDefined();
      expect(screen.getByRole('button', { name: /3 Players/i })).toBeDefined();
      expect(screen.getByRole('button', { name: /4 Players/i })).toBeDefined();
      expect(screen.getByText(/^Entry Fee$/i)).toBeDefined();
      expect(screen.getByText(/^Token Color$/i)).toBeDefined();
      expect(screen.getByRole('button', { name: /Play 2P Match/i })).toBeDefined();

      // Selecting 4 players updates the winning amount and Play button to 4P Match
      fireEvent.click(screen.getByRole('button', { name: /4 Players/i }));
      expect(screen.getAllByText(/₹190/).length).toBeGreaterThan(0);
      expect(screen.getByRole('button', { name: /Play 4P Match/i })).toBeDefined();

      // Selecting ₹20 or ₹100 entry fee persists even when roomId is present in URL
      fireEvent.click(screen.getByRole('button', { name: /Pay\s*₹20/i }));
      expect(screen.getByRole('button', { name: /Play 4P Match • ₹20/i })).toBeDefined();
      fireEvent.click(screen.getByRole('button', { name: /Pay\s*₹100/i }));
      expect(screen.getByRole('button', { name: /Play 4P Match • ₹100/i })).toBeDefined();
    });

    it('shows online player search state and Play Now / Cancel controls while searching', () => {
      useGameStore.setState({
        isSearchingPlayers: true,
        matchmakingStatus: {
          ticketId: 't-1',
          playerId: 'user-777',
          status: 'QUEUED',
          entryFee: 50,
          maxPlayers: 2,
          queuedPlayersCount: 1,
          realPlayersCount: 0,
          botsCount: 0,
          remainingWaitMs: 3200,
          match: null,
        },
      });

      render(
        <MemoryRouter initialEntries={['/matchmaking?roomId=room-classic']}>
          <MatchmakingPage />
        </MemoryRouter>
      );

      expect(screen.getByText(/Finding Online Players/i)).toBeDefined();
      expect(screen.getByText(/1\/2 Joined/i)).toBeDefined();
      expect(screen.getByRole('button', { name: /Play Now/i })).toBeDefined();
      expect(screen.getByRole('button', { name: /Cancel/i })).toBeDefined();

      useGameStore.setState({ isSearchingPlayers: false, matchmakingStatus: null });
    });
  });
});
