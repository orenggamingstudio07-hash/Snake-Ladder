import React from 'react';
import { motion } from 'motion/react';
import { Dices } from 'lucide-react';

interface DiceComponentProps {
  value: number | null;
  isRolling: boolean;
  isMyTurn: boolean;
  disabled?: boolean;
  onRoll: () => void;
  statusMessage?: string;
  turnPlayerName?: string;
  className?: string;
}

/**
 * Visual 3D Dice Face rendering traditional dots/pips (1 through 6)
 */
const DiceFace: React.FC<{ value: number | null; isRolling: boolean }> = ({
  value,
  isRolling,
}) => {
  // Coordinates for the standard 3x3 dice pip grid:
  // (1,1) top-left, (1,3) top-right, (2,2) center, (3,1) bottom-left, (3,3) bottom-right, etc.
  const pipMap: Record<number, Array<[number, number]>> = {
    1: [[2, 2]],
    2: [[1, 3], [3, 1]],
    3: [[1, 3], [2, 2], [3, 1]],
    4: [[1, 1], [1, 3], [3, 1], [3, 3]],
    5: [[1, 1], [1, 3], [2, 2], [3, 1], [3, 3]],
    6: [[1, 1], [1, 3], [2, 1], [2, 3], [3, 1], [3, 3]],
  };

  const pips = value && pipMap[value] ? pipMap[value] : [];

  return (
    <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-[#EAA03D] via-[#C8782E] to-[#7C350A] p-1.5 shadow-[0_6px_16px_rgba(0,0,0,0.6),inset_0_2px_4px_rgba(255,240,190,0.6),inset_0_-3px_4px_rgba(35,12,3,0.8)] border-2 border-[#5A2807] flex items-center justify-center">
      {/* Hand-Carved Hardwood Timber Inset */}
      <div className="w-full h-full rounded-xl bg-gradient-to-br from-[#A65618] via-[#7C350A] to-[#4A1A03] border border-[#EAA03D]/60 shadow-[inset_0_2px_4px_rgba(0,0,0,0.7)] grid grid-cols-3 grid-rows-3 p-1.5 gap-0.5 relative overflow-hidden">
        {/* Subtle wood grain fibers */}
        <div className="absolute inset-0 opacity-25 bg-[repeating-linear-gradient(45deg,#000_0px,#000_1px,transparent_1px,transparent_4px)] pointer-events-none" />
        {isRolling ? (
          <div className="col-span-3 row-span-3 flex items-center justify-center relative z-10">
            <Dices className="w-6 h-6 text-[#FDE68A] animate-spin" />
          </div>
        ) : pips.length > 0 ? (
          [1, 2, 3].map((row) =>
            [1, 2, 3].map((col) => {
              const hasPip = pips.some(([r, c]) => r === row && c === col);
              return (
                <div
                  key={`${row}-${col}`}
                  className="flex items-center justify-center w-full h-full relative z-10"
                >
                  {hasPip && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-gradient-to-br from-[#FFF0C2] via-[#F59E0B] to-[#78350F] shadow-[inset_0_1px_2px_rgba(0,0,0,0.95),0_1px_1px_rgba(255,235,175,0.4)] border border-[#2B0F03]"
                    />
                  )}
                </div>
              );
            })
          )
        ) : (
          <div className="col-span-3 row-span-3 flex items-center justify-center text-[#F9C44B] font-black text-2xl select-none relative z-10">
            ?
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Tactile Server-Authoritative Dice Component for Snake & Ladder
 * - Jungle wooden capsule layout
 * - Real 3D-styled dice with rolling animations
 * - Disabled states when not player's turn or rolling in progress
 */
export const DiceComponent: React.FC<DiceComponentProps> = ({
  value,
  isRolling,
  isMyTurn,
  disabled = false,
  onRoll,
  statusMessage,
  turnPlayerName,
  className = '',
}) => {
  const canRoll = isMyTurn && !isRolling && !disabled;

  return (
    <div
      className={`wood-panel-texture rounded-2xl p-2.5 sm:p-3 border-2 border-[#5A2807] shadow-xl flex items-center justify-between gap-3 ${className}`}
    >
      {/* Left: Turn Information & Action Message */}
      <div className="flex-1 min-w-0 pr-1">
        <div className="flex items-center gap-2 mb-1">
          <span
            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider ${
              isMyTurn
                ? 'bg-emerald-500 text-white shadow-sm animate-pulse'
                : 'bg-amber-800/80 text-amber-200'
            }`}
          >
            {isMyTurn ? 'Your Turn' : `${turnPlayerName || 'Opponent'}'s Turn`}
          </span>
        </div>

        <p className="text-xs sm:text-sm font-bold text-amber-100 line-clamp-2 min-h-[34px] leading-tight">
          {statusMessage ? (
            <span>{statusMessage}</span>
          ) : isMyTurn ? (
            <span className="text-amber-200">Tap Roll Dice to move forward!</span>
          ) : (
            <span className="text-amber-300/70">
              Waiting for {turnPlayerName || 'opponent'} to roll...
            </span>
          )}
        </p>
      </div>

      {/* Center / Right: Interactive Dice & Roll Button */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Animated Dice Cube */}
        <motion.div
          animate={
            isRolling
              ? {
                  rotate: [0, 90, 180, 270, 360],
                  scale: [1, 1.18, 0.95, 1.1, 1],
                  y: [0, -8, 2, -4, 0],
                }
              : { scale: 1, rotate: 0, y: 0 }
          }
          transition={{
            duration: 0.6,
            repeat: isRolling ? Infinity : 0,
            ease: 'easeInOut',
          }}
          className="cursor-pointer"
          onClick={() => {
            if (canRoll) onRoll();
          }}
        >
          <DiceFace value={value} isRolling={isRolling} />
        </motion.div>

        {/* Roll Dice Action Button */}
        <motion.button
          type="button"
          disabled={!canRoll}
          onClick={onRoll}
          whileTap={canRoll ? { scale: 0.94 } : undefined}
          whileHover={canRoll ? { scale: 1.03 } : undefined}
          className={`relative px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl sm:rounded-2xl font-display font-black text-xs sm:text-sm uppercase tracking-wide border-2 transition-all select-none shadow-lg ${
            canRoll
              ? 'bg-gradient-to-b from-[#78DC30] via-[#4BA715] to-[#2B6607] border-[#A6F75A] text-white shadow-[0_4px_10px_rgba(43,102,7,0.6)] cursor-pointer active:brightness-95'
              : 'bg-[#2E1809] border-[#4A240A] text-[#784D2B] opacity-65 cursor-not-allowed shadow-none'
          }`}
        >
          {isRolling ? 'Rolling...' : isMyTurn ? 'Roll Dice' : 'Wait'}
        </motion.button>
      </div>
    </div>
  );
};
