import { create } from 'zustand';
import axios from 'axios';
import { getCurrentUserApi, loginApi, logoutApi, refreshApi, registerApi } from '../services/api';
import type { LoginPayload, RegisterPayload, UserProfile } from '../types';

interface AuthState {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialLoading: boolean;
  error: string | null;

  register: (payload: RegisterPayload) => Promise<void>;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => Promise<void>;
  initAuth: () => Promise<void>;
  clearError: () => void;
  addDemoCredits: (amount: number) => void;
}

const getStoredToken = (): string | null => {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage.getItem('access_token');
  }
  return null;
};

const setStoredToken = (token: string | null): void => {
  if (typeof window !== 'undefined' && window.localStorage) {
    if (token) {
      window.localStorage.setItem('access_token', token);
    } else {
      window.localStorage.removeItem('access_token');
    }
  }
};

let inFlightInitAuth: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: getStoredToken(),
  isAuthenticated: false,
  isLoading: false,
  isInitialLoading: true,
  error: null,

  clearError: () => set({ error: null }),

  addDemoCredits: (amount: number) => {
    set((state) => {
      if (!state.user) return state;
      return {
        user: {
          ...state.user,
          availableBalance: state.user.availableBalance + amount,
        },
      };
    });
  },

  register: async (payload: RegisterPayload) => {
    set({ isLoading: true, error: null });
    try {
      const data = await registerApi(payload);
      setStoredToken(data.accessToken);
      set({
        user: data.user,
        token: data.accessToken,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
    } catch (err: unknown) {
      let errorMessage = 'Registration failed. Please try again.';
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        errorMessage = err.response.data.message;
      }
      set({ isLoading: false, error: errorMessage });
      throw new Error(errorMessage);
    }
  },

  login: async (payload: LoginPayload) => {
    set({ isLoading: true, error: null });
    try {
      const data = await loginApi(payload);
      setStoredToken(data.accessToken);
      set({
        user: data.user,
        token: data.accessToken,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
    } catch (err: unknown) {
      let errorMessage = 'Invalid email or password.';
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        errorMessage = err.response.data.message;
      }
      set({ isLoading: false, error: errorMessage });
      throw new Error(errorMessage);
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await logoutApi();
    } catch {
      // Continue cleanup regardless of network error on logout
    } finally {
      setStoredToken(null);
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    }
  },

  initAuth: async () => {
    if (inFlightInitAuth) {
      return inFlightInitAuth;
    }

    inFlightInitAuth = (async () => {
      const existingToken = getStoredToken();
      set({ isInitialLoading: true });

      if (existingToken) {
        try {
          const user = await getCurrentUserApi();
          set({
            user,
            token: existingToken,
            isAuthenticated: true,
            isInitialLoading: false,
          });
          return;
        } catch {
          // Token might be expired, try refreshing below
        }
      }

      // Try silent cookie refresh
      try {
        const refreshData = await refreshApi();
        setStoredToken(refreshData.accessToken);
        set({
          user: refreshData.user,
          token: refreshData.accessToken,
          isAuthenticated: true,
          isInitialLoading: false,
        });
      } catch {
        setStoredToken(null);
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isInitialLoading: false,
        });
      }
    })().finally(() => {
      inFlightInitAuth = null;
    });

    return inFlightInitAuth;
  },
}));
