import axios from 'axios';
import type {
  AdminBoardConfigDto,
  AdminLoginResponse,
  AdminMatchDetailDto,
  AdminMatchSummaryDto,
  AdminOverviewDto,
  AdminPlayerDetailDto,
  AdminPlayerDto,
  AdminRoomRequest,
  AdminSettlementDto,
  AdminWalletAdjustRequest,
  GameRoom,
} from '../types/admin';

const ADMIN_TOKEN_KEY = 'snake_ladder_admin_token';
const ADMIN_USER_KEY = 'snake_ladder_admin_user';

const getBaseUrl = (): string => {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  if (typeof window !== 'undefined' && window.location.hostname) {
    return `http://${window.location.hostname}:8080/api/v1`;
  }
  return 'http://localhost:8080/api/v1';
};

export const adminApiClient = axios.create({
  baseURL: getBaseUrl(),
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

adminApiClient.interceptors.request.use((config) => {
  const token = getAdminToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const getAdminToken = (): string | null => {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  return window.localStorage.getItem(ADMIN_TOKEN_KEY);
};

export const getStoredAdminUsername = (): string | null => {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  return window.localStorage.getItem(ADMIN_USER_KEY);
};

export const setAdminSession = (token: string | null, username?: string | null): void => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (token) {
    window.localStorage.setItem(ADMIN_TOKEN_KEY, token);
    if (username) window.localStorage.setItem(ADMIN_USER_KEY, username);
  } else {
    window.localStorage.removeItem(ADMIN_TOKEN_KEY);
    window.localStorage.removeItem(ADMIN_USER_KEY);
  }
};

export const adminLoginApi = async (
  username: string,
  password: string
): Promise<AdminLoginResponse> => {
  const res = await adminApiClient.post<AdminLoginResponse>('/admin/auth/login', {
    username,
    password,
  });
  return res.data;
};

export const getAdminOverviewApi = async (): Promise<AdminOverviewDto> => {
  const res = await adminApiClient.get<AdminOverviewDto>('/admin/overview');
  return res.data;
};

export const getAdminRoomsApi = async (): Promise<GameRoom[]> => {
  const res = await adminApiClient.get<GameRoom[]>('/admin/rooms');
  return res.data;
};

export const createAdminRoomApi = async (payload: AdminRoomRequest): Promise<GameRoom> => {
  const res = await adminApiClient.post<GameRoom>('/admin/rooms', payload);
  return res.data;
};

export const updateAdminRoomApi = async (
  id: string,
  payload: AdminRoomRequest
): Promise<GameRoom> => {
  const res = await adminApiClient.put<GameRoom>(`/admin/rooms/${id}`, payload);
  return res.data;
};

export const toggleAdminRoomApi = async (id: string): Promise<GameRoom> => {
  const res = await adminApiClient.patch<GameRoom>(`/admin/rooms/${id}/toggle`);
  return res.data;
};

export const deleteAdminRoomApi = async (id: string): Promise<void> => {
  await adminApiClient.delete(`/admin/rooms/${id}`);
};

export const getAdminMatchesApi = async (
  status?: string,
  limit: number = 50
): Promise<AdminMatchSummaryDto[]> => {
  const params: Record<string, string | number> = { limit };
  if (status && status !== 'ALL') params.status = status;
  const res = await adminApiClient.get<AdminMatchSummaryDto[]>('/admin/matches', { params });
  return res.data;
};

export const getAdminMatchDetailApi = async (id: string): Promise<AdminMatchDetailDto> => {
  const res = await adminApiClient.get<AdminMatchDetailDto>(`/admin/matches/${id}`);
  return res.data;
};

export const cancelAdminMatchApi = async (id: string): Promise<AdminMatchSummaryDto> => {
  const res = await adminApiClient.post<AdminMatchSummaryDto>(`/admin/matches/${id}/cancel`);
  return res.data;
};

export const getAdminPlayersApi = async (
  search?: string,
  type: string = 'ALL'
): Promise<AdminPlayerDto[]> => {
  const params: Record<string, string> = { type };
  if (search?.trim()) params.search = search.trim();
  const res = await adminApiClient.get<AdminPlayerDto[]>('/admin/players', { params });
  return res.data;
};

export const getAdminPlayerDetailApi = async (
  playerId: string
): Promise<AdminPlayerDetailDto> => {
  const res = await adminApiClient.get<AdminPlayerDetailDto>(`/admin/players/${playerId}/detail`);
  return res.data;
};

export const adjustAdminPlayerWalletApi = async (
  playerId: string,
  payload: AdminWalletAdjustRequest
): Promise<AdminPlayerDto> => {
  const res = await adminApiClient.post<AdminPlayerDto>(
    `/admin/players/${playerId}/wallet/adjust`,
    payload
  );
  return res.data;
};

export const getAdminSettlementsApi = async (
  limit: number = 100
): Promise<AdminSettlementDto[]> => {
  const res = await adminApiClient.get<AdminSettlementDto[]>('/admin/settlements', {
    params: { limit },
  });
  return res.data;
};

export const getAdminBoardConfigApi = async (): Promise<AdminBoardConfigDto> => {
  const res = await adminApiClient.get<AdminBoardConfigDto>('/admin/board');
  return res.data;
};

export const updateAdminBoardConfigApi = async (
  payload: AdminBoardConfigDto
): Promise<AdminBoardConfigDto> => {
  const res = await adminApiClient.put<AdminBoardConfigDto>('/admin/board', payload);
  return res.data;
};

export const updateAdminCommissionApi = async (
  commissionRate: number,
  recalculateRooms: boolean = true
): Promise<GameRoom[]> => {
  const res = await adminApiClient.put<GameRoom[]>('/admin/pricing/commission', {
    commissionRate,
    recalculateRooms,
  });
  return res.data;
};

export const syncAllRoomPayoutsApi = async (): Promise<GameRoom[]> => {
  const res = await adminApiClient.post<GameRoom[]>('/admin/pricing/sync-all');
  return res.data;
};
