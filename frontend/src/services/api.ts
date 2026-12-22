import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type {
  AuthResponse,
  HealthResponse,
  LoginPayload,
  RegisterPayload,
  UserProfile,
  GameRoom,
  CreateMatchRequest,
  MatchmakingResponseDto,
  MatchHistoryItemDto,
  OperatorWalletResponse,
} from '../types';

const getApiBaseUrl = (): string => {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  if (typeof window !== 'undefined' && window.location.hostname) {
    const { protocol, hostname, origin } = window.location;
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.');
    if (protocol === 'https:' && !isLocal) {
      return `${origin}/api/v1`;
    }
    return `http://${hostname}:8080/api/v1`;
  }
  return 'http://localhost:8080/api/v1';
};

const API_BASE_URL = getApiBaseUrl();

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Request Interceptor: Attach Bearer JWT
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('access_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Auto Refresh on 401
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Check if error is 401 and not already retrying
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/register') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      originalRequest._retry = true;
      try {
        const refreshResponse = await axios.post<AuthResponse>(
          `${API_BASE_URL}/auth/refresh`,
          {},
          { withCredentials: true }
        );

        const newAccessToken = refreshResponse.data.accessToken;
        localStorage.setItem('access_token', newAccessToken);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }
        return apiClient(originalRequest);
      } catch (refreshError) {
        localStorage.removeItem('access_token');
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Auth Endpoints
export const registerApi = async (payload: RegisterPayload): Promise<AuthResponse> => {
  const response = await apiClient.post<AuthResponse>('/auth/register', payload);
  return response.data;
};

export const loginApi = async (payload: LoginPayload): Promise<AuthResponse> => {
  const response = await apiClient.post<AuthResponse>('/auth/login', payload);
  return response.data;
};

export const refreshApi = async (): Promise<AuthResponse> => {
  const response = await apiClient.post<AuthResponse>('/auth/refresh');
  return response.data;
};

export const logoutApi = async (): Promise<{ message: string; success: boolean }> => {
  const response = await apiClient.post<{ message: string; success: boolean }>('/auth/logout');
  return response.data;
};

export const getCurrentUserApi = async (): Promise<UserProfile> => {
  const response = await apiClient.get<UserProfile>('/users/me');
  return response.data;
};

// Health Endpoint
export const checkBackendHealth = async (): Promise<HealthResponse> => {
  const response = await apiClient.get<HealthResponse>('/health');
  return response.data;
};

// Game Room Endpoints
export const getRoomsApi = async (): Promise<GameRoom[]> => {
  const response = await apiClient.get<GameRoom[]>('/rooms');
  return response.data;
};

export const getRoomByIdApi = async (id: string): Promise<GameRoom> => {
  const response = await apiClient.get<GameRoom>(`/rooms/${id}`);
  return response.data;
};

// Game Match Endpoints
export const createBotMatchApi = async (payload: CreateMatchRequest): Promise<any> => {
  const response = await apiClient.post('/matches/bot-match', payload);
  return response.data;
};

export const joinMatchmakingApi = async (
  payload: CreateMatchRequest
): Promise<MatchmakingResponseDto> => {
  const response = await apiClient.post<MatchmakingResponseDto>(
    '/matches/matchmaking/join',
    payload
  );
  return response.data;
};

export const getMatchmakingStatusApi = async (
  ticketId: string
): Promise<MatchmakingResponseDto> => {
  const response = await apiClient.get<MatchmakingResponseDto>(
    `/matches/matchmaking/${ticketId}`
  );
  return response.data;
};

export const fillMatchmakingBotsApi = async (
  ticketId: string
): Promise<MatchmakingResponseDto> => {
  const response = await apiClient.post<MatchmakingResponseDto>(
    `/matches/matchmaking/${ticketId}/fill-bots`
  );
  return response.data;
};

export const cancelMatchmakingApi = async (ticketId: string): Promise<void> => {
  await apiClient.delete(`/matches/matchmaking/${ticketId}`);
};

export const getMatchApi = async (matchId: string): Promise<any> => {
  const response = await apiClient.get(`/matches/${matchId}`);
  return response.data;
};

export const getMatchHistoryApi = async (params?: {
  playerId?: string | null;
  partnerCode?: string | null;
  operatorUserId?: string | null;
}): Promise<MatchHistoryItemDto[]> => {
  const query: Record<string, string> = {};
  if (params?.playerId) query.playerId = params.playerId;
  if (params?.partnerCode) query.partnerCode = params.partnerCode;
  if (params?.operatorUserId) query.operatorUserId = params.operatorUserId;
  const response = await apiClient.get<MatchHistoryItemDto[]>('/matches/history', {
    params: query,
  });
  return response.data;
};

export const rollDiceApi = async (
  matchId: string,
  playerId?: string | null,
  auto = false
): Promise<any> => {
  const params: Record<string, string | boolean> = {};
  if (playerId) params.playerId = playerId;
  if (auto) params.auto = true;
  const response = await apiClient.post(
    `/matches/${matchId}/roll`,
    null,
    Object.keys(params).length > 0 ? { params } : undefined
  );
  return response.data;
};

export const rollForBotApi = async (matchId: string): Promise<any> => {
  const response = await apiClient.post(`/matches/${matchId}/bot-turn`);
  return response.data;
};

// Wallet Endpoints
export const getWalletApi = async (): Promise<any> => {
  const response = await apiClient.get('/wallet');
  return response.data;
};

export const getWalletTransactionsApi = async (): Promise<any[]> => {
  const response = await apiClient.get('/wallet/transactions');
  return response.data;
};

export const addDemoFundsApi = async (amount: number = 500): Promise<any> => {
  const response = await apiClient.post('/wallet/add-demo-funds', { amount });
  return response.data;
};

// Gamotech Operator Backend Proxy Endpoints (never call operations directly from browser)
export const fetchOperatorBalanceApi = async (payload: {
  token: string;
  partnerCode: string;
}): Promise<OperatorWalletResponse> => {
  const response = await apiClient.post<OperatorWalletResponse>('/operator/balance', payload);
  return response.data;
};

export const refundOperatorRoundApi = async (payload: {
  token: string;
  partnerCode: string;
  gid?: string;
  userId?: string | null;
  extsess?: string | null;
  bet: number;
  tranid: string;
  roundid?: string;
}): Promise<OperatorWalletResponse> => {
  const response = await apiClient.post<OperatorWalletResponse>('/operator/refund', {
    ...payload,
    win: 0,
    gameType: 'refund',
    ttype: 2,
  });
  return response.data;
};
