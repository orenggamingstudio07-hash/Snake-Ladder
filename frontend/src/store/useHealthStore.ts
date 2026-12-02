import { create } from 'zustand';
import { checkBackendHealth } from '../services/api';
import type { ConnectionState, HealthResponse } from '../types';

interface HealthStore {
  connectionState: ConnectionState;
  data: HealthResponse | null;
  errorMessage: string | null;
  latencyMs: number | null;
  lastCheckedAt: string | null;
  checkHealth: () => Promise<void>;
}

export const useHealthStore = create<HealthStore>((set) => ({
  connectionState: 'idle',
  data: null,
  errorMessage: null,
  latencyMs: null,
  lastCheckedAt: null,

  checkHealth: async () => {
    set({ connectionState: 'checking', errorMessage: null });
    const startTime = performance.now();
    try {
      const data = await checkBackendHealth();
      const elapsed = Math.round(performance.now() - startTime);
      set({
        connectionState: 'connected',
        data,
        latencyMs: elapsed,
        errorMessage: null,
        lastCheckedAt: new Date().toLocaleTimeString(),
      });
    } catch (err: unknown) {
      const errorText =
        err instanceof Error
          ? err.message
          : 'Unable to connect to backend server. Make sure Spring Boot is running.';
      set({
        connectionState: 'disconnected',
        data: null,
        latencyMs: null,
        errorMessage: errorText,
        lastCheckedAt: new Date().toLocaleTimeString(),
      });
    }
  },
}));

