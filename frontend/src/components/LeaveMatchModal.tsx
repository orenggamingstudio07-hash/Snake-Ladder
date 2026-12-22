import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut, Play, X } from 'lucide-react';
import { WoodenParchmentCard, WoodenTitlePlaque, GameButton } from './common';

interface LeaveMatchModalProps {
  isOpen: boolean;
  maxRolls?: number;
  onConfirmLeave: () => void;
  onCancel: () => void;
}

/**
 * Animated Wooden Leave Match Confirmation Modal
 */
export const LeaveMatchModal: React.FC<LeaveMatchModalProps> = ({
  isOpen,
  maxRolls = 3,
  onConfirmLeave,
  onCancel,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="leave-match-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onCancel}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
        >
          <motion.div
            key="leave-match-dialog"
            initial={{ opacity: 0, scale: 0.86, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: 14 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm pt-4 my-auto"
          >
            {/* Close button */}
            <button
              type="button"
              onClick={onCancel}
              aria-label="Stay in Match"
              className="absolute top-2 right-0 sm:-right-1.5 z-30 w-8 h-8 rounded-full bg-gradient-to-b from-[#DC2626] to-[#991B1B] border border-[#FCA5A5]/80 text-white flex items-center justify-center shadow-lg active:scale-95 cursor-pointer hover:brightness-110 transition-all"
            >
              <X className="w-4 h-4 stroke-[2.75]" />
            </button>

            {/* Wooden Title on Top */}
            <div className="flex justify-center -mb-4 relative z-20">
              <WoodenTitlePlaque title="Leave Match?" />
            </div>

            {/* Main Wooden Parchment Board */}
            <WoodenParchmentCard className="pt-2">
              <div className="flex flex-col items-center text-center pt-3 space-y-3">
                {/* Animated Warning/Exit Emblem */}
                <motion.div
                  initial={{ scale: 0.5, rotate: -10 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.06 }}
                  className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#92400E] to-[#451A03] border-2 border-[#EAA03D]/80 flex items-center justify-center text-[#FDE68A] shadow-md"
                >
                  <LogOut className="w-7 h-7" />
                </motion.div>

                <div className="space-y-1 px-2">
                  <p className="font-display font-bold text-base text-[#3D1E0B]">
                    Are you sure you want to leave?
                  </p>
                  <p className="text-xs font-medium text-[#7C3F14] leading-relaxed">
                    Your match progress will be saved. You can only rejoin within the next {maxRolls} dice rolls.
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="w-full space-y-2 pt-2">
                  <GameButton
                    variant="green"
                    size="md"
                    icon={<Play className="w-4 h-4 text-white fill-white" />}
                    onClick={onCancel}
                  >
                    Continue Playing
                  </GameButton>

                  <GameButton
                    variant="red"
                    size="sm"
                    icon={<LogOut className="w-4 h-4 text-white" />}
                    onClick={onConfirmLeave}
                  >
                    Leave Match
                  </GameButton>
                </div>
              </div>
            </WoodenParchmentCard>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
