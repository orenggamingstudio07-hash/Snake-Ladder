import React, { useEffect, useState } from 'react';
import {
  BadgeIndianRupee,
  Calculator,
  Check,
  RefreshCw,
  Sparkles,
  Users,
} from 'lucide-react';
import type { AdminRoomRequest, GameRoom } from '../../types/admin';
import { formatRupees } from '../../utils/formatters';

interface AdminPricingTabProps {
  rooms: GameRoom[];
  commissionRate: number;
  onSaveRoomPricing: (id: string, payload: AdminRoomRequest) => Promise<void>;
  onSaveCommission: (rate: number, recalculateRooms: boolean) => Promise<void>;
  onSyncAllPayouts: () => Promise<void>;
}

interface RoomDraft {
  entryFee: number;
  maxPlayers: number;
  winUpTo: number;
  customWin: boolean;
  enabled: boolean;
}

const FEE_PRESETS = [10, 20, 50, 100, 200, 500, 1000];

export const AdminPricingTab: React.FC<AdminPricingTabProps> = ({
  rooms,
  commissionRate,
  onSaveRoomPricing,
  onSaveCommission,
  onSyncAllPayouts,
}) => {
  const [commissionPct, setCommissionPct] = useState<number>(
    Number((commissionRate * 100).toFixed(2))
  );
  const [recalcOnSave, setRecalcOnSave] = useState(true);
  const [savingCommission, setSavingCommission] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [savingRoomId, setSavingRoomId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, RoomDraft>>({});

  useEffect(() => {
    setCommissionPct(Number((commissionRate * 100).toFixed(2)));
  }, [commissionRate]);

  useEffect(() => {
    const next: Record<string, RoomDraft> = {};
    for (const r of rooms) {
      const fee = Number(r.entryFee) || 0;
      const players = Number(r.maxPlayers) || 2;
      const autoWin = Number((fee * players * (1 - commissionRate)).toFixed(2));
      const storedWin = Number(r.winUpTo) || 0;
      next[r.id] = {
        entryFee: fee,
        maxPlayers: players,
        winUpTo: storedWin,
        customWin: Math.abs(storedWin - autoWin) > 0.05,
        enabled: r.enabled,
      };
    }
    setDrafts(next);
  }, [rooms, commissionRate]);

  const effectiveRate = Math.max(0, Math.min(0.5, (Number(commissionPct) || 0) / 100));

  const updateDraft = (roomId: string, updater: (prev: RoomDraft) => RoomDraft) => {
    setDrafts((prev) => {
      const current = prev[roomId];
      if (!current) return prev;
      return { ...prev, [roomId]: updater(current) };
    });
  };

  const handleCommissionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCommission(true);
    try {
      await onSaveCommission(effectiveRate, recalcOnSave);
    } finally {
      setSavingCommission(false);
    }
  };

  const handleSaveRoom = async (room: GameRoom, draft: RoomDraft) => {
    setSavingRoomId(room.id);
    try {
      const autoWin = Number(
        (draft.entryFee * draft.maxPlayers * (1 - commissionRate)).toFixed(2)
      );
      await onSaveRoomPricing(room.id, {
        name: room.name,
        roomCode: room.roomCode,
        entryFee: Number(draft.entryFee) || 0,
        maxPlayers: Number(draft.maxPlayers) || 2,
        winUpTo: draft.customWin ? Number(draft.winUpTo) || 0 : autoWin,
        enabled: draft.enabled,
      });
    } finally {
      setSavingRoomId(null);
    }
  };

  const minFee = rooms.length > 0 ? Math.min(...rooms.map((r) => Number(r.entryFee) || 0)) : 0;
  const maxFee = rooms.length > 0 ? Math.max(...rooms.map((r) => Number(r.entryFee) || 0)) : 0;
  const minWin = rooms.length > 0 ? Math.min(...rooms.map((r) => Number(r.winUpTo) || 0)) : 0;
  const maxWin = rooms.length > 0 ? Math.max(...rooms.map((r) => Number(r.winUpTo) || 0)) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <BadgeIndianRupee className="w-5 h-5 text-amber-400" />
            Entry Fee & Win Amount Manager
          </h2>
          <p className="text-xs text-slate-400">
            Configure table entry fees, seat counts, platform commission %, and winner payout amounts in one place.
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            setSyncingAll(true);
            try {
              await onSyncAllPayouts();
            } finally {
              setSyncingAll(false);
            }
          }}
          disabled={syncingAll}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-amber-300 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncingAll ? 'animate-spin' : ''}`} />
          {syncingAll ? 'Syncing...' : 'Sync All Auto Win Amounts'}
        </button>
      </div>

      {/* Global Commission & Range Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <form
          onSubmit={handleCommissionSubmit}
          className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
        >
          <div className="space-y-2 flex-1">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5 text-amber-400" />
              Global Platform Commission (%)
            </label>
            <div className="flex items-center gap-3">
              <div className="relative w-36">
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  value={commissionPct}
                  onChange={(e) => setCommissionPct(Number(e.target.value))}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 pr-8 text-sm font-bold text-amber-300"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">
                  %
                </span>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={recalcOnSave}
                  onChange={(e) => setRecalcOnSave(e.target.checked)}
                  className="rounded border-slate-600"
                />
                Recalculate all rooms&apos; Win Amount
              </label>
            </div>
          </div>
          <button
            type="submit"
            disabled={savingCommission}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shrink-0 disabled:opacity-50"
          >
            {savingCommission ? 'Saving...' : 'Save Commission %'}
          </button>
        </form>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 grid grid-cols-2 gap-3 text-xs tabular-nums">
          <div>
            <p className="text-slate-400">Entry Fee Range</p>
            <p className="text-sm font-bold text-white mt-1">
              {formatRupees(minFee)} – {formatRupees(maxFee)}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Win Amount Range</p>
            <p className="text-sm font-bold text-emerald-400 mt-1">
              {formatRupees(minWin)} – {formatRupees(maxWin)}
            </p>
          </div>
        </div>
      </div>

      {/* Per-Room Entry Fee & Win Amount Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
        {rooms.map((room) => {
          const draft = drafts[room.id];
          if (!draft) return null;

          const totalPool = Number((draft.entryFee * draft.maxPlayers).toFixed(2));
          const commAmt = Number((totalPool * commissionRate).toFixed(2));
          const autoWin = Number((totalPool - commAmt).toFixed(2));
          const displayedWin = draft.customWin ? draft.winUpTo : autoWin;
          const winnerProfit = Number((displayedWin - draft.entryFee).toFixed(2));
          const multiplier =
            draft.entryFee > 0 ? (displayedWin / draft.entryFee).toFixed(2) : '0.00';

          const isDirty =
            Math.abs(draft.entryFee - Number(room.entryFee)) > 0.001 ||
            draft.maxPlayers !== room.maxPlayers ||
            Math.abs(displayedWin - Number(room.winUpTo)) > 0.01 ||
            draft.enabled !== room.enabled;

          return (
            <div
              key={room.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5 flex flex-col justify-between space-y-4"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white">{room.name}</h3>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">
                      {room.roomCode}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {draft.maxPlayers} Players · {multiplier}× return
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateDraft(room.id, (d) => ({ ...d, enabled: !d.enabled }))
                  }
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                    draft.enabled
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                      : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  {draft.enabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              {/* Entry Fee Editor + Quick Chips */}
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-300">Entry Fee (₹)</label>
                  <span className="text-[11px] text-slate-400">
                    Current: {formatRupees(room.entryFee)}
                  </span>
                </div>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={draft.entryFee}
                  onChange={(e) => {
                    const nextFee = Math.max(0, Number(e.target.value));
                    updateDraft(room.id, (d) => ({
                      ...d,
                      entryFee: nextFee,
                      winUpTo: d.customWin
                        ? d.winUpTo
                        : Number((nextFee * d.maxPlayers * (1 - commissionRate)).toFixed(2)),
                    }));
                  }}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm font-bold text-white"
                />
                <div className="flex flex-wrap gap-1.5">
                  {FEE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        updateDraft(room.id, (d) => ({
                          ...d,
                          entryFee: preset,
                          winUpTo: d.customWin
                            ? d.winUpTo
                            : Number((preset * d.maxPlayers * (1 - commissionRate)).toFixed(2)),
                        }))
                      }
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border ${
                        draft.entryFee === preset
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      ₹{preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Players & Win Amount */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-sky-400" />
                    Players
                  </label>
                  <select
                    value={draft.maxPlayers}
                    onChange={(e) => {
                      const nextP = Number(e.target.value);
                      updateDraft(room.id, (d) => ({
                        ...d,
                        maxPlayers: nextP,
                        winUpTo: d.customWin
                          ? d.winUpTo
                          : Number((d.entryFee * nextP * (1 - commissionRate)).toFixed(2)),
                      }));
                    }}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white font-semibold"
                  >
                    <option value={2}>2 Players</option>
                    <option value={3}>3 Players</option>
                    <option value={4}>4 Players</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-300">Win Amount (₹)</label>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft(room.id, (d) => ({
                          ...d,
                          customWin: false,
                          winUpTo: autoWin,
                        }))
                      }
                      className="text-[10px] font-semibold text-amber-400 hover:text-amber-300"
                    >
                      Auto
                    </button>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={displayedWin}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value));
                      updateDraft(room.id, (d) => ({
                        ...d,
                        customWin: true,
                        winUpTo: val,
                      }));
                    }}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-emerald-300 font-bold"
                  />
                </div>
              </div>

              {/* Financial Breakdown */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-1 text-xs tabular-nums">
                <div className="flex justify-between text-slate-400">
                  <span>Total Pool</span>
                  <span className="text-white font-semibold">{formatRupees(totalPool)}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Commission ({(commissionRate * 100).toFixed(1)}%)</span>
                  <span className="text-amber-300 font-semibold">-{formatRupees(commAmt)}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Winner Net Profit</span>
                  <span
                    className={`font-semibold ${
                      winnerProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {winnerProfit >= 0
                      ? `+${formatRupees(winnerProfit)}`
                      : `-${formatRupees(Math.abs(winnerProfit))}`}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-800 pt-1.5 mt-1">
                  <span className="text-emerald-300 font-semibold flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Player Sees
                  </span>
                  <span className="text-emerald-400 font-bold">
                    Entry {formatRupees(draft.entryFee)} → Win {formatRupees(displayedWin)}
                  </span>
                </div>
              </div>

              {/* Save Action */}
              <button
                type="button"
                disabled={!isDirty || savingRoomId === room.id}
                onClick={() => void handleSaveRoom(room, draft)}
                className={`w-full py-2.5 rounded-xl font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors ${
                  isDirty
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    : 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Check className="w-4 h-4" />
                {savingRoomId === room.id
                  ? 'Saving...'
                  : isDirty
                    ? `Save ${room.name} Pricing`
                    : 'Saved in MongoDB'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
