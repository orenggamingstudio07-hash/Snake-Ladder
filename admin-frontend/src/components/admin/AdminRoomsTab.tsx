import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Power, X, Sparkles } from 'lucide-react';
import type { AdminRoomRequest, GameRoom } from '../../types/admin';
import { formatRupees } from '../../utils/formatters';

interface AdminRoomsTabProps {
  rooms: GameRoom[];
  onCreateRoom: (payload: AdminRoomRequest) => Promise<void>;
  onUpdateRoom: (id: string, payload: AdminRoomRequest) => Promise<void>;
  onToggleRoom: (id: string) => Promise<void>;
  onDeleteRoom: (id: string) => Promise<void>;
}

const DEFAULT_COMMISSION_RATE = 0.05;

const emptyForm: AdminRoomRequest = {
  name: '',
  roomCode: '',
  entryFee: 50,
  maxPlayers: 2,
  secondPrizePercent: 0,
  enabled: true,
};

export const AdminRoomsTab: React.FC<AdminRoomsTabProps> = ({
  rooms,
  onCreateRoom,
  onUpdateRoom,
  onToggleRoom,
  onDeleteRoom,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<GameRoom | null>(null);
  const [form, setForm] = useState<AdminRoomRequest>(emptyForm);
  const [customWinUpTo, setCustomWinUpTo] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const activeCount = rooms.filter((r) => r.enabled).length;
  const maxWin = rooms.reduce((max, r) => Math.max(max, Number(r.winUpTo) || 0), 0);
  const avgFee =
    rooms.length > 0
      ? rooms.reduce((sum, r) => sum + (Number(r.entryFee) || 0), 0) / rooms.length
      : 0;

  const computedPool = Number(((Number(form.entryFee) || 0) * (Number(form.maxPlayers) || 2)).toFixed(2));
  const computedCommission = Number((computedPool * DEFAULT_COMMISSION_RATE).toFixed(2));
  const computedWinUpTo = Number((computedPool - computedCommission).toFixed(2));

  const openCreate = () => {
    setEditingRoom(null);
    setForm(emptyForm);
    setCustomWinUpTo(false);
    setModalOpen(true);
  };

  const openEdit = (room: GameRoom) => {
    setEditingRoom(room);
    setForm({
      name: room.name,
      roomCode: room.roomCode,
      entryFee: Number(room.entryFee),
      maxPlayers: room.maxPlayers,
      winUpTo: Number(room.winUpTo),
      secondPrizePercent: Number(room.secondPrizePercent || 0),
      enabled: room.enabled,
    });
    // Default to auto-recalculating Win Up To from Entry Fee & Players so edits never leave stale payouts
    setCustomWinUpTo(false);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: AdminRoomRequest = {
        ...form,
        secondPrizePercent: form.maxPlayers >= 3 ? Number(form.secondPrizePercent || 0) : 0,
        winUpTo: customWinUpTo ? Number(form.winUpTo ?? computedWinUpTo) : computedWinUpTo,
      };
      if (editingRoom) {
        await onUpdateRoom(editingRoom.id, payload);
      } else {
        await onCreateRoom(payload);
      }
      setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Game Rooms & Betting Tables</h2>
          <p className="text-xs text-slate-400">
            Configure entry fees, seats, commission breakdown, and auto-calculated prize pools.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Room
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
          <p className="text-slate-400">Total Rooms</p>
          <p className="text-base font-bold text-white mt-0.5">{rooms.length}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
          <p className="text-slate-400">Active Tables</p>
          <p className="text-base font-bold text-emerald-400 mt-0.5">{activeCount}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
          <p className="text-slate-400">Avg Entry Fee</p>
          <p className="text-base font-bold text-amber-300 mt-0.5">{formatRupees(avgFee)}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
          <p className="text-slate-400">Highest Win Up To</p>
          <p className="text-base font-bold text-sky-400 mt-0.5">{formatRupees(maxWin)}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
            <tr>
              <th className="px-4 py-3">Room</th>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Entry Fee</th>
              <th className="px-4 py-3">Seats</th>
              <th className="px-4 py-3">Total Pool</th>
              <th className="px-4 py-3">Commission</th>
              <th className="px-4 py-3">Win Up To</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80 tabular-nums">
            {rooms.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                  No rooms configured.
                </td>
              </tr>
            ) : (
              rooms.map((room) => {
                const expectedWin = Number(
                  (Number(room.totalPool) - Number(room.commissionAmount || 0)).toFixed(2)
                );
                const hasMismatch = Math.abs(Number(room.winUpTo) - expectedWin) > 0.05;
                return (
                  <tr key={room.id} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{room.name}</p>
                      <p className="text-[10px] font-mono text-slate-500">
                        {room.id.slice(0, 8)}...
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-300">{room.roomCode}</td>
                    <td className="px-4 py-3 font-semibold text-slate-200">
                      {formatRupees(room.entryFee)}
                    </td>
                    <td className="px-4 py-3 text-slate-300">{room.maxPlayers} Players</td>
                    <td className="px-4 py-3 text-slate-300">{formatRupees(room.totalPool)}</td>
                    <td className="px-4 py-3 text-amber-300">
                      {formatRupees(room.commissionAmount)}{' '}
                      <span className="text-[10px] text-slate-500">
                        ({(Number(room.commissionRate || 0.05) * 100).toFixed(0)}%)
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-emerald-400">
                        {formatRupees(room.winUpTo)}
                      </span>
                      {hasMismatch && (
                        <span
                          title={`Expected ${formatRupees(expectedWin)} — click Edit & Save to sync`}
                          className="ml-1.5 inline-block px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold"
                        >
                          CUSTOM
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          room.enabled
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-slate-700/60 text-slate-400'
                        }`}
                      >
                        {room.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void onToggleRoom(room.id)}
                          title={room.enabled ? 'Disable room' : 'Enable room'}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(room)}
                          title="Edit room"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete room "${room.name}"?`)) {
                              void onDeleteRoom(room.id);
                            }
                          }}
                          title="Delete room"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950 text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white">
                {editingRoom ? `Edit Room: ${editingRoom.name}` : 'Create New Room'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Room Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Royal VIP"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Room Code</label>
                <input
                  required
                  value={form.roomCode}
                  onChange={(e) => setForm({ ...form, roomCode: e.target.value.toUpperCase() })}
                  placeholder="e.g. ROYAL_VIP"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Entry Fee (₹)</label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.entryFee}
                    onChange={(e) => {
                      const nextFee = Number(e.target.value);
                      setForm((prev) => ({
                        ...prev,
                        entryFee: nextFee,
                        winUpTo: customWinUpTo
                          ? prev.winUpTo
                          : Number(
                              (nextFee * prev.maxPlayers * (1 - DEFAULT_COMMISSION_RATE)).toFixed(2)
                            ),
                      }));
                    }}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Max Players</label>
                  <select
                    value={form.maxPlayers}
                    onChange={(e) => {
                      const nextPlayers = Number(e.target.value);
                      setForm((prev) => ({
                        ...prev,
                        maxPlayers: nextPlayers,
                        winUpTo: customWinUpTo
                          ? prev.winUpTo
                          : Number(
                              (prev.entryFee * nextPlayers * (1 - DEFAULT_COMMISSION_RATE)).toFixed(2)
                            ),
                      }));
                    }}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
                  >
                    <option value={2}>2 Players</option>
                    <option value={3}>3 Players</option>
                    <option value={4}>4 Players</option>
                  </select>
                </div>
              </div>

              {/* Direct Editable Win Up To (₹) + Auto Reset */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-semibold">Win Up To (₹)</label>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomWinUpTo(false);
                      setForm((prev) => ({ ...prev, winUpTo: computedWinUpTo }));
                    }}
                    className="text-[11px] font-semibold text-amber-400 hover:text-amber-300"
                  >
                    Use Auto ({formatRupees(computedWinUpTo)})
                  </button>
                </div>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={customWinUpTo ? (form.winUpTo ?? computedWinUpTo) : computedWinUpTo}
                  onChange={(e) => {
                    setCustomWinUpTo(true);
                    setForm((prev) => ({ ...prev, winUpTo: Number(e.target.value) }));
                  }}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-emerald-300 font-semibold"
                />
              </div>

              {form.maxPlayers >= 3 && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-300 font-semibold">2nd Place Split (%)</label>
                    <span className="text-[11px] text-slate-400">0% = Winner takes all</span>
                  </div>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    step="5"
                    value={form.secondPrizePercent ?? 0}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        secondPrizePercent: Math.max(0, Math.min(50, Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
                  />
                </div>
              )}

              {/* Live Pool & Payout Breakdown */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-1.5 tabular-nums">
                <div className="flex items-center justify-between text-slate-400">
                  <span>Total Pool ({form.maxPlayers} × {formatRupees(form.entryFee)})</span>
                  <span className="font-semibold text-white">{formatRupees(computedPool)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Platform Commission (5%)</span>
                  <span className="font-semibold text-amber-300">-{formatRupees(computedCommission)}</span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-800 pt-1.5">
                  <span className="font-semibold text-emerald-300 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    {customWinUpTo ? 'Custom Win Up To' : 'Auto Win Up To'}
                  </span>
                  <span className="font-bold text-emerald-400">
                    {formatRupees(customWinUpTo ? (form.winUpTo ?? computedWinUpTo) : computedWinUpTo)}
                  </span>
                </div>
              </div>

              <label className="flex items-center gap-2 text-slate-200 pt-1">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                  className="rounded border-slate-600"
                />
                Room Enabled
              </label>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingRoom ? 'Save Changes' : 'Create Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
