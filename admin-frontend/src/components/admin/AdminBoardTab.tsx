import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Save, RotateCcw } from 'lucide-react';
import type { AdminBoardConfigDto } from '../../types/admin';

interface AdminBoardTabProps {
  boardConfig: AdminBoardConfigDto | null;
  onSaveBoard: (payload: AdminBoardConfigDto) => Promise<void>;
}

const CANONICAL_SNAKES: Record<string, number> = {
  '40': 17,
  '56': 25,
  '76': 53,
  '91': 11,
  '98': 58,
};

const CANONICAL_LADDERS: Record<string, number> = {
  '7': 14,
  '21': 80,
  '24': 36,
  '33': 55,
  '58': 77,
  '73': 87,
};

// Build boustrophedon 10x10 rows (row 9 = 100..91 down to row 0 = 1..10)
const buildBoardRows = (): number[][] => {
  const rows: number[][] = [];
  for (let row = 9; row >= 0; row--) {
    const start = row * 10 + 1;
    const nums = Array.from({ length: 10 }, (_, idx) => start + idx);
    if (row % 2 === 1) nums.reverse();
    rows.push(nums);
  }
  return rows;
};

const BOARD_ROWS = buildBoardRows();

export const AdminBoardTab: React.FC<AdminBoardTabProps> = ({ boardConfig, onSaveBoard }) => {
  const [snakes, setSnakes] = useState<Record<string, number>>({});
  const [ladders, setLadders] = useState<Record<string, number>>({});
  const [newSnakeFrom, setNewSnakeFrom] = useState('');
  const [newSnakeTo, setNewSnakeTo] = useState('');
  const [newLadderFrom, setNewLadderFrom] = useState('');
  const [newLadderTo, setNewLadderTo] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (boardConfig) {
      setSnakes(boardConfig.snakes || {});
      setLadders(boardConfig.ladders || {});
    }
  }, [boardConfig]);

  const addSnake = () => {
    const from = Number(newSnakeFrom);
    const to = Number(newSnakeTo);
    if (!Number.isInteger(from) || !Number.isInteger(to) || from <= to || from > 99 || to < 1) {
      return;
    }
    setSnakes((prev) => ({ ...prev, [String(from)]: to }));
    setNewSnakeFrom('');
    setNewSnakeTo('');
  };

  const addLadder = () => {
    const from = Number(newLadderFrom);
    const to = Number(newLadderTo);
    if (!Number.isInteger(from) || !Number.isInteger(to) || from >= to || from < 2 || to > 99) {
      return;
    }
    setLadders((prev) => ({ ...prev, [String(from)]: to }));
    setNewLadderFrom('');
    setNewLadderTo('');
  };

  const resetCanonical = () => {
    setSnakes({ ...CANONICAL_SNAKES });
    setLadders({ ...CANONICAL_LADDERS });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveBoard({
        version: boardConfig?.version || 1,
        snakes,
        ladders,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Board & Game Configuration</h2>
          <p className="text-xs text-slate-400">
            Manage Snake & Ladder square mappings with live 10×10 board preview.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetCanonical}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Classic
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Board to MongoDB'}
          </button>
        </div>
      </div>

      {/* Platform Config Summary */}
      {boardConfig && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
            <p className="text-slate-400 uppercase font-semibold">Board Version</p>
            <p className="text-lg font-bold text-white mt-1">v{boardConfig.version}</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
            <p className="text-slate-400 uppercase font-semibold">Platform Commission</p>
            <p className="text-lg font-bold text-amber-400 mt-1">
              {(Number(boardConfig.commissionRate || 0.05) * 100).toFixed(1)}%
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
            <p className="text-slate-400 uppercase font-semibold">Gamotech S2S Status</p>
            <p
              className={`text-lg font-bold mt-1 ${
                boardConfig.gamotechConfigured ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {boardConfig.gamotechConfigured ? 'Configured' : 'Dev Fallback'}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Snakes */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
          <h3 className="text-sm font-bold text-rose-400">
            Snakes ({Object.keys(snakes).length}) · Head → Tail
          </h3>
          <div className="space-y-2">
            {Object.entries(snakes)
              .sort((a, b) => Number(a[0]) - Number(b[0]))
              .map(([head, tail]) => (
                <div
                  key={head}
                  className="flex items-center justify-between rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs"
                >
                  <span className="font-mono text-white">
                    Sq <strong className="text-rose-400">{head}</strong> → Sq{' '}
                    <strong className="text-slate-300">{tail}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSnakes((prev) => {
                        const copy = { ...prev };
                        delete copy[head];
                        return copy;
                      })
                    }
                    className="text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
          </div>
          <div className="flex items-center gap-2 pt-2 text-xs">
            <input
              type="number"
              placeholder="Head (98)"
              value={newSnakeFrom}
              onChange={(e) => setNewSnakeFrom(e.target.value)}
              className="w-1/2 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
            />
            <input
              type="number"
              placeholder="Tail (58)"
              value={newSnakeTo}
              onChange={(e) => setNewSnakeTo(e.target.value)}
              className="w-1/2 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
            />
            <button
              type="button"
              onClick={addSnake}
              className="p-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Ladders */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
          <h3 className="text-sm font-bold text-emerald-400">
            Ladders ({Object.keys(ladders).length}) · Bottom → Top
          </h3>
          <div className="space-y-2">
            {Object.entries(ladders)
              .sort((a, b) => Number(a[0]) - Number(b[0]))
              .map(([bottom, top]) => (
                <div
                  key={bottom}
                  className="flex items-center justify-between rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs"
                >
                  <span className="font-mono text-white">
                    Sq <strong className="text-emerald-400">{bottom}</strong> → Sq{' '}
                    <strong className="text-slate-300">{top}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setLadders((prev) => {
                        const copy = { ...prev };
                        delete copy[bottom];
                        return copy;
                      })
                    }
                    className="text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
          </div>
          <div className="flex items-center gap-2 pt-2 text-xs">
            <input
              type="number"
              placeholder="Bottom (21)"
              value={newLadderFrom}
              onChange={(e) => setNewLadderFrom(e.target.value)}
              className="w-1/2 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
            />
            <input
              type="number"
              placeholder="Top (80)"
              value={newLadderTo}
              onChange={(e) => setNewLadderTo(e.target.value)}
              className="w-1/2 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
            />
            <button
              type="button"
              onClick={addLadder}
              className="p-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Visual 10x10 Board Preview */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">10×10 Board Map</h3>
            <div className="flex items-center gap-2 text-[10px]">
              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold">
                Snake
              </span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                Ladder
              </span>
            </div>
          </div>
          <div className="grid grid-cols-10 gap-1">
            {BOARD_ROWS.flat().map((sq) => {
              const snakeTo = snakes[String(sq)];
              const ladderTo = ladders[String(sq)];
              return (
                <div
                  key={sq}
                  title={
                    snakeTo
                      ? `Snake: ${sq} → ${snakeTo}`
                      : ladderTo
                        ? `Ladder: ${sq} → ${ladderTo}`
                        : `Square ${sq}`
                  }
                  className={`aspect-square rounded-md border flex flex-col items-center justify-center text-[9px] font-mono leading-tight ${
                    snakeTo
                      ? 'border-rose-500/50 bg-rose-950/60 text-rose-200 font-bold'
                      : ladderTo
                        ? 'border-emerald-500/50 bg-emerald-950/60 text-emerald-200 font-bold'
                        : sq === 100
                          ? 'border-amber-400/60 bg-amber-500/20 text-amber-300 font-bold'
                          : 'border-slate-800 bg-slate-950/70 text-slate-400'
                  }`}
                >
                  <span>{sq}</span>
                  {snakeTo && <span className="text-[7px] text-rose-400">↓{snakeTo}</span>}
                  {ladderTo && <span className="text-[7px] text-emerald-400">↑{ladderTo}</span>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
