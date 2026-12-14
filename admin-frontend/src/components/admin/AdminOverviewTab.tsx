import React from 'react';
import {
  Users,
  Gamepad2,
  Coins,
  TrendingUp,
  Trophy,
  DoorOpen,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import type { AdminOverviewDto } from '../../types/admin';
import { formatRupees } from '../../utils/formatters';

interface AdminOverviewTabProps {
  overview: AdminOverviewDto | null;
  onSelectTab: (tab: 'overview' | 'pricing' | 'rooms' | 'matches' | 'players' | 'settlements' | 'board') => void;
}

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({ overview, onSelectTab }) => {
  if (!overview) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center text-slate-400">
        Loading overview metrics...
      </div>
    );
  }

  const completionRate =
    overview.totalMatches > 0
      ? ((overview.completedMatches / overview.totalMatches) * 100).toFixed(0)
      : '0';

  const kpis = [
    {
      label: 'Total Players',
      value: overview.totalPlayers.toLocaleString(),
      sub: `${overview.humanPlayers} Registered · ${overview.guestPlayers} Guests · ${overview.botPlayers} Bots`,
      icon: Users,
      accent: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
      tab: 'players' as const,
    },
    {
      label: 'Active Rooms',
      value: `${overview.activeRooms} / ${overview.totalRooms}`,
      sub: 'Configured betting tables',
      icon: DoorOpen,
      accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
      tab: 'rooms' as const,
    },
    {
      label: 'Total Matches',
      value: overview.totalMatches.toLocaleString(),
      sub: `${overview.completedMatches} Done (${completionRate}%) · ${overview.activeMatches} Live · ${overview.cancelledMatches} Cancelled`,
      icon: Gamepad2,
      accent: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
      tab: 'matches' as const,
    },
    {
      label: 'Total Pool Volume',
      value: formatRupees(overview.totalPoolVolume),
      sub: `Recent Mix: ${overview.onlineMatches ?? 0} Online · ${overview.botMatches ?? 0} Bot`,
      icon: Coins,
      accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
      tab: 'settlements' as const,
    },
    {
      label: 'Platform Commission',
      value: formatRupees(overview.totalCommissionEarned),
      sub: `Rate: ${(Number(overview.commissionRate || 0.05) * 100).toFixed(1)}%`,
      icon: TrendingUp,
      accent: 'text-amber-300 bg-amber-500/10 border-amber-500/20',
      tab: 'settlements' as const,
    },
    {
      label: 'Prizes Paid',
      value: formatRupees(overview.totalPrizesPaid),
      sub: `Player wallets: ${formatRupees(overview.totalWalletBalance)}`,
      icon: Trophy,
      accent: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
      tab: 'settlements' as const,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onSelectTab(kpi.tab)}
              className="text-left rounded-2xl border border-slate-800 bg-slate-900/80 hover:border-slate-700 hover:bg-slate-900 p-5 transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {kpi.label}
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-white tabular-nums">{kpi.value}</p>
                  <p className="mt-1 text-xs text-slate-400">{kpi.sub}</p>
                </div>
                <div className={`p-2.5 rounded-xl border ${kpi.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Gamotech Operator Integration Banner */}
      <div
        className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          overview.gamotechConfigured
            ? 'border-emerald-500/30 bg-emerald-950/30'
            : 'border-amber-500/30 bg-amber-950/30'
        }`}
      >
        <div className="flex items-center gap-3">
          {overview.gamotechConfigured ? (
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          )}
          <div>
            <p className="text-sm font-semibold text-white">
              Gamotech Operator S2S Wallet:{' '}
              <span className={overview.gamotechConfigured ? 'text-emerald-400' : 'text-amber-300'}>
                {overview.gamotechConfigured
                  ? 'Connected & Configured'
                  : 'Standalone Dev Mode (No INTERNAL_SERVICE_KEY)'}
              </span>
            </p>
            <p className="text-xs text-slate-400">
              Operations Endpoint:{' '}
              <code className="text-slate-300">{overview.gamotechOperationsUrl}</code>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSelectTab('board')}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 shrink-0"
        >
          Board & Settings
        </button>
      </div>

      {/* Room-wise Revenue Breakdown */}
      {overview.roomBreakdown && overview.roomBreakdown.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Room-wise Performance Breakdown</h3>
            <button
              type="button"
              onClick={() => onSelectTab('rooms')}
              className="text-xs font-semibold text-amber-400 hover:text-amber-300"
            >
              Manage Rooms
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-5 py-2.5">Room Name</th>
                  <th className="px-5 py-2.5">Completed Matches</th>
                  <th className="px-5 py-2.5">Total Pool Volume</th>
                  <th className="px-5 py-2.5 text-right">Est. Commission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {overview.roomBreakdown.map((rb) => (
                  <tr key={rb.roomName} className="hover:bg-slate-800/40">
                    <td className="px-5 py-2.5 font-semibold text-white">{rb.roomName}</td>
                    <td className="px-5 py-2.5 text-slate-300">{rb.matchesCount}</td>
                    <td className="px-5 py-2.5 text-emerald-400 font-semibold">
                      {formatRupees(rb.poolVolume)}
                    </td>
                    <td className="px-5 py-2.5 text-right text-amber-300 font-semibold">
                      {formatRupees(rb.commissionEarned)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Recent Matches</h3>
            <button
              type="button"
              onClick={() => onSelectTab('matches')}
              className="text-xs font-semibold text-amber-400 hover:text-amber-300"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-800/80">
            {overview.recentMatches.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500">No matches recorded yet.</p>
            ) : (
              overview.recentMatches.map((m) => (
                <div key={m.id} className="px-5 py-3 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-white">
                      {m.roundId} · <span className="text-slate-400">{m.roomName}</span>
                    </p>
                    <p className="text-slate-400 mt-0.5">
                      {m.humanPlayersCount} Human / {m.botPlayersCount} Bot · Pool{' '}
                      {formatRupees(m.totalPool)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        m.status === 'COMPLETED'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : m.status === 'IN_PROGRESS'
                            ? 'bg-sky-500/15 text-sky-400'
                            : m.status === 'CANCELLED'
                              ? 'bg-rose-500/15 text-rose-400'
                              : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {m.status}
                    </span>
                    {m.winnerName && (
                      <p className="text-[11px] text-slate-400 mt-0.5">Winner: {m.winnerName}</p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Recent Settlements</h3>
            <button
              type="button"
              onClick={() => onSelectTab('settlements')}
              className="text-xs font-semibold text-amber-400 hover:text-amber-300"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-800/80">
            {overview.recentSettlements.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500">No settlements recorded yet.</p>
            ) : (
              overview.recentSettlements.map((s) => (
                <div key={s.id} className="px-5 py-3 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-white">
                      {s.roundId} · <span className="text-slate-300">{s.winnerName}</span>
                    </p>
                    <p className="text-slate-400 mt-0.5">
                      Commission: {formatRupees(s.commissionAmount)}
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-bold text-emerald-400">+{formatRupees(s.prizeAmount)}</p>
                    <p className="text-[10px] text-slate-400 uppercase">{s.status}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
