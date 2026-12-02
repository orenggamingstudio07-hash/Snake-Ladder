import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useAuthStore } from './useAuthStore';
import * as api from '../services/api';

vi.mock('../services/api', () => ({
  registerApi: vi.fn(),
  loginApi: vi.fn(),
  logoutApi: vi.fn(),
  getCurrentUserApi: vi.fn(),
  refreshApi: vi.fn(),
}));

const mockUser = {
  id: '11111111-1111-1111-1111-111111111111',
  username: 'testplayer',
  email: 'test@example.com',
  displayName: 'Test Player',
  avatarUrl: null,
  isGuest: false,
  availableBalance: 500,
  reservedBalance: 0,
  createdAt: '2026-01-01T00:00:00Z',
};

describe('useAuthStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    useAuthStore.setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      isInitialLoading: false,
      error: null,
    });
  });

  it('initializes with default unauthenticated state', () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(state.error).toBeNull();
  });

  it('clearError resets error state to null', () => {
    useAuthStore.setState({ error: 'Some auth failure' });
    expect(useAuthStore.getState().error).toBe('Some auth failure');

    useAuthStore.getState().clearError();
    expect(useAuthStore.getState().error).toBeNull();
  });

  it('login updates user, token, and authentication state on success', async () => {
    vi.mocked(api.loginApi).mockResolvedValue({
      accessToken: 'jwt_access_token_123',
      tokenType: 'Bearer',
      expiresIn: 900,
      user: mockUser,
    });

    await useAuthStore.getState().login({
      email: 'test@example.com',
      password: 'password123',
    });

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.token).toBe('jwt_access_token_123');
    expect(state.user?.username).toBe('testplayer');
    expect(localStorage.getItem('access_token')).toBe('jwt_access_token_123');
  });

  it('register sets state on successful registration', async () => {
    vi.mocked(api.registerApi).mockResolvedValue({
      accessToken: 'jwt_reg_token_456',
      tokenType: 'Bearer',
      expiresIn: 900,
      user: mockUser,
    });

    await useAuthStore.getState().register({
      username: 'testplayer',
      email: 'test@example.com',
      password: 'password123',
      confirmPassword: 'password123',
    });

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.token).toBe('jwt_reg_token_456');
    expect(localStorage.getItem('access_token')).toBe('jwt_reg_token_456');
  });

  it('logout resets credentials and authentication status', async () => {
    localStorage.setItem('access_token', 'mock_jwt_token');
    useAuthStore.setState({
      user: mockUser,
      token: 'mock_jwt_token',
      isAuthenticated: true,
    });
    vi.mocked(api.logoutApi).mockResolvedValue({ message: 'Logged out successfully', success: true });

    await useAuthStore.getState().logout();

    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(localStorage.getItem('access_token')).toBeNull();
  });

  it('initAuth populates user when valid stored token exists', async () => {
    localStorage.setItem('access_token', 'existing_valid_token');
    vi.mocked(api.getCurrentUserApi).mockResolvedValue(mockUser);

    await useAuthStore.getState().initAuth();

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.token).toBe('existing_valid_token');
    expect(state.user?.email).toBe('test@example.com');
  });
});
