import React from 'react';
import type { MatchPlayerDto } from '../../types';
import DiceRoller, { type DiceFace } from './DiceRoller';
import { getWoodPalette } from './woodPawnPalettes';
import { GAME_ASSETS } from '../../assets';

const MALE_AVATARS = [GAME_ASSETS.avatars.avatar1, GAME_ASSETS.avatars.avatar3];

const getMaleFallbackAvatar = (seed: string, index: number): string => {
  let hash = index;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return MALE_AVATARS[Math.abs(hash) % MALE_AVATARS.length];
};

interface ReferencePlayerDashboardProps {
  players: MatchPlayerDto[];
  currentTurnPlayerId?: string;
  myPlayerId?: string;
  isRolling: boolean;
  optimisticRolling?: boolean;
  onRoll: () => void;
  displayedRoll: number | null;
  diceRollNumber?: number;
  onRollDone?: () => void;
  turnTimerSeconds?: number;
  maxTurnSeconds?: number;
  lastMoveMessage?: string | null;
  lastMoveEventType?: 'NORMAL' | 'SNAKE' | 'LADDER' | 'WIN' | null;
  lastRollByPlayer?: Record<string, number>;
  autoRollsRemaining?: number;
  winnerName?: string | null;
  className?: string;
}

const MINI_DIE_PIPS: Record<number, Array<[number, number]>> = {
  1: [[7, 7]],
  2: [
    [4.4, 4.4],
    [9.6, 9.6],
  ],
  3: [
    [4.4, 4.4],
    [7, 7],
    [9.6, 9.6],
  ],
  4: [
    [4.4, 4.4],
    [9.6, 4.4],
    [4.4, 9.6],
    [9.6, 9.6],
  ],
  5: [
    [4.4, 4.4],
    [9.6, 4.4],
    [7, 7],
    [4.4, 9.6],
    [9.6, 9.6],
  ],
  6: [
    [4.4, 4],
    [9.6, 4],
    [4.4, 7],
    [9.6, 7],
    [4.4, 10],
    [9.6, 10],
  ],
};

/** Sculpted 3D carved wood mini die face integrated cleanly into the seat inlay. */
const MiniDieBadge: React.FC<{ value: number; uid: string }> = ({ value, uid }) => {
  const face = Math.min(6, Math.max(1, value));
  const pips = MINI_DIE_PIPS[face] || MINI_DIE_PIPS[1];
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '-');
  const gradId = `mini-die-${safeUid}-${face}`;

  return (
    <span className="inline-flex items-center gap-1" title={`Rolled ${face}`}>
      <svg width="14" height="15" viewBox="0 0 15 16" aria-hidden="true" className="shrink-0">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDF0BE" />
            <stop offset="50%" stopColor="#E1B25A" />
            <stop offset="100%" stopColor="#9C651D" />
          </linearGradient>
        </defs>
        {/* 3D Physical Wood Block Depth */}
        <rect
          x="1"
          y="2.4"
          width="13"
          height="12.6"
          rx="3"
          fill="#3E1904"
          stroke="#1C0801"
          strokeWidth="0.7"
        />
        {/* Sunlit Top Wooden Face */}
        <rect
          x="1"
          y="1"
          width="13"
          height="12.4"
          rx="2.8"
          fill={`url(#${gradId})`}
          stroke="#592507"
          strokeWidth="0.85"
        />
        {/* Top Bevel Sheen & Fine Grain */}
        <path d="M 3.5 1.8 H 11.5" stroke="#FFF9E0" strokeWidth="0.65" strokeLinecap="round" opacity="0.7" />
        <path d="M 2 7 Q 7.5 6.4 13 7.2" stroke="#9A621B" strokeWidth="0.45" fill="none" opacity="0.35" />
        {/* Deep Recessed Pip Cavities */}
        {pips.map(([cx, cy], i) => {
          const px = cx + 0.5;
          const py = cy + 0.2;
          const r = face === 1 ? 1.8 : 1.12;
          return (
            <g key={i}>
              <circle cx={px} cy={py + 0.35} r={r} fill="rgba(255,244,200,0.45)" />
              <circle cx={px} cy={py} r={r} fill="#1B0801" />
            </g>
          );
        })}
      </svg>
      <span className="text-[10.5px] font-bold text-[#FDE68A] tabular-nums leading-none">
        {face}
      </span>
    </span>
  );
};

/** 3D Metallic Gold & Ruby Crown Icon for Square 100 finishers. */
const CrownMicroIcon: React.FC<{ uid: string }> = ({ uid }) => {
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '-');
  const crownGradId = `crown-gold-${safeUid}`;
  return (
    <svg width="14" height="12" viewBox="0 0 18 15" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={crownGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="45%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>
      {/* Crown Spires */}
      <path
        d="M2.2 11.2 L1.4 4.2 L5.8 7.4 L9 2.4 L12.2 7.4 L16.6 4.2 L15.8 11.2 Z"
        fill={`url(#${crownGradId})`}
        stroke="#592507"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      {/* Velvet Base Band */}
      <rect x="2" y="11" width="14" height="2.6" rx="1" fill="#7F1D1D" stroke="#451A03" strokeWidth="0.7" />
      <line x1="3" y1="11.6" x2="15" y2="11.6" stroke="#FDE68A" strokeWidth="0.6" opacity="0.7" />
      {/* Gold Spire Pearls */}
      <circle cx="1.4" cy="3.8" r="1.15" fill="#FEF08A" stroke="#78350F" strokeWidth="0.5" />
      <circle cx="9" cy="2" r="1.3" fill="#FEF08A" stroke="#78350F" strokeWidth="0.5" />
      <circle cx="16.6" cy="3.8" r="1.15" fill="#FEF08A" stroke="#78350F" strokeWidth="0.5" />
      {/* Faceted Center Ruby */}
      <circle cx="9" cy="8.4" r="1.35" fill="#EF4444" stroke="#FEF9C3" strokeWidth="0.45" />
    </svg>
  );
};

const sanitizePlayerName = (name?: string | null, fallback = 'Player'): string => {
  if (!name) return fallback;
  const cleaned = name
    .replace(/^computer\s+/i, '')
    .replace(/\s*\[bot\]/i, '')
    .replace(/\s+bot$/i, '')
    .trim();
  if (/^(computer|bot)$/i.test(cleaned)) {
    return fallback;
  }
  return cleaned || fallback;
};

/**
 * Handcrafted Tabletop Player & Dice Control Dock:
 * - Clean split turn banner (live turn badge + secondary last-move event feed, zero emojis/bullet clutter)
 * - Sculpted mahogany dock with recessed player seat plaques, pawn coin medallions,
 *   active turn countdown badge, and custom vector mini-die roll chips
 * - Sunken leather-and-wood dice bowl housing the true 3D wooden cube + integrated tactile ROLL action cap
 */
export const ReferencePlayerDashboard: React.FC<ReferencePlayerDashboardProps> = ({
  players,
  currentTurnPlayerId,
  myPlayerId,
  isRolling,
  optimisticRolling = false,
  onRoll,
  displayedRoll,
  diceRollNumber = 1,
  onRollDone = () => {},
  turnTimerSeconds = 15,
  maxTurnSeconds = 15,
  lastMoveMessage,
  lastMoveEventType,
  lastRollByPlayer = {},
  autoRollsRemaining = 3,
  winnerName,
  className = '',
}) => {
  const timerPct = Math.max(
    0,
    Math.min(100, (turnTimerSeconds / Math.max(1, maxTurnSeconds)) * 100)
  );
  const activeIndex = players.findIndex(
    (p) => p.playerId === currentTurnPlayerId || p.id === currentTurnPlayerId
  );
  const safeActiveIndex = activeIndex >= 0 ? activeIndex : 0;
  const activePlayer = players[safeActiveIndex] || players[0];
  const activePlayerName = sanitizePlayerName(
    activePlayer?.displayName || activePlayer?.username,
    `Player ${safeActiveIndex + 1}`
  );

  const isMyTurn = myPlayerId
    ? currentTurnPlayerId === myPlayerId ||
      players.find((p) => p.playerId === myPlayerId || p.id === myPlayerId)?.playerId === currentTurnPlayerId
    : safeActiveIndex === 0;

  const canRoll = !winnerName && isMyTurn && !isRolling;

  const turnBadgeText = winnerName
    ? `${sanitizePlayerName(winnerName)} Wins`
    : isRolling
    ? isMyTurn
      ? 'Rolling'
      : `${activePlayerName} Rolling`
    : isMyTurn
    ? 'Your Turn'
    : `${activePlayerName}'s Turn`;

  const gridColsClass =
    players.length <= 2
      ? 'grid-cols-2'
      : players.length === 3
      ? 'grid-cols-3'
      : 'grid-cols-2';

  const statusHint =
    lastMoveMessage ||
    (winnerName
      ? 'Match complete'
      : canRoll
      ? 'Tap die or Roll'
      : isRolling
      ? 'Rolling die...'
      : `Waiting for ${activePlayerName}`);

  return (
    <div className={`w-full max-w-[600px] mx-auto select-none ${className}`}>
      {/* Single Unified Carved Hardwood Console (Header Strip + Player Seats + Dice Well) */}
      <div
        className="w-full rounded-2xl overflow-hidden border border-[#B4691E]/75 shadow-[0_10px_24px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,222,158,0.28)]"
        style={{
          background: 'linear-gradient(180deg, #622C0B 0%, #441C06 55%, #280F02 100%)',
        }}
      >
        {/* Integrated Console Top Status Band */}
        <div
          className="w-full px-3 py-1 flex items-center justify-between gap-2 border-b border-[#8A4714]/75"
          style={{
            background: 'linear-gradient(180deg, #2D1305 0%, #1C0A02 100%)',
          }}
        >
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                winnerName
                  ? 'bg-[#FBBF24]'
                  : isMyTurn
                  ? 'bg-[#34D399]'
                  : 'bg-[#F59E0B]'
              }`}
            />
            <span
              className={`text-[11px] font-display font-bold tracking-wide whitespace-nowrap ${
                winnerName
                  ? 'text-[#FDE047]'
                  : isMyTurn
                  ? 'text-[#6EE7B7]'
                  : 'text-[#FDE68A]'
              }`}
            >
              {turnBadgeText}
            </span>
            {!winnerName && (
              <span className="px-1.5 py-0.5 rounded bg-[#110601] border border-[#54260B] text-[10px] font-bold text-[#FBBF24] tabular-nums leading-none shrink-0">
                {turnTimerSeconds}s
              </span>
            )}
          </div>

          <span
            className={`flex-1 text-[10px] font-medium truncate text-right ${
              lastMoveMessage && lastMoveEventType === 'LADDER'
                ? 'text-[#86EFAC]'
                : lastMoveMessage && lastMoveEventType === 'SNAKE'
                ? 'text-[#FCA5A5]'
                : 'text-[#D6B484]/90'
            }`}
          >
            {statusHint}
          </span>
        </div>

        {/* Main Console Body: Player Seat Plaques + Sunken Dice Bowl */}
        <div className="w-full p-1.5 sm:p-2 flex items-stretch gap-2">
        {/* Left: Recessed Player Seat Plaques */}
        <div className={`flex-1 min-w-0 grid ${gridColsClass} gap-1.5`}>
          {players.slice(0, 4).map((p, idx) => {
            const isPlayerTurn =
              p.playerId === currentTurnPlayerId || p.id === currentTurnPlayerId;
            const isLocalUser = myPlayerId
              ? p.playerId === myPlayerId || p.id === myPlayerId
              : !(p.isBot ?? p.bot);
            const pName = sanitizePlayerName(
              p.displayName || p.username,
              `Player ${idx + 1}`
            );
            const pawnCfg = getWoodPalette(p.tokenColor);
            const posLabel =
              p.position >= 100
                ? '100'
                : p.position > 0
                ? `Sq ${p.position}`
                : 'Start';
            const lastRoll = lastRollByPlayer[p.playerId] ?? lastRollByPlayer[p.id];

            const ringRadius = 16;
            const ringCirc = 2 * Math.PI * ringRadius;
            const ringOffset = ringCirc * (1 - timerPct / 100);
            const activeRingColor = isLocalUser ? '#34D399' : '#FBBF24';

            const plaqueStyle = isPlayerTurn
              ? isLocalUser
                ? {
                    background:
                      'radial-gradient(ellipse 95% 90% at 24% 20%, #235D43 0%, #153A29 55%, #0B2016 100%)',
                  }
                : {
                    background:
                      'radial-gradient(ellipse 95% 90% at 24% 20%, #4E240B 0%, #2D1305 58%, #180902 100%)',
                  }
              : {
                  background: 'linear-gradient(180deg, #1E0C03 0%, #110601 100%)',
                };

            return (
              <div
                key={p.playerId || p.id || idx}
                style={plaqueStyle}
                className={`relative rounded-xl px-2.5 py-2 flex items-center gap-2.5 min-w-0 transition-all ${
                  isPlayerTurn
                    ? isLocalUser
                      ? 'border border-[#34D399]/80 shadow-[0_4px_14px_rgba(0,0,0,0.45),0_0_12px_rgba(16,185,129,0.22),inset_0_1px_0_rgba(167,243,208,0.28),inset_0_-2px_5px_rgba(0,0,0,0.6)]'
                      : 'border border-[#FBBF24]/85 shadow-[0_4px_14px_rgba(0,0,0,0.45),0_0_12px_rgba(245,158,11,0.2),inset_0_1px_0_rgba(253,230,138,0.25),inset_0_-2px_5px_rgba(0,0,0,0.6)]'
                    : 'border border-[#4D2209]/90 shadow-[inset_0_2px_6px_rgba(0,0,0,0.78),inset_0_-1px_0_rgba(255,222,158,0.06)]'
                }`}
              >
                {/* Sculpted Walnut Pawn Pedestal with Circular Turn Countdown Arc */}
                <div className="relative w-9 h-9 flex items-center justify-center shrink-0">
                  {isPlayerTurn && (
                    <svg
                      className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                      viewBox="0 0 36 36"
                      aria-hidden="true"
                    >
                      <circle
                        cx="18"
                        cy="18"
                        r={ringRadius}
                        fill="none"
                        stroke="rgba(0,0,0,0.5)"
                        strokeWidth="2.4"
                      />
                      <circle
                        cx="18"
                        cy="18"
                        r={ringRadius}
                        fill="none"
                        stroke={activeRingColor}
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeDasharray={ringCirc}
                        strokeDashoffset={ringOffset}
                        style={{ transition: 'stroke-dashoffset 0.5s linear' }}
                      />
                    </svg>
                  )}

                  <div
                    className="relative w-[32px] h-[32px] rounded-full flex items-center justify-center shadow-[inset_0_2px_4px_rgba(0,0,0,0.85),0_1px_2px_rgba(0,0,0,0.5)]"
                    style={{
                      background: 'radial-gradient(circle at 38% 28%, #472009 0%, #1E0B02 68%, #0E0401 100%)',
                      border: `2px solid ${pawnCfg.ring}`,
                    }}
                  >
                    <img
                      src={
                        p.avatarUrl && (p.avatarUrl.startsWith('http') || p.avatarUrl.startsWith('/') || p.avatarUrl.startsWith('data:'))
                          ? p.avatarUrl
                          : getMaleFallbackAvatar(p.playerId || p.username || pName, idx)
                      }
                      alt={pName}
                      className="w-full h-full object-cover rounded-full bg-[#1F0E05]"
                      onError={(e) => {
                        const fallback = getMaleFallbackAvatar(p.playerId || p.username || pName, idx);
                        if (e.currentTarget.src !== fallback) {
                          e.currentTarget.src = fallback;
                        }
                      }}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border border-[#1A0902] shadow-xs"
                      style={{ backgroundColor: pawnCfg.mid }}
                    />
                  </div>
                </div>

                {/* Seat Nameplate & Recessed Brass-Rimmed Status Inlay */}
                <div className="flex flex-col min-w-0 flex-1 gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[#FFF9EB] font-bold text-xs truncate leading-none">
                      {pName}
                    </span>
                    {isLocalUser && (
                      <span className="px-1.5 py-[2px] rounded bg-[#072B1C]/90 border border-[#34D399]/55 text-[8.5px] font-bold uppercase tracking-wider text-[#6EE7B7] leading-none shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                        You
                      </span>
                    )}
                    {isLocalUser && (
                      <span
                        title={`Auto-roll chances left: ${Math.max(0, autoRollsRemaining)}/3`}
                        className="inline-flex items-center gap-0.5 ml-auto shrink-0"
                      >
                        {[0, 1, 2].map((dotIdx) => (
                          <span
                            key={dotIdx}
                            className={`w-1.5 h-1.5 rounded-full ${
                              dotIdx < autoRollsRemaining
                                ? autoRollsRemaining === 1
                                  ? 'bg-[#EF4444]'
                                  : 'bg-[#FBBF24]'
                                : 'bg-white/15'
                            }`}
                          />
                        ))}
                      </span>
                    )}
                  </div>

                  <div
                    className="inline-flex items-center self-start gap-1.5 px-2 py-0.5 rounded-md border border-[#7C3F14]/75 shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.9),0_1px_0_rgba(255,224,165,0.1)] max-w-full"
                    style={{
                      background: 'linear-gradient(180deg, #160802 0%, #090301 100%)',
                    }}
                  >
                    <span className="inline-flex items-center gap-1 text-[#FDE68A] text-[10.5px] font-bold leading-none tabular-nums">
                      {p.position >= 100 && (
                        <CrownMicroIcon uid={`${p.playerId || p.id || idx}`} />
                      )}
                      {posLabel}
                    </span>
                    {lastRoll ? (
                      <>
                        <span className="w-[1px] h-2.5 bg-[#7C3F14]/80 shrink-0" />
                        <MiniDieBadge
                          value={lastRoll}
                          uid={`${p.playerId || p.id || idx}`}
                        />
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Integrated Sunken Dice Well & Action Cap */}
        <div className="shrink-0 flex flex-col items-center justify-between gap-1">
          <div
            className={`w-[64px] h-[54px] sm:w-[70px] sm:h-[58px] rounded-xl flex items-center justify-center transition-all ${
              canRoll
                ? 'bg-[#0C291B] border border-[#34D399] shadow-[inset_0_3px_8px_rgba(0,0,0,0.8),0_0_12px_rgba(16,185,129,0.28)] cursor-pointer'
                : 'bg-[#130601] border border-[#4E2309] shadow-[inset_0_3px_8px_rgba(0,0,0,0.85)] cursor-not-allowed'
            }`}
            title={canRoll ? 'Tap to Roll Dice' : `${activePlayerName}'s turn`}
          >
            <DiceRoller
              hasTurn={canRoll || isRolling}
              disabled={!canRoll}
              value={((displayedRoll as any) || 1) as 0 | DiceFace}
              diceRollNumber={diceRollNumber}
              optimisticRolling={optimisticRolling}
              onRollClick={onRoll}
              onRollDone={onRollDone}
              dieSize={42}
              rollTime={0.56}
              playDiceSound={true}
            />
          </div>

          <button
            type="button"
            disabled={!canRoll}
            onClick={canRoll ? onRoll : undefined}
            className={`w-full py-0.5 rounded-lg text-[10px] font-display font-black uppercase tracking-wider leading-tight transition-all ${
              canRoll
                ? 'bg-gradient-to-b from-[#22C55E] to-[#15803D] text-[#ECFDF5] border border-[#86EFAC]/70 shadow-[0_2px_6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.3)] hover:brightness-110 active:translate-y-[1px] cursor-pointer'
                : 'bg-[#1A0A03] text-[#D6B484]/75 border border-[#4D2209] cursor-default'
            }`}
          >
            {canRoll ? 'Roll' : isRolling ? 'Rolling' : 'Wait'}
          </button>
        </div>
        </div>
      </div>
    </div>
  );
};
