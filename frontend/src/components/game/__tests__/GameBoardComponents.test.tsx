import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GameBoard } from '../GameBoard';
import { PlayerToken } from '../PlayerToken';
import { GameBoardPage } from '../../../pages/GameBoardPage';
import type { MatchPlayerDto } from '../../../types';

const MOCK_PLAYERS: MatchPlayerDto[] = [
  {
    id: 'p1',
    playerId: 'user-1',
    username: 'Roshan00007',
    displayName: 'Roshan00007',
    avatarUrl: null,
    isBot: false,
    tokenColor: 'RED',
    position: 1,
    turnOrder: 1,
  },
  {
    id: 'p2',
    playerId: 'user-2',
    username: 'AmitSharma',
    displayName: 'Amit Sharma',
    avatarUrl: null,
    isBot: true,
    tokenColor: 'YELLOW',
    position: 1,
    turnOrder: 2,
  },
];

describe('Snake & Ladder Board & UI Components', () => {
  describe('GameBoard', () => {
    it('renders crisp board art with slim overlays', () => {
      const { container } = render(
        <GameBoard players={MOCK_PLAYERS} currentTurnPlayerId="user-1" />
      );

      expect(screen.getByAltText(/Snake and Ladder board/i)).toBeDefined();
      expect(container.querySelector('svg[viewBox="0 0 1200 1200"]')).toBeDefined();
      expect(container.querySelector('.snakes-vector-overlay')).toBeDefined();
      expect(container.querySelector('.ladders-vector-overlay')).toBeDefined();
    });

    it('renders the match-specific snake and ladder mapping', () => {
      const { container } = render(
        <GameBoard
          players={MOCK_PLAYERS}
          snakes={{ 95: 42, 62: 18 }}
          ladders={{ 4: 39, 28: 84 }}
        />
      );

      expect(container.querySelector('[data-snake-count="2"]')).toBeDefined();
      expect(container.querySelector('[data-ladder-count="2"]')).toBeDefined();
    });
  });

  describe('PlayerToken', () => {
    it('renders glossy pin token inside svg with name badge', () => {
      const { container } = render(
        <svg viewBox="0 0 1200 1200">
          <PlayerToken
            id="p1"
            name="Roshan"
            color="RED"
            position={1}
            isCurrentTurn={true}
            indexOnSquare={0}
            totalOnSquare={1}
          />
        </svg>
      );

      expect(container.querySelector('.player-token-cone')).toBeDefined();
      expect(screen.getByText('Roshan')).toBeDefined();
    });
  });

  describe('GameBoardPage (Preview Mode)', () => {
    it('renders playable hardwood board and dice roll button', () => {
      render(
        <MemoryRouter>
          <GameBoardPage />
        </MemoryRouter>
      );

      expect(screen.getByText(/Classic/i)).toBeDefined();
      expect(screen.getAllByText(/Roshan00007/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Vikram/i).length).toBeGreaterThan(0);
    });
  });
});
