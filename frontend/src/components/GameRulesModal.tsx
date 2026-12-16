import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Trophy, Users, ShieldAlert, Award } from 'lucide-react';
import { WoodenParchmentCard, WoodenTitlePlaque } from './common';
import { useRoomStore } from '../store/useRoomStore';
import { formatRupees } from '../utils/platformBridge';

interface GameRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Hand-Crafted Wooden Game Rules Modal
 */
export const GameRulesModal: React.FC<GameRulesModalProps> = ({ isOpen, onClose }) => {
  const rooms = useRoomStore((s) => s.rooms);
  if (!isOpen) return null;

  const commissionRate = rooms.find((r) => typeof r.commissionRate === 'number')?.commissionRate ?? 0.05;
  const feePercent = Math.round(commissionRate * 100 * 100) / 100;
  const examplePrize = formatRupees(Math.max(0, 150 * (1 - commissionRate)));

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 15 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-sm pt-4 my-auto"
        >
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Rules"
            className="absolute top-2 right-0 sm:-right-1.5 z-30 w-8 h-8 rounded-full bg-gradient-to-b from-[#DC2626] to-[#991B1B] border border-[#FCA5A5]/80 text-white flex items-center justify-center shadow-lg active:scale-95 cursor-pointer hover:brightness-110 transition-all"
          >
            <X className="w-4 h-4 stroke-[2.75]" />
          </button>

          {/* Wooden Title on Top */}
          <div className="flex justify-center -mb-4 relative z-20">
            <WoodenTitlePlaque title="Game Rules" />
          </div>

          {/* Main Wooden Parchment Board */}
          <WoodenParchmentCard className="pt-2">
            <div className="space-y-3 pt-2 max-h-[55vh] overflow-y-auto scrollbar-none pr-0.5">
              {/* Rule 1 */}
              <div className="p-3 rounded-2xl bg-white/70 border border-[#EAA03D]/50 flex items-start gap-3 shadow-xs">
                <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-[#1B4D08] to-[#2E7D1C] flex items-center justify-center text-[#F9C44B] shrink-0 shadow">
                  <Users className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-[#3D1E0B] text-sm">How to Play</h3>
                  <p className="text-xs font-medium text-[#5C2809] leading-relaxed mt-0.5">
                    Pick an entry fee and token color, then roll the dice on your turn (15s timer). Reach square 100 first to win.
                  </p>
                </div>
              </div>

              {/* Rule 2 */}
              <div className="p-3 rounded-2xl bg-white/75 border border-[#C97B22]/40 flex items-start gap-3 shadow-xs">
                <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-[#8A4414] to-[#4A1F06] flex items-center justify-center text-[#FDE68A] shrink-0 shadow">
                  <Trophy className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-[#3D1E0B] text-sm">Snakes &amp; Ladders</h3>
                  <p className="text-xs font-medium text-[#5C2809] leading-relaxed mt-0.5">
                    Land at the base of a ladder to climb up, and avoid snake heads. You need the exact roll to land on 100.
                  </p>
                </div>
              </div>

              {/* Rule 3 */}
              <div className="p-3 rounded-2xl bg-white/75 border border-[#C97B22]/40 flex items-start gap-3 shadow-xs">
                <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-[#0F766E] to-[#064E3B] flex items-center justify-center text-white shrink-0 shadow">
                  <Award className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-[#3D1E0B] text-sm">Entry Fee &amp; Winning Prize</h3>
                  <p className="text-xs font-medium text-[#5C2809] leading-relaxed mt-0.5">
                    Total Pool = Entry Fee × Players. Winner gets the Total Pool minus a {feePercent}% platform fee (for example, ₹50 × 3 = ₹150 pool → {examplePrize} prize).
                  </p>
                </div>
              </div>

              {/* Rule 4 */}
              <div className="p-3 rounded-2xl bg-white/75 border border-[#C97B22]/40 flex items-start gap-3 shadow-xs">
                <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-[#B91C1C] to-[#7F1D1D] flex items-center justify-center text-white shrink-0 shadow">
                  <ShieldAlert className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-[#3D1E0B] text-sm">Fair Play</h3>
                  <p className="text-xs text-[#5C2809] leading-relaxed mt-0.5">
                    Server-validated dice rolls (RNG) with anti-disconnect protection ensure fair outcomes for all players.
                  </p>
                </div>
              </div>
            </div>

            {/* Back to Home / Got It Button */}
            <div className="pt-3">
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 px-6 rounded-full bg-gradient-to-b from-[#2E7D1C] via-[#1E5C10] to-[#123D08] border-2 border-[#EAA03D] text-[#FFF4D4] font-display font-black text-sm uppercase tracking-wider shadow-md hover:brightness-110 active:scale-95 transition-transform cursor-pointer"
              >
                Got It
              </button>
            </div>
          </WoodenParchmentCard>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
