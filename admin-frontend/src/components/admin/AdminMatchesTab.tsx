import React, { useEffect, useState } from 'react';
import { Eye, Ban, X, Search, RefreshCw } from 'lucide-react';
import type { AdminMatchDetailDto, AdminMatchSummaryDto } from '../../types/admin';
import { formatRupees } from '../../utils/formatters';

interface AdminMatchesTabProps {
  matches: AdminMatchSummaryDto[];
  statusFilter: string;
  onFilterChange: (status: string) => void;
  onInspectMatch: (id: string) => Promise<AdminMatchDetailDto>;
  onCancelMatch: (id: string) => Promise<void>;
  onRefresh?: () => void;
}

const STATUSES = ['ALL', 'IN_PROGRESS', 'WAITING', 'COMPLETED', 'CANCELLED'];

export const AdminMatchesTab: React.FC<AdminMatchesTabProps> = ({
  matches,
  statusFilter,
  onFilterChange,
  onInspectMatch,
  onCancelMatch,
  onRefresh,
}) => {
  const [detail, setDetail] = useState<AdminMatchDetailDto | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);

  useEffect(() => {
    if (!autoRefresh || !onRefresh) return;
    const timer = window.setInterval(() => {
      onRefresh();
    }, 10000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, onRefresh]);

  const handleInspect = async (id: string) => {
    setLoadingDetail(true);
    try {
      const data = await onInspectMatch(id);
      setDetail(data);
    } finally {
      setLoadingDetail(false);
    }
  };

  const q = searchText.trim().toLowerCase();
  const filteredMatches = q
    ? matches.filter(
        (m) =>
          m.roundId.toLowerCase().includes(q) ||
          (m.roomName || '').toLowerCase().includes(q) ||
          (m.winnerName || '').toLowerCase().includes(q)
      )
    : matches;

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Matches & Live Audit</h2>
          <p className="text-xs text-slate-400">
            Search rounds, monitor Online vs Bot tables, inspect dice events, and cancel stuck matches.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search Round ID, room, winner..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder:text-slate-500"
            />
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                autoRefresh
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-900 border-slate-800 text-slate-300'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${autoRefresh ? 'animate-spin' : ''}`} />
              {autoRefresh ? 'Live 10s On' : 'Live 10s Off'}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onFilterChange(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              statusFilter === s
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
            <tr>
              <th className="px-4 py-3">Round</th>
              <th className="px-4 py-3">Room / Mode</th>
              <th className="px-4 py-3">Seats</th>
              <th className="px-4 py-3">Fee / Pool</th>
              <th className="px-4 py-3">Winner</th>
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80 tabular-nums">
            {filteredMatches.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                  No matches found.
                </td>
              </tr>
            ) : (
              filteredMatches.map((m) => {
                const isOnline = m.humanPlayersCount > 1;
                return (
                  <tr key={m.id} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono font-bold text-white">{m.roundId}</td>
                    <td className="px-4 py-3">
                      <span className="text-slate-200 font-semibold">{m.roomName}</span>
                      <span
                        className={`ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          isOnline
                            ? 'bg-sky-500/15 text-sky-300'
                            : 'bg-violet-500/15 text-violet-300'
                        }`}
                      >
                        {isOnline ? 'Online' : 'Bot'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      {m.humanPlayersCount}H / {m.botPlayersCount}B
                    </td>
                    <td className="px-4 py-3 text-slate-200">
                      {formatRupees(m.entryFee)} /{' '}
                      <span className="text-emerald-400">{formatRupees(m.totalPool)}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-300">{m.winnerName || '—'}</td>
                    <td className="px-4 py-3 text-slate-400 text-[11px]">
                      {m.completedAt
                        ? new Date(m.completedAt).toLocaleString()
                        : m.createdAt
                          ? new Date(m.createdAt).toLocaleString()
                          : '—'}
                    </td>
                    <td className="px-4 py-3">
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
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleInspect(m.id)}
                          disabled={loadingDetail}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 font-semibold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Inspect
                        </button>
                        {(m.status === 'IN_PROGRESS' || m.status === 'WAITING') && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Force cancel match ${m.roundId}?`)) {
                                void onCancelMatch(m.id);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-900 text-rose-300 font-semibold"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Match Detail Modal */}
      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white">
                  Match {detail.roundId} · {detail.roomName}
                </h3>
                <p className="text-xs text-slate-400">
                  ID: {detail.id} · Status: {detail.status} · Pool: {formatRupees(detail.totalPool)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Players ({detail.players.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {detail.players.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">
                        {p.displayName}{' '}
                        <span className="text-[10px] text-slate-400">
                          ({p.isBot || p.bot ? 'BOT' : 'HUMAN'})
                        </span>
                      </p>
                      <p className="text-slate-400">
                        Color: {p.tokenColor} · Turn #{p.turnOrder}
                      </p>
                    </div>
                    <span className="font-bold text-amber-400">Sq {p.position}</span>
                  </div>
                ))}
              </div>
            </div>

            {detail.settlement && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3 text-xs flex items-center justify-between">
                <div>
                  <p className="font-semibold text-emerald-300">
                    Winner: {detail.settlement.winnerName}
                  </p>
                  <p className="text-slate-400">
                    Commission: {formatRupees(detail.settlement.commissionAmount)}
                  </p>
                </div>
                <p className="text-sm font-bold text-emerald-400">
                  Prize: {formatRupees(detail.settlement.prizeAmount)}
                </p>
              </div>
            )}

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Event Log ({detail.events.length})
              </h4>
              <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-1.5 text-[11px] font-mono">
                {detail.events.length === 0 ? (
                  <p className="text-slate-500">No events recorded.</p>
                ) : (
                  detail.events.map((ev) => (
                    <div key={ev.id} className="text-slate-300 border-b border-slate-900 pb-1">
                      <span className="text-amber-400">#{ev.sequenceNumber}</span>{' '}
                      <span className="text-sky-400">[{ev.eventType}]</span> {ev.payloadJson}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
