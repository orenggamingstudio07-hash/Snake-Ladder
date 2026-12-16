import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useGameStore } from './useGameStore';
import * as api from '../services/api';

vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/api')>();
  return {
    ...actual,
    joinMatchmakingApi: vi.fn(),
    createBotMatchApi: vi.fn(),
    getMatchApi: vi.fn(),
  };
});

describe('useGameStore strict server requirement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useGameStore.getState().resetGame();
  });

  it('refuses to create a fake offline match when matchmaking API is unreachable', async () => {
    vi.mocked(api.joinMatchmakingApi).mockRejectedValueOnce(new Error('Network Error'));

    const match = await useGameStore.getState().findOnlineMatch('room-1', 'RED', 2, 50);

    expect(match).toBeNull();
    expect(useGameStore.getState().currentMatch).toBeNull();
    expect(useGameStore.getState().error).toBe(
      'Game server is currently unavailable. Please try again.'
    );
  });

  it('refuses to create a fake offline bot match when backend is unreachable', async () => {
    vi.mocked(api.createBotMatchApi).mockRejectedValueOnce(new Error('Network Error'));

    const match = await useGameStore.getState().startBotMatch('room-1', 'BLUE', 2, 100);

    expect(match).toBeNull();
    expect(useGameStore.getState().currentMatch).toBeNull();
    expect(useGameStore.getState().error).toBe(
      'Game server is currently unavailable. Please try again.'
    );
  });

  it('surfaces error instead of fake fallback when fetching a live match fails', async () => {
    vi.mocked(api.getMatchApi).mockRejectedValueOnce(new Error('Connection refused'));

    await useGameStore.getState().fetchMatch('11111111-1111-1111-1111-111111111111');

    expect(useGameStore.getState().currentMatch).toBeNull();
    expect(useGameStore.getState().error).toBe(
      'Unable to reach game server. Please check your connection.'
    );
  });
});
