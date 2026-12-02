import { create } from 'zustand';
import { getRoomsApi } from '../services/api';
import type { GameRoom } from '../types';

interface RoomState {
  rooms: GameRoom[];
  selectedRoom: GameRoom | null;
  isLoading: boolean;
  error: string | null;

  fetchRooms: () => Promise<void>;
  selectRoom: (room: GameRoom | null) => void;
  clearError: () => void;
}

export const useRoomStore = create<RoomState>((set) => ({
  rooms: [],
  selectedRoom: null,
  isLoading: false,
  error: null,

  clearError: () => set({ error: null }),

  selectRoom: (room: GameRoom | null) => set({ selectedRoom: room }),

  fetchRooms: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await getRoomsApi();
      set({ rooms: data, isLoading: false, error: null });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to load game rooms. Please check backend connection.';
      set({ isLoading: false, error: message });
    }
  },
}));

