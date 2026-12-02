import { create } from 'zustand';
import axios from 'axios';
import { fetchOperatorBalanceApi } from '../services/api';
import {
  captureGamotechSessionFromUrl,
  getGamotechSession,
  type GamotechLaunchSession,
} from '../utils/gamotechSession';

interface OperatorState {
  session: GamotechLaunchSession | null;
  balance: number | null;
  isConfigured: boolean;
  isLoadingBalance: boolean;
  sessionExpired: boolean;
  balanceError: string | null;

  bootFromUrl: (search?: string) => Promise<void>;
  refreshBalance: () => Promise<void>;
  setAuthoritativeBalance: (balance?: number | null) => void;
  markSessionExpired: (message?: string) => void;
  clearError: () => void;
}

export const useOperatorStore = create<OperatorState>((set, get) => ({
  session: getGamotechSession(),
  balance: null,
  isConfigured: false,
  isLoadingBalance: false,
  sessionExpired: false,
  balanceError: null,

  bootFromUrl: async (search?: string) => {
    const captured = captureGamotechSessionFromUrl(search);
    if (!captured) {
      return;
    }
    set({ session: captured, balanceError: null });
    await get().refreshBalance();
  },

  refreshBalance: async () => {
    const active = get().session || getGamotechSession();
    if (!active?.token || !active?.partnerCode) {
      return;
    }

    set({ isLoadingBalance: true, balanceError: null });
    try {
      const res = await fetchOperatorBalanceApi({
        token: active.token,
        partnerCode: active.partnerCode,
      });

      if (res.status && res.balance !== null && res.balance !== undefined) {
        set({
          balance: Number(res.balance),
          isConfigured: res.configured,
          sessionExpired: false,
          balanceError: null,
          isLoadingBalance: false,
        });
      } else if (!res.configured) {
        // Backend running without GAMOTECH_INTERNAL_KEY in standalone dev
        set({
          isConfigured: false,
          isLoadingBalance: false,
        });
      } else {
        set({
          isConfigured: res.configured,
          sessionExpired: Boolean(res.sessionExpired),
          balanceError: res.message || 'Unable to verify session balance',
          isLoadingBalance: false,
        });
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.data) {
        const data = err.response.data as {
          message?: string;
          sessionExpired?: boolean;
          configured?: boolean;
        };
        set({
          isConfigured: data.configured ?? true,
          sessionExpired: Boolean(data.sessionExpired),
          balanceError: data.message || 'Operator balance check declined',
          isLoadingBalance: false,
        });
      } else {
        set({ isLoadingBalance: false });
      }
    }
  },

  setAuthoritativeBalance: (balance?: number | null) => {
    if (balance === null || balance === undefined || !Number.isFinite(Number(balance))) {
      return;
    }
    set({ balance: Number(balance), balanceError: null });
  },

  markSessionExpired: (message?: string) => {
    set({
      sessionExpired: true,
      balanceError: message || 'Session expired. Please return to the lobby.',
    });
  },

  clearError: () => set({ balanceError: null }),
}));
