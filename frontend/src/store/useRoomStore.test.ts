import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useRoomStore } from './useRoomStore';
import * as api from '../services/api';
import type { GameRoom } from '../types';

vi.mock('../services/api', () => ({
  getRoomsApi: vi.fn(),
  getRoomByIdApi: vi.fn(),
}));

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

describe('useRoomStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useRoomStore.setState({
      rooms: [],
      selectedRoom: null,
      isLoading: false,
      error: null,
    });
  });

  it('initializes with default empty state', () => {
    const state = useRoomStore.getState();
    expect(state.rooms).toEqual([]);
    expect(state.selectedRoom).toBeNull();
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it('fetchRooms loads rooms successfully', async () => {
    vi.mocked(api.getRoomsApi).mockResolvedValue(mockRooms);

    await useRoomStore.getState().fetchRooms();

    const state = useRoomStore.getState();
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.rooms).toHaveLength(3);
    expect(state.rooms[0].name).toBe('Beginner');
    expect(state.rooms[1].winUpTo).toBe(142.5);
  });

  it('fetchRooms sets error state when API fails', async () => {
    vi.mocked(api.getRoomsApi).mockRejectedValue(new Error('Network connectivity issue'));

    await useRoomStore.getState().fetchRooms();

    const state = useRoomStore.getState();
    expect(state.isLoading).toBe(false);
    expect(state.rooms).toEqual([]);
    expect(state.error).toBe('Network connectivity issue');
  });

  it('selectRoom updates selected room in store', () => {
    useRoomStore.getState().selectRoom(mockRooms[1]);
    expect(useRoomStore.getState().selectedRoom?.name).toBe('Classic');
  });
});

