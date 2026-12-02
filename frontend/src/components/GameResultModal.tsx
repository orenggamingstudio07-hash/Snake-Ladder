import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, RotateCcw, History } from 'lucide-react';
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
  onViewHistory: () => void;
}

/**
 * Hand-Crafted Wooden Game Result Modal
 */
export const GameResultModal: React.FC<GameResultModalProps> = ({
  isOpen,
  match,
  onPlayAgain,
  onViewHistory,
}) => {
  const { user } = useAuthStore();
  const localPlayerId = useGameStore((s) => s.localPlayerId);
  const operatorBalance = useOperatorStore((s) => s.balance);

  if (!isOpen || !match) return null;

  const winnerPlayer = match.players.find((p) => p.playerId === match.winnerId);
  const effectivePlayerId = user?.id || localPlayerId || getPersistedMatchPlayerId(match.id);
  const {
    entryFee,
    maxPlayers,
    totalPool,
    commissionAmount: commission,
    winningAmount,
    isWinner: isHumanWinner,
    yourWinning,
    netProfitLoss,
  } = computeMatchFinancials(match, effectivePlayerId);
  const isProfit = netProfitLoss >= 0;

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
                {isHumanWinner ? 'You Won' : 'Match Complete'}
              </motion.div>

              {/* Winner Name */}
              <div className="text-center">
                <div className="font-display font-bold text-lg text-[#3D1E0B] tracking-wide">
                  {winnerPlayer?.displayName || match.winnerName || 'Winner'}
                </div>
                <div className="text-xs font-medium text-[#7C3F14]">
                  {isHumanWinner
                    ? 'Prize settled to your match balance.'
                    : 'Opponent reached square 100 first.'}
                </div>
              </div>

              {/* Settlement Financials Box */}
              <div className="w-full bg-[#FFFDF7] border border-[#C97B22]/45 rounded-2xl p-3 text-xs space-y-1.5 shadow-xs tabular-nums">
                <div className="flex justify-between items-center py-0.5 border-b border-[#C97B22]/20">
                  <span className="text-[#7C3F14] font-semibold">Entry Fee</span>
                  <span className="font-display font-bold text-[#3D1E0B]">
                    {formatRupees(entryFee)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-[#C97B22]/20">
                  <span className="text-[#7C3F14] font-semibold">Total Pool ({maxPlayers}P)</span>
                  <span className="font-display font-bold text-[#3D1E0B]">
                    {formatRupees(totalPool)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-[#C97B22]/20">
                  <span className="text-[#7C3F14] font-semibold">Platform Fee (5%)</span>
                  <span className="font-display font-bold text-[#DC2626]">
                    -{formatRupees(commission)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-[#C97B22]/20">
                  <span className="text-[#7C3F14] font-semibold">Winner Prize</span>
                  <span className="font-display font-bold text-[#3D1E0B]">
                    {formatRupees(winningAmount)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-[#C97B22]/20">
                  <span className="text-[#7C3F14] font-semibold">
                    {isHumanWinner ? 'You Won' : 'Your Winning'}
                  </span>
                  <span className={`font-display font-bold ${isHumanWinner ? 'text-[#15803D]' : 'text-[#7C3F14]'}`}>
                    {isHumanWinner ? `+${formatRupees(yourWinning)}` : formatRupees(0)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-1">
                  <span className="text-[#3D1E0B] font-display font-bold uppercase text-[11px]">
                    {isProfit ? 'Net Profit' : 'Net Loss'}
                  </span>
                  <span className={`font-display font-bold text-base ${isProfit ? 'text-[#15803D]' : 'text-[#DC2626]'}`}>
                    {isProfit
                      ? `+${formatRupees(netProfitLoss)}`
                      : `-${formatRupees(Math.abs(netProfitLoss))}`}
                  </span>
                </div>
                {operatorBalance !== null && (
                  <div className="flex justify-between items-center pt-1.5 mt-1 border-t border-[#C97B22]/25">
                    <span className="text-[#7C3F14] font-semibold">Updated Balance</span>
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

              {/* Wooden Action Buttons */}
              <div className="w-full space-y-2 pt-1">
                <GameButton
                  variant="green"
                  size="md"
                  icon={<RotateCcw className="w-5 h-5 text-white" />}
                  onClick={onPlayAgain}
                >
                  Play Again
                </GameButton>

                <button
                  type="button"
                  onClick={onViewHistory}
                  className="w-full py-2.5 rounded-full text-xs font-display font-black text-[#5A2C0D] uppercase tracking-wider hover:underline flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <History className="w-3.5 h-3.5" />
                  View Match History
                </button>
              </div>
            </div>
          </WoodenParchmentCard>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
