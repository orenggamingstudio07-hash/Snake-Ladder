import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AdminPage } from '../AdminPage';
import * as adminApi from '../../services/adminApi';

vi.mock('../../services/adminApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/adminApi')>();
  return {
    ...actual,
    adminLoginApi: vi.fn(),
    getAdminOverviewApi: vi.fn(),
    getAdminRoomsApi: vi.fn(),
  };
});

describe('AdminPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders admin login screen when no admin token is stored', () => {
    render(<AdminPage />);
    expect(screen.getByText('Snake & Ladder Admin')).toBeDefined();
    expect(screen.getByText('Sign In to Admin Panel')).toBeDefined();
  });

  it('signs in and displays overview metrics and rooms tab', async () => {
    vi.mocked(adminApi.adminLoginApi).mockResolvedValueOnce({
      accessToken: 'admin-jwt-token',
      username: 'admin',
      role: 'ADMIN',
      expiresInSeconds: 86400,
    });
    vi.mocked(adminApi.getAdminOverviewApi).mockResolvedValueOnce({
      totalPlayers: 42,
      humanPlayers: 12,
      guestPlayers: 20,
      botPlayers: 10,
      totalRooms: 4,
      activeRooms: 4,
      totalMatches: 18,
      completedMatches: 15,
      activeMatches: 2,
      cancelledMatches: 1,
      totalPoolVolume: 3600,
      totalCommissionEarned: 180,
      totalPrizesPaid: 3420,
      totalWalletBalance: 9500,
      commissionRate: 0.05,
      gamotechConfigured: true,
      gamotechOperationsUrl: 'https://operations.dpbossking.com',
      recentMatches: [],
      recentSettlements: [],
      generatedAt: '2026-12-03T12:00:00Z',
    });
    vi.mocked(adminApi.getAdminRoomsApi).mockResolvedValueOnce([
      {
        id: 'room-1',
        name: 'Classic',
        roomCode: 'CLASSIC',
        entryFee: 50,
        maxPlayers: 2,
        totalPool: 100,
        commissionRate: 0.05,
        commissionAmount: 5,
        winUpTo: 95,
        enabled: true,
      },
    ]);

    render(<AdminPage />);

    fireEvent.change(screen.getByPlaceholderText('••••••••'), {
      target: { value: 'Admin@123' },
    });
    fireEvent.click(screen.getByText('Sign In to Admin Panel'));

    await waitFor(() => {
      expect(screen.getByText('Snake & Ladder Admin Console')).toBeDefined();
      expect(screen.getByText('42')).toBeDefined();
    });

    fireEvent.click(screen.getByText('Rooms'));
    await waitFor(() => {
      expect(screen.getByText('CLASSIC')).toBeDefined();
    });
  });
});
