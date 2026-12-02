import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, X, Wallet, PlusCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { WoodenParchmentCard, WoodenTitlePlaque } from './common';

interface InsufficientBalanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  requiredFee: number;
  currentBalance: number;
  onAddCredits: () => void;
}

/**
 * Hand-Crafted Wooden Low Balance Modal
 */
export const InsufficientBalanceModal: React.FC<InsufficientBalanceModalProps> = ({
  isOpen,
  onClose,
  requiredFee,
  currentBalance,
  onAddCredits,
}) => {
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleClaim = () => {
    onAddCredits();
    onClose();
  };

  const handleGoToWallet = () => {
    onClose();
    navigate('/wallet');
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 15 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-sm pt-4"
        >
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Low Balance Modal"
            className="absolute top-2 -right-1 z-30 w-8 h-8 rounded-full bg-gradient-to-b from-[#EF4444] to-[#B91C1C] border-2 border-white text-white flex items-center justify-center shadow-lg active:scale-95 cursor-pointer hover:scale-105 transition-transform"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>

          {/* Title on Top */}
          <div className="flex justify-center -mb-4 relative z-20">
            <WoodenTitlePlaque title="Low Balance" />
          </div>

          {/* Main Wooden Parchment Board */}
          <WoodenParchmentCard className="pt-2">
            <div className="text-center pt-2 space-y-3">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-[#F59E0B] to-[#B45309] border-2 border-[#FFE885] text-[#3D1E0B] shadow-md">
                <AlertTriangle className="w-6 h-6 stroke-[2.5]" />
              </div>

              <p className="text-xs text-[#5C2809] leading-relaxed px-2 font-medium">
                You need at least <span className="font-bold text-[#15803D]">₹{requiredFee}</span> to enter this match, but your current balance is <span className="font-bold text-[#DC2626]">₹{currentBalance.toFixed(2)}</span>.
              </p>

              {/* Action Buttons */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={handleClaim}
                  className="w-full py-3 px-4 rounded-full bg-gradient-to-b from-[#2E7D1C] via-[#1E5C10] to-[#123D08] border-2 border-[#EAA03D] text-[#FFF4D4] font-display font-black text-sm uppercase tracking-wider shadow-md hover:brightness-110 active:scale-95 transition-transform cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <PlusCircle className="w-4 h-4" />
                  Claim +500 Demo Credits
                </button>

                <button
                  type="button"
                  onClick={handleGoToWallet}
                  className="w-full py-2.5 px-4 rounded-full bg-gradient-to-b from-[#FCD34D] via-[#F59E0B] to-[#D97706] border-2 border-[#FFE885] text-[#3D1E0B] font-display font-black text-xs uppercase tracking-wider shadow-sm hover:brightness-110 active:scale-95 transition-transform cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  Open Wallet
                </button>
              </div>
            </div>
          </WoodenParchmentCard>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
