import { describe, it, expect, beforeEach } from 'vitest';
import {
  computeRoomFinancials,
  computeMatchFinancials,
  didPlayerWinMatch,
  createCompletedSettlement,
} from '../matchFinancials';
import type { GameMatchDto, MatchPlayerDto } from '../../types';

const makePlayer = (overrides: Partial<MatchPlayerDto>): MatchPlayerDto => ({
  id: 'mp-1',
  playerId: 'p-1',
  username: 'player1',
  displayName: 'Player 1',
  avatarUrl: null,
  isBot: false,
  tokenColor: 'RED',
  position: 0,
  turnOrder: 1,
  ...overrides,
});

const makeMatch = (overrides: Partial<GameMatchDto> = {}): GameMatchDto => ({
  id: 'match-1',
  roomId: 'room-classic',
  roomName: 'Classic',
  entryFee: 50,
  totalPool: 100,
  winUpTo: 95,
  maxPlayers: 2,
  status: 'COMPLETED',
  currentTurnPlayerId: 'p-1',
  currentTurnPlayerName: 'Player 1',
  winnerId: 'p-2',
  winnerName: 'Player 2',
  boardVersion: 1,
  snakes: {},
  ladders: {},
  players: [
    makePlayer({ id: 'mp-1', playerId: 'p-1', displayName: 'Roshan', isBot: false, tokenColor: 'RED', turnOrder: 1 }),
    makePlayer({ id: 'mp-2', playerId: 'p-2', displayName: 'Online Opponent', isBot: false, tokenColor: 'BLUE', turnOrder: 2 }),
  ],
  startedAt: '2026-01-01T00:00:00Z',
  completedAt: '2026-01-01T00:05:00Z',
  settlement: null,
  ...overrides,
});

describe('matchFinancials', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('computes exact pool, 5% commission, and winner prize for 2P/3P/4P rooms', () => {
    expect(computeRoomFinancials(20, 2)).toEqual({
      entryFee: 20,
      maxPlayers: 2,
      totalPool: 40,
      commissionAmount: 2,
      winningAmount: 38,
    });

    expect(computeRoomFinancials(50, 3)).toEqual({
      entryFee: 50,
      maxPlayers: 3,
      totalPool: 150,
      commissionAmount: 7.5,
      winningAmount: 142.5,
    });

    expect(computeRoomFinancials(100, 4)).toEqual({
      entryFee: 100,
      maxPlayers: 4,
      totalPool: 400,
      commissionAmount: 20,
      winningAmount: 380,
    });
  });

  it('correctly distinguishes winner vs loser when two real humans play', () => {
    const humanVsHumanMatch = makeMatch();

    // From Player 2 (winner) perspective:
    expect(didPlayerWinMatch(humanVsHumanMatch, 'p-2')).toBe(true);
    expect(computeMatchFinancials(humanVsHumanMatch, 'p-2')).toEqual({
      entryFee: 50,
      maxPlayers: 2,
      totalPool: 100,
      commissionAmount: 5,
      winningAmount: 95,
      isWinner: true,
      yourWinning: 95,
      netProfitLoss: 45,
    });

    // From Player 1 (loser) perspective: even though winner is also non-bot, p-1 LOST!
    expect(didPlayerWinMatch(humanVsHumanMatch, 'p-1')).toBe(false);
    expect(computeMatchFinancials(humanVsHumanMatch, 'p-1')).toEqual({
      entryFee: 50,
      maxPlayers: 2,
      totalPool: 100,
      commissionAmount: 5,
      winningAmount: 95,
      isWinner: false,
      yourWinning: 0,
      netProfitLoss: -50,
    });
  });

  it('builds accurate settlement summary for completed local/bot matches', () => {
    const winner = makePlayer({ id: 'mp-1', playerId: 'p-1', displayName: 'Roshan', isBot: false });
    const match = makeMatch({
      entryFee: 100,
      maxPlayers: 3,
      totalPool: 300,
      winUpTo: 285,
      winnerId: 'p-1',
      winnerName: 'Roshan',
      players: [
        winner,
        makePlayer({ id: 'mp-2', playerId: 'bot-1', displayName: 'Amit', isBot: true, tokenColor: 'YELLOW', turnOrder: 2 }),
        makePlayer({ id: 'mp-3', playerId: 'bot-2', displayName: 'Pooja', isBot: true, tokenColor: 'BLUE', turnOrder: 3 }),
      ],
    });

    const settlement = createCompletedSettlement(match, winner);
    expect(settlement.entryFee).toBe(100);
    expect(settlement.totalPool).toBe(300);
    expect(settlement.commissionAmount).toBe(15);
    expect(settlement.prizeAmount).toBe(285);
    expect(settlement.winnerIsBot).toBe(false);
    expect(settlement.status).toBe('COMPLETED');
  });
});
