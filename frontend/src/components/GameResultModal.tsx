import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, RotateCcw, History, ShieldCheck, Copy, Check } from 'lucide-react';
import type { GameMatchDto } from '../types';
import { useAuthStore } from '../store/useAuthStore';
import { useGameStore } from '../store/useGameStore';
import { useOperatorStore } from '../store/useOperatorStore';
import { WoodenParchmentCard, WoodenTitlePlaque, GameButton } from './common';
import { formatRupees } from '../utils/platformBridge';
import { computeMatchFinancials, getPersistedMatchPlayerId } from '../utils/matchFinancials';

interface GameResultModalProps {
  isOpen: boolean;
  match: GameMatchDto | null;
  onPlayAgain: () => void;
  onRematch?: () => Promise<void> | void;
  isRematchLoading?: boolean;
  rematchError?: string | null;
  onViewHistory: () => void;
}

const formatRoundId = (matchId: string): string => {
  const clean = matchId.replace(/-/g, '').toUpperCase();
  return `SL-${clean.slice(0, 6)}`;
};

/**
 * Hand-Crafted Wooden Game Result Modal
 */
export const GameResultModal: React.FC<GameResultModalProps> = ({
  isOpen,
  match,
  onPlayAgain,
  onRematch,
  isRematchLoading = false,
  rematchError = null,
  onViewHistory,
}) => {
  const { user } = useAuthStore();
  const localPlayerId = useGameStore((s) => s.localPlayerId);
  const operatorBalance = useOperatorStore((s) => s.balance);
  const [copiedRound, setCopiedRound] = useState(false);

  if (!isOpen || !match) return null;

  const winnerPlayer = match.players.find((p) => p.playerId === match.winnerId);
  const effectivePlayerId = user?.id || localPlayerId || getPersistedMatchPlayerId(match.id);
  const {
    entryFee,
    isWinner: isHumanWinner,
    yourWinning,
  } = computeMatchFinancials(match, effectivePlayerId);

  const runnerUpPrize = Number(match.settlement?.runnerUpPrizeAmount || 0);
  const isPaidRunnerUp =
    !isHumanWinner &&
    Boolean(effectivePlayerId && match.settlement?.runnerUpId === effectivePlayerId) &&
    runnerUpPrize > 0;
  const displayWinning = isHumanWinner ? yourWinning : isPaidRunnerUp ? runnerUpPrize : 0;
  const hasWonMoney = isHumanWinner || isPaidRunnerUp;
  const roundId = formatRoundId(match.id);
  const isForfeitWin = Boolean(
    match.lastRollResult?.message?.toLowerCase().includes('forfeit') ||
      (match.status === 'COMPLETED' && !match.players.some((p) => p.position >= 100))
  );

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
        <motion.div
          initial={{ scale: 0.85, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.85, opacity: 0, y: 20 }}
          className="relative w-full max-w-sm pt-4 my-auto"
        >
          {/* Top Title Plaque */}
          <div className="flex justify-center -mb-4 relative z-20">
            <WoodenTitlePlaque title="Match Result" />
          </div>

          {/* Main Wooden Parchment Board */}
          <WoodenParchmentCard className="pt-2">
            <div className="flex flex-col items-center pt-2 space-y-3">
              {/* Trophy Icon with Golden Sunburst Celebration */}
              <div className="relative w-20 h-20 flex items-center justify-center">
                <motion.div
                  animate={isHumanWinner ? { rotate: 360 } : undefined}
                  transition={isHumanWinner ? { duration: 12, repeat: Infinity, ease: 'linear' } : undefined}
                  className="absolute inset-0 rounded-full blur-md"
                  style={{
                    background: isHumanWinner
                      ? 'conic-gradient(from 0deg, rgba(251,191,36,0.42), transparent 20%, rgba(253,224,71,0.38) 40%, transparent 60%, rgba(52,211,153,0.32) 80%, transparent 100%)'
                      : 'radial-gradient(circle, rgba(251,191,36,0.22) 0%, transparent 70%)',
                  }}
                />
                <motion.div
                  initial={{ scale: 0.35, rotate: -14 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.08 }}
                  className="relative z-10"
                >
                  <Trophy className="w-14 h-14 text-[#F59E0B] filter drop-shadow-[0_4px_14px_rgba(245,158,11,0.85)]" />
                </motion.div>
              </div>

              {/* Winner Status Ribbon */}
              <motion.div
                initial={{ scale: 0.75, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 320, damping: 18, delay: 0.16 }}
                className={`px-5 py-1 rounded-full font-display font-bold text-xs uppercase tracking-wider shadow-md border ${
                  isHumanWinner
                    ? 'bg-gradient-to-b from-[#1F7D43] to-[#0E4A25] text-[#ECFDF5] border-[#6EE7B7]/80'
                    : 'bg-gradient-to-b from-[#5A290B] to-[#2B1103] text-[#FDE68A] border-[#C97B22]/85'
                }`}
              >
                {isHumanWinner ? 'You Won' : isPaidRunnerUp ? '2nd Place' : 'Match Complete'}
              </motion.div>

              {/* Winner Name + Round ID & Server RNG Badge */}
              <div className="text-center space-y-1">
                <div className="font-display font-bold text-lg text-[#3D1E0B] tracking-wide">
                  {winnerPlayer?.displayName || match.winnerName || 'Winner'}
                </div>
                <div className="text-xs font-medium text-[#7C3F14]">
                  {isForfeitWin
                    ? isHumanWinner
                      ? 'Opponent left (3 auto chances missed). You win!'
                      : isPaidRunnerUp
                        ? 'Match ended by forfeit. 2nd place split prize credited.'
                        : 'You missed 3 auto chances and forfeited the match.'
                    : isHumanWinner
                      ? 'Prize settled to your match balance.'
                      : isPaidRunnerUp
                        ? '2nd place split prize credited to your balance.'
                        : 'Opponent reached square 100 first.'}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(roundId);
                    setCopiedRound(true);
                    window.setTimeout(() => setCopiedRound(false), 1500);
                  }}
                  title="Copy Round ID"
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#3D1E0B]/10 hover:bg-[#3D1E0B]/15 border border-[#C97B22]/35 text-[10px] font-bold text-[#5C2809] active:scale-95 transition-all cursor-pointer"
                >
                  <ShieldCheck className="w-3 h-3 text-[#15803D]" />
                  <span>{roundId}</span>
                  <span>•</span>
                  <span>Server RNG</span>
                  {copiedRound ? (
                    <Check className="w-3 h-3 text-[#15803D]" />
                  ) : (
                    <Copy className="w-3 h-3 text-[#7C3F14]" />
                  )}
                </button>
              </div>

              {/* Compact Match Summary Box */}
              <div className="w-full bg-[#FFFDF7] border border-[#C97B22]/45 rounded-2xl p-3.5 text-sm space-y-2 shadow-xs tabular-nums">
                <div className="flex justify-between items-center pb-1.5 border-b border-[#C97B22]/20">
                  <span className="text-[#7C3F14] font-semibold">Entry Fee</span>
                  <span className="font-display font-bold text-[#3D1E0B]">
                    {formatRupees(entryFee)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#3D1E0B] font-display font-bold">
                    {isHumanWinner ? 'Prize Won' : isPaidRunnerUp ? '2nd Place Prize' : 'Your Winning'}
                  </span>
                  <span className={`font-display font-bold text-base ${hasWonMoney ? 'text-[#15803D]' : 'text-[#DC2626]'}`}>
                    {hasWonMoney ? `+${formatRupees(displayWinning)}` : formatRupees(0)}
                  </span>
                </div>
                {operatorBalance !== null && (
                  <div className="flex justify-between items-center pt-1.5 border-t border-[#C97B22]/20 text-xs">
                    <span className="text-[#7C3F14] font-semibold">Balance</span>
                    <span className="font-display font-bold text-[#3D1E0B]">
                      {formatRupees(
                        isHumanWinner && match.settlement?.operatorBalance != null
                          ? match.settlement.operatorBalance
                          : operatorBalance
                      )}
                    </span>
                  </div>
                )}
              </div>

              {rematchError && (
                <div className="w-full rounded-xl bg-red-50 border border-red-300 px-3 py-2 text-center text-xs font-semibold text-red-700">
                  {rematchError}
                </div>
              )}

              {/* Wooden Action Buttons */}
              <div className="w-full space-y-2 pt-1">
                <GameButton
                  variant="green"
                  size="md"
                  isLoading={isRematchLoading}
                  icon={<RotateCcw className="w-5 h-5 text-white" />}
                  onClick={onRematch ?? onPlayAgain}
                >
                  {onRematch && entryFee > 0 ? `Rematch (${formatRupees(entryFee)})` : 'Play Again'}
                </GameButton>

                <div className="flex items-center justify-center gap-4">
                  {onRematch && (
                    <button
                      type="button"
                      onClick={onPlayAgain}
                      className="py-2 text-xs font-display font-black text-[#7C3F14] uppercase tracking-wider hover:underline cursor-pointer"
                    >
                      Change Table
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onViewHistory}
                    className="py-2 text-xs font-display font-black text-[#5A2C0D] uppercase tracking-wider hover:underline flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    Match History
                  </button>
                </div>
              </div>
            </div>
          </WoodenParchmentCard>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
