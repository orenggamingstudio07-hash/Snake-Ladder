import React, { useState } from 'react';
import { Download, Search } from 'lucide-react';
import type { AdminSettlementDto } from '../../types/admin';
import { formatRupees } from '../../utils/formatters';

interface AdminSettlementsTabProps {
  settlements: AdminSettlementDto[];
}

export const AdminSettlementsTab: React.FC<AdminSettlementsTabProps> = ({ settlements }) => {
  const [search, setSearch] = useState('');
  const q = search.trim().toLowerCase();
  const filtered = q
    ? settlements.filter(
        (s) =>
          s.roundId.toLowerCase().includes(q) ||
          (s.winnerName || '').toLowerCase().includes(q)
      )
    : settlements;

  const totalCommission = filtered.reduce((sum, s) => sum + (Number(s.commissionAmount) || 0), 0);
  const totalPrizes = filtered.reduce((sum, s) => sum + (Number(s.prizeAmount) || 0), 0);
  const avgPrize = filtered.length > 0 ? totalPrizes / filtered.length : 0;

  const exportCsv = () => {
    const header = 'RoundID,Winner,PrizeAmount,CommissionAmount,Status,CreatedAt\n';
    const rows = filtered
      .map(
        (s) =>
          `"${s.roundId}","${(s.winnerName || '').replace(/"/g, '""')}",${s.prizeAmount},${s.commissionAmount},${s.status},"${s.createdAt || ''}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `snakeladder-settlements-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Settlements & Revenue Ledger</h2>
          <p className="text-xs text-slate-400">
            Completed match payouts, platform commission history, and CSV accounting export.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter Round ID or winner..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder:text-slate-500"
            />
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Totals Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs tabular-nums">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
          <span className="text-slate-400">Total Prizes Paid ({filtered.length} rounds)</span>
          <p className="text-base font-bold text-emerald-400 mt-0.5">{formatRupees(totalPrizes)}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
          <span className="text-slate-400">Platform Commission</span>
          <p className="text-base font-bold text-amber-400 mt-0.5">{formatRupees(totalCommission)}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
          <span className="text-slate-400">Average Prize Payout</span>
          <p className="text-base font-bold text-sky-400 mt-0.5">{formatRupees(avgPrize)}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
            <tr>
              <th className="px-4 py-3">Round</th>
              <th className="px-4 py-3">Winner</th>
              <th className="px-4 py-3">Prize Paid</th>
              <th className="px-4 py-3">Commission</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80 tabular-nums">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No settlements recorded yet.
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-mono font-bold text-white">{s.roundId}</td>
                  <td className="px-4 py-3 text-slate-200">{s.winnerName}</td>
                  <td className="px-4 py-3 font-semibold text-emerald-400">
                    {formatRupees(s.prizeAmount)}
                  </td>
                  <td className="px-4 py-3 text-amber-300">{formatRupees(s.commissionAmount)}</td>
                  <td className="px-4 py-3">
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/15 text-emerald-400">
                      {s.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-400">
                    {s.createdAt ? new Date(s.createdAt).toLocaleString() : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
