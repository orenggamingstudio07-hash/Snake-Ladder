import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import {
  LayoutDashboard,
  BadgeIndianRupee,
  DoorOpen,
  Gamepad2,
  Users,
  ReceiptIndianRupee,
  Grid2x2,
  LogOut,
  RefreshCw,
  Shield,
  ExternalLink,
} from 'lucide-react';
import {
  adjustAdminPlayerWalletApi,
  adminLoginApi,
  cancelAdminMatchApi,
  createAdminRoomApi,
  deleteAdminRoomApi,
  getAdminBoardConfigApi,
  getAdminMatchDetailApi,
  getAdminMatchesApi,
  getAdminOverviewApi,
  getAdminPlayerDetailApi,
  getAdminPlayersApi,
  getAdminRoomsApi,
  getAdminSettlementsApi,
  getAdminToken,
  getStoredAdminUsername,
  setAdminSession,
  syncAllRoomPayoutsApi,
  toggleAdminRoomApi,
  updateAdminBoardConfigApi,
  updateAdminCommissionApi,
  updateAdminRoomApi,
} from '../services/adminApi';
import type {
  AdminBoardConfigDto,
  AdminMatchSummaryDto,
  AdminOverviewDto,
  AdminPlayerDto,
  AdminRoomRequest,
  AdminSettlementDto,
  AdminWalletAdjustRequest,
  GameRoom,
} from '../types/admin';
import { AdminOverviewTab } from '../components/admin/AdminOverviewTab';
import { AdminPricingTab } from '../components/admin/AdminPricingTab';
import { AdminRoomsTab } from '../components/admin/AdminRoomsTab';
import { AdminMatchesTab } from '../components/admin/AdminMatchesTab';
import { AdminPlayersTab } from '../components/admin/AdminPlayersTab';
import { AdminSettlementsTab } from '../components/admin/AdminSettlementsTab';
import { AdminBoardTab } from '../components/admin/AdminBoardTab';

type AdminTab = 'overview' | 'pricing' | 'rooms' | 'matches' | 'players' | 'settlements' | 'board';

const GAME_APP_URL = import.meta.env.VITE_GAME_APP_URL || 'http://localhost:5173';

const TABS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'pricing', label: 'Entry Fee & Win Amount', icon: BadgeIndianRupee },
  { id: 'rooms', label: 'Rooms', icon: DoorOpen },
  { id: 'matches', label: 'Matches', icon: Gamepad2 },
  { id: 'players', label: 'Players & Wallets', icon: Users },
  { id: 'settlements', label: 'Settlements', icon: ReceiptIndianRupee },
  { id: 'board', label: 'Board & Rules', icon: Grid2x2 },
];

export const AdminPage: React.FC = () => {
  const [token, setToken] = useState<string | null>(() => getAdminToken());
  const [adminUser, setAdminUser] = useState<string | null>(() => getStoredAdminUsername());
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [banner, setBanner] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const [overview, setOverview] = useState<AdminOverviewDto | null>(null);
  const [rooms, setRooms] = useState<GameRoom[]>([]);
  const [matches, setMatches] = useState<AdminMatchSummaryDto[]>([]);
  const [matchStatusFilter, setMatchStatusFilter] = useState<string>('ALL');
  const [players, setPlayers] = useState<AdminPlayerDto[]>([]);
  const [playerSearch, setPlayerSearch] = useState('');
  const [playerTypeFilter, setPlayerTypeFilter] = useState('ALL');
  const [settlements, setSettlements] = useState<AdminSettlementDto[]>([]);
  const [boardConfig, setBoardConfig] = useState<AdminBoardConfigDto | null>(null);

  const extractError = (err: unknown, fallback: string): string => {
    if (axios.isAxiosError(err)) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        setAdminSession(null);
        setToken(null);
        return 'Admin session expired. Please sign in again.';
      }
      const msg = (err.response?.data as { message?: string } | undefined)?.message;
      if (msg) return msg;
    }
    return err instanceof Error ? err.message : fallback;
  };

  const loadTabData = useCallback(
    async (tab: AdminTab) => {
      if (!token) return;
      setIsRefreshing(true);
      try {
        if (tab === 'overview') {
          setOverview(await getAdminOverviewApi());
        } else if (tab === 'pricing' || tab === 'rooms') {
          setRooms(await getAdminRoomsApi());
        } else if (tab === 'matches') {
          setMatches(await getAdminMatchesApi(matchStatusFilter, 80));
        } else if (tab === 'players') {
          setPlayers(await getAdminPlayersApi(playerSearch, playerTypeFilter));
        } else if (tab === 'settlements') {
          setSettlements(await getAdminSettlementsApi(100));
        } else if (tab === 'board') {
          setBoardConfig(await getAdminBoardConfigApi());
        }
      } catch (err) {
        setBanner({ type: 'error', text: extractError(err, 'Failed to load admin data') });
      } finally {
        setIsRefreshing(false);
      }
    },
    [token, matchStatusFilter, playerSearch, playerTypeFilter]
  );

  useEffect(() => {
    if (token) {
      void loadTabData(activeTab);
    }
  }, [token, activeTab, loadTabData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await adminLoginApi(username, password);
      setAdminSession(res.accessToken, res.username);
      setToken(res.accessToken);
      setAdminUser(res.username);
      setPassword('');
    } catch (err) {
      setLoginError(extractError(err, 'Invalid admin credentials'));
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setAdminSession(null);
    setToken(null);
    setAdminUser(null);
    setOverview(null);
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Snake & Ladder Admin</h1>
              <p className="text-xs text-slate-400">Sign in to manage rooms, players, matches & board</p>
            </div>
          </div>

          {loginError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-300">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Admin Username
              </label>
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-white text-sm"
                placeholder="admin"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Admin Password
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-white text-sm"
                placeholder="••••••••"
              />
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors disabled:opacity-50"
            >
              {loggingIn ? 'Signing in...' : 'Sign In to Admin Panel'}
            </button>
          </form>

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <a
              href={GAME_APP_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-slate-400 hover:text-white"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Game App
            </a>
            <span>MongoDB Operations Console</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white leading-tight">
                Snake & Ladder Admin Console
              </h1>
              <p className="text-[11px] text-slate-400">
                Signed in as <span className="text-amber-300 font-semibold">{adminUser || 'admin'}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadTabData(activeTab)}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <a
              href={GAME_APP_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Game App
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 border border-rose-500/30 text-xs font-semibold text-rose-200"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto pb-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setBanner(null);
                  setActiveTab(tab.id);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {banner && (
          <div
            className={`rounded-xl border px-4 py-2.5 text-xs flex items-center justify-between ${
              banner.type === 'error'
                ? 'border-rose-500/40 bg-rose-950/50 text-rose-200'
                : 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200'
            }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="font-bold opacity-75 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'overview' && (
          <AdminOverviewTab overview={overview} onSelectTab={setActiveTab} />
        )}

        {activeTab === 'pricing' && (
          <AdminPricingTab
            rooms={rooms}
            commissionRate={
              rooms[0]?.commissionRate ?? overview?.commissionRate ?? 0.05
            }
            onSaveRoomPricing={async (id: string, payload: AdminRoomRequest) => {
              try {
                await updateAdminRoomApi(id, payload);
                setBanner({
                  type: 'success',
                  text: `Saved "${payload.name}" — Entry ${payload.entryFee}, Win Up To ${payload.winUpTo}.`,
                });
                await loadTabData('pricing');
              } catch (err) {
                setBanner({
                  type: 'error',
                  text: extractError(err, 'Failed to save room pricing'),
                });
              }
            }}
            onSaveCommission={async (rate: number, recalculateRooms: boolean) => {
              try {
                const updated = await updateAdminCommissionApi(rate, recalculateRooms);
                setRooms(updated);
                setBanner({
                  type: 'success',
                  text: `Platform commission updated to ${(rate * 100).toFixed(1)}%.`,
                });
              } catch (err) {
                setBanner({
                  type: 'error',
                  text: extractError(err, 'Failed to update commission rate'),
                });
              }
            }}
            onSyncAllPayouts={async () => {
              try {
                const updated = await syncAllRoomPayoutsApi();
                setRooms(updated);
                setBanner({
                  type: 'success',
                  text: 'All rooms Win Up To synced to Pool - Commission.',
                });
              } catch (err) {
                setBanner({
                  type: 'error',
                  text: extractError(err, 'Failed to sync room payouts'),
                });
              }
            }}
          />
        )}

        {activeTab === 'rooms' && (
          <AdminRoomsTab
            rooms={rooms}
            onCreateRoom={async (payload: AdminRoomRequest) => {
              try {
                await createAdminRoomApi(payload);
                setBanner({ type: 'success', text: `Room "${payload.name}" created.` });
                await loadTabData('rooms');
              } catch (err) {
                setBanner({ type: 'error', text: extractError(err, 'Failed to create room') });
              }
            }}
            onUpdateRoom={async (id: string, payload: AdminRoomRequest) => {
              try {
                await updateAdminRoomApi(id, payload);
                setBanner({ type: 'success', text: `Room "${payload.name}" updated.` });
                await loadTabData('rooms');
              } catch (err) {
                setBanner({ type: 'error', text: extractError(err, 'Failed to update room') });
              }
            }}
            onToggleRoom={async (id: string) => {
              try {
                await toggleAdminRoomApi(id);
                await loadTabData('rooms');
              } catch (err) {
                setBanner({ type: 'error', text: extractError(err, 'Failed to toggle room') });
              }
            }}
            onDeleteRoom={async (id: string) => {
              try {
                await deleteAdminRoomApi(id);
                setBanner({ type: 'success', text: 'Room deleted.' });
                await loadTabData('rooms');
              } catch (err) {
                setBanner({ type: 'error', text: extractError(err, 'Failed to delete room') });
              }
            }}
          />
        )}

        {activeTab === 'matches' && (
          <AdminMatchesTab
            matches={matches}
            statusFilter={matchStatusFilter}
            onFilterChange={(status) => setMatchStatusFilter(status)}
            onInspectMatch={(id) => getAdminMatchDetailApi(id)}
            onRefresh={() => void loadTabData('matches')}
            onCancelMatch={async (id) => {
              try {
                await cancelAdminMatchApi(id);
                setBanner({ type: 'success', text: 'Match cancelled.' });
                await loadTabData('matches');
              } catch (err) {
                setBanner({ type: 'error', text: extractError(err, 'Failed to cancel match') });
              }
            }}
          />
        )}

        {activeTab === 'players' && (
          <AdminPlayersTab
            players={players}
            search={playerSearch}
            typeFilter={playerTypeFilter}
            onSearchChange={setPlayerSearch}
            onTypeChange={setPlayerTypeFilter}
            onInspectPlayer={(id) => getAdminPlayerDetailApi(id)}
            onAdjustWallet={async (playerId: string, payload: AdminWalletAdjustRequest) => {
              try {
                await adjustAdminPlayerWalletApi(playerId, payload);
                setBanner({ type: 'success', text: 'Player wallet updated.' });
                await loadTabData('players');
              } catch (err) {
                setBanner({ type: 'error', text: extractError(err, 'Failed to adjust wallet') });
              }
            }}
          />
        )}

        {activeTab === 'settlements' && <AdminSettlementsTab settlements={settlements} />}

        {activeTab === 'board' && (
          <AdminBoardTab
            boardConfig={boardConfig}
            onSaveBoard={async (payload) => {
              try {
                const updated = await updateAdminBoardConfigApi(payload);
                setBoardConfig(updated);
                setBanner({ type: 'success', text: 'Board configuration saved to MongoDB.' });
              } catch (err) {
                setBanner({ type: 'error', text: extractError(err, 'Failed to save board config') });
              }
            }}
          />
        )}
      </main>
    </div>
  );
};
