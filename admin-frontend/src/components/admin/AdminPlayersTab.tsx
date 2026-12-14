import React, { useState } from 'react';
import { Search, Wallet, Eye, X } from 'lucide-react';
import type {
  AdminPlayerDetailDto,
  AdminPlayerDto,
  AdminWalletAdjustRequest,
} from '../../types/admin';
import { formatRupees } from '../../utils/formatters';

interface AdminPlayersTabProps {
  players: AdminPlayerDto[];
  search: string;
  typeFilter: string;
  onSearchChange: (value: string) => void;
  onTypeChange: (type: string) => void;
  onInspectPlayer: (playerId: string) => Promise<AdminPlayerDetailDto>;
  onAdjustWallet: (playerId: string, payload: AdminWalletAdjustRequest) => Promise<void>;
}

const TYPES = ['ALL', 'HUMAN', 'GUEST', 'BOT'];

export const AdminPlayersTab: React.FC<AdminPlayersTabProps> = ({
  players,
  search,
  typeFilter,
  onSearchChange,
  onTypeChange,
  onInspectPlayer,
  onAdjustWallet,
}) => {
  const [selectedPlayer, setSelectedPlayer] = useState<AdminPlayerDto | null>(null);
  const [txType, setTxType] = useState<'CREDIT' | 'DEBIT'>('CREDIT');
  const [amount, setAmount] = useState<number>(100);
  const [note, setNote] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const [detail, setDetail] = useState<AdminPlayerDetailDto | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const handleInspect = async (playerId: string) => {
    setLoadingDetail(true);
    try {
      const data = await onInspectPlayer(playerId);
      setDetail(data);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlayer) return;
    setSubmitting(true);
    try {
      await onAdjustWallet(selectedPlayer.id, { type: txType, amount, note });
      setSelectedPlayer(null);
      setNote('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Players & Wallets</h2>
          <p className="text-xs text-slate-400">
            Inspect player match history, wallet transaction ledger, win rates, and adjust balances.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search name, username, email..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder:text-slate-500"
            />
          </div>
          <div className="flex gap-1">
            {TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onTypeChange(t)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                  typeFilter === t
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-900 text-slate-300 border-slate-800'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
            <tr>
              <th className="px-4 py-3">Player</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Available</th>
              <th className="px-4 py-3">Reserved</th>
              <th className="px-4 py-3">Matches / Win Rate</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80 tabular-nums">
            {players.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  No matching players found.
                </td>
              </tr>
            ) : (
              players.map((p) => {
                const winRate =
                  p.matchesPlayed > 0
                    ? ((p.matchesWon / p.matchesPlayed) * 100).toFixed(0)
                    : '0';
                return (
                  <tr key={p.id} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{p.displayName || p.username}</p>
                      <p className="text-[11px] text-slate-400">
                        @{p.username} · {p.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          p.bot
                            ? 'bg-violet-500/15 text-violet-300'
                            : p.guest
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-400'
                        }`}
                      >
                        {p.bot ? 'BOT' : p.guest ? 'GUEST' : 'REGISTERED'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-400">
                      {formatRupees(p.availableBalance)}
                    </td>
                    <td className="px-4 py-3 text-slate-300">{formatRupees(p.reservedBalance)}</td>
                    <td className="px-4 py-3 text-slate-300">
                      {p.matchesPlayed} played ·{' '}
                      <span className="text-amber-400">
                        {p.matchesWon} won ({winRate}%)
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-[11px]">
                      {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleInspect(p.id)}
                          disabled={loadingDetail}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 font-semibold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Inspect
                        </button>
                        {!p.bot && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPlayer(p);
                              setTxType('CREDIT');
                              setAmount(100);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold"
                          >
                            <Wallet className="w-3.5 h-3.5" />
                            Adjust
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

      {/* Player Detail Modal */}
      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white">
                  {detail.player.displayName || detail.player.username}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    (@{detail.player.username})
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  ID: {detail.player.id} · Available:{' '}
                  <span className="text-emerald-400 font-semibold">
                    {formatRupees(detail.player.availableBalance)}
                  </span>{' '}
                  · {detail.player.matchesPlayed} played / {detail.player.matchesWon} won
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

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Match History ({detail.recentMatches.length})
                </h4>
                <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 divide-y divide-slate-800/70 text-xs">
                  {detail.recentMatches.length === 0 ? (
                    <p className="p-4 text-center text-slate-500">No completed matches.</p>
                  ) : (
                    detail.recentMatches.map((m) => (
                      <div key={m.matchId} className="px-3 py-2 flex items-center justify-between">
                        <div>
                          <p className="font-mono font-bold text-white">
                            {m.roundId} · <span className="text-slate-400">{m.roomName}</span>
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Bet {formatRupees(m.bet)} · {m.mode}
                          </p>
                        </div>
                        <div className="text-right tabular-nums">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                              m.result === 'won'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-rose-500/20 text-rose-400'
                            }`}
                          >
                            {m.result}
                          </span>
                          <p
                            className={`font-semibold mt-0.5 ${
                              m.profitLoss >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {m.profitLoss >= 0
                              ? `+${formatRupees(m.profitLoss)}`
                              : `-${formatRupees(Math.abs(m.profitLoss))}`}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Wallet Transactions ({detail.transactions.length})
                </h4>
                <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 divide-y divide-slate-800/70 text-xs">
                  {detail.transactions.length === 0 ? (
                    <p className="p-4 text-center text-slate-500">No local wallet transactions.</p>
                  ) : (
                    detail.transactions.map((tx) => (
                      <div key={tx.id} className="px-3 py-2 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-white">{tx.transactionType}</p>
                          <p className="text-[11px] text-slate-400 truncate max-w-[190px]">
                            {tx.referenceId || '—'}
                          </p>
                        </div>
                        <div className="text-right tabular-nums">
                          <p className="font-bold text-amber-300">{formatRupees(tx.amount)}</p>
                          <p className="text-[10px] text-slate-500">
                            {tx.createdAt ? new Date(tx.createdAt).toLocaleDateString() : ''}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Adjust Wallet Modal */}
      {selectedPlayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-white">
                  Adjust Wallet: {selectedPlayer.displayName || selectedPlayer.username}
                </h3>
                <p className="text-xs text-slate-400">
                  Current Available: {formatRupees(selectedPlayer.availableBalance)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlayer(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAdjust} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTxType('CREDIT')}
                  className={`py-2 rounded-xl font-bold border ${
                    txType === 'CREDIT'
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  + Credit
                </button>
                <button
                  type="button"
                  onClick={() => setTxType('DEBIT')}
                  className={`py-2 rounded-xl font-bold border ${
                    txType === 'DEBIT'
                      ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  - Debit
                </button>
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Amount (₹)</label>
                <input
                  required
                  type="number"
                  min="1"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Audit Note</label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Reason for adjustment..."
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedPlayer(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold disabled:opacity-50"
                >
                  {submitting ? 'Applying...' : `Confirm ${txType}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
