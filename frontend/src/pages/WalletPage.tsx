import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { PlusCircle, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import {
  GameScreenLayout,
  GameBackButton,
  WoodenTitlePlaque,
  WoodenPanel,
  GameButton,
  GameNavigation,
} from '../components/common';
import { GoldenStarCoin } from '../components/common/GameTopBar';
import { GameRulesModal } from '../components/GameRulesModal';

/**
 * Hand-Crafted 100% Real Wooden Wallet Screen
 */
export const WalletPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, addDemoCredits } = useAuthStore();
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [isRulesOpen, setIsRulesOpen] = useState(false);

  const availableBalance = user?.availableBalance ?? 0;
  const reservedBalance = user?.reservedBalance ?? 0;

  const handleAddCredits = (amount: number) => {
    addDemoCredits(amount);
    setSuccessToast(`+₹${amount} Demo Credits added to your wallet!`);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  return (
    <GameScreenLayout
      bgVariant="arena"
      showFireflies={false}
      className="justify-between items-center py-2"
      footerSlot={<GameNavigation onOpenRules={() => setIsRulesOpen(true)} />}
    >
      {/* 1. Top Bar: Back Button & Curved Wooden "My Wallet" Plaque */}
      <div className="w-full flex items-center justify-between px-1 pt-1 shrink-0">
        <GameBackButton onClick={() => navigate('/home')} />
        <WoodenTitlePlaque title="My Wallet" />
        <div className="w-10" aria-hidden="true" />
      </div>

      {/* Success Toast */}
      {successToast && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-4 py-2 rounded-full bg-[#1B4D08] border-2 border-[#80D923] text-[#FFF4D4] text-xs font-display font-black flex items-center gap-2 shadow-lg z-20"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#80D923]" />
          <span>{successToast}</span>
        </motion.div>
      )}

      {/* 2. Main Carved Walnut Balance Chest */}
      <div className="w-full my-auto px-1">
        <WoodenPanel variant="wood" hangingRopes={false} withRivets={true} className="p-4 sm:p-5 space-y-4">
          {/* Inner Carved Recessed Dark Wood Tray */}
          <div className="relative flex flex-col items-center justify-center p-4 sm:p-5 rounded-2xl bg-[#230C03] border-2 border-[#8A4213] shadow-[inset_0_4px_12px_rgba(0,0,0,0.85)] text-center">
            {/* Ambient Gold Glow behind Coin */}
            <div className="absolute top-2 w-20 h-20 rounded-full bg-[#F59E0B]/20 blur-xl pointer-events-none" />

            {/* Glowing Golden Star Coin */}
            <GoldenStarCoin size={48} className="mb-1.5 relative z-10" />

            {/* Section Label */}
            <span className="text-xs uppercase font-display font-bold text-[#FDE68A] tracking-wider">
              Wallet Balance
            </span>

            {/* Crisp Balance Typography */}
            <span
              className="text-4xl sm:text-5xl font-display font-bold text-[#FFF9EB] tracking-tight mt-1 tabular-nums"
              style={{
                textShadow: '0 2px 8px rgba(0,0,0,0.65)',
              }}
            >
              ₹{availableBalance.toFixed(2)}
            </span>

            {/* Recessed Capsules: Available & In Play */}
            <div className="grid grid-cols-2 gap-3 w-full mt-4 pt-3 border-t border-[#8A4213]/50 text-xs tabular-nums">
              {/* Available Capsule */}
              <div className="wood-capsule rounded-xl p-2.5 text-center">
                <span className="text-[#D6B484] block text-[10px] font-semibold tracking-wider uppercase">
                  Available
                </span>
                <span className="font-display font-bold text-[#4ADE80] text-base">
                  ₹{availableBalance.toFixed(2)}
                </span>
              </div>

              {/* In Play Capsule */}
              <div className="wood-capsule rounded-xl p-2.5 text-center">
                <span className="text-[#D6B484] block text-[10px] font-semibold tracking-wider uppercase">
                  In Play
                </span>
                <span className="font-display font-bold text-[#FBBF24] text-base">
                  ₹{reservedBalance.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Top-up Real Wooden Planks (SVG Hardwood Buttons) */}
          <div className="flex flex-col xs:flex-row items-center gap-2 pt-1">
            <div className="w-full xs:flex-1">
              <GameButton
                variant="green"
                size="md"
                icon={<PlusCircle className="w-4 h-4 sm:w-5 sm:h-5 text-white" />}
                onClick={() => handleAddCredits(500)}
              >
                Claim +500 Coins
              </GameButton>
            </div>

            <div className="w-full xs:w-[105px] sm:w-[125px]">
              <GameButton
                variant="gold"
                size="md"
                onClick={() => handleAddCredits(1000)}
              >
                +1000
              </GameButton>
            </div>
          </div>

          {/* Fair Play Notice */}
          <div className="text-center text-[11px] text-[#FFF0C7]/80 font-bold drop-shadow-sm pt-0.5">
            Demo coins are for recreation &amp; tournament testing only.
          </div>
        </WoodenPanel>
      </div>

      {/* Rules Modal */}
      <GameRulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
    </GameScreenLayout>
  );
};
