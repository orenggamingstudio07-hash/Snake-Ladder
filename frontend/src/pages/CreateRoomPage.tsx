import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Copy, Check, Sparkles } from 'lucide-react';
import {
  GameScreenLayout,
  GameBackButton,
  HangingTitle,
  WoodenPanel,
  GameTokenSelector,
  GameButton,
} from '../components/common';
import { useAuthStore } from '../store/useAuthStore';
import type { TokenColor } from '../types';

const ENTRY_FEE_OPTIONS = [20, 50, 100, 200, 500];

export const CreateRoomPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [selectedColor, setSelectedColor] = useState<TokenColor>('RED');
  const [feeIndex, setFeeIndex] = useState(1); // Default to ₹50
  const [createdRoomCode, setCreatedRoomCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedFee = ENTRY_FEE_OPTIONS[feeIndex];
  const userBalance = user?.availableBalance ?? 500;

  const handlePrevFee = () => {
    setFeeIndex((prev) => (prev > 0 ? prev - 1 : ENTRY_FEE_OPTIONS.length - 1));
  };

  const handleNextFee = () => {
    setFeeIndex((prev) => (prev < ENTRY_FEE_OPTIONS.length - 1 ? prev + 1 : 0));
  };

  const handleCreateRoom = () => {
    // Generate a random 6-character room code for UI demonstration
    const randomCode = 'SL-' + Math.floor(1000 + Math.random() * 9000);
    setCreatedRoomCode(randomCode);
  };

  const handleCopyCode = () => {
    if (createdRoomCode) {
      navigator.clipboard.writeText(createdRoomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <GameScreenLayout bgVariant="arena" showFireflies={false} className="justify-between items-center py-4">
      {/* Top Header with Back Button */}
      <div className="w-full flex items-center justify-between px-1 shrink-0">
        <GameBackButton to="/friends" title="Back to Friends" />
        <div className="w-9" aria-hidden="true" />
      </div>

      {/* Turquoise Hanging Title: "Create Room" */}
      <HangingTitle
        title="Create Room"
        subtitle="Host a Private Match"
        variant="turquoise"
        size="md"
        className="w-full max-w-[340px]"
      />

      {/* Main Wooden Setup Panel */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full my-auto px-1"
      >
        <WoodenPanel variant="wood" hangingRopes={true} className="p-4 sm:p-5 space-y-4">
          {/* Section 1: Choose Your Token */}
          <div className="text-center space-y-1">
            <h2 className="font-display text-sm tracking-wider uppercase text-[#FFF0C7] drop-shadow font-black">
              Choose Your Token
            </h2>
            <GameTokenSelector
              selectedColor={selectedColor}
              onSelect={setSelectedColor}
            />
          </div>

          {/* Section 2: Entry Fee Selector */}
          <div className="wood-capsule rounded-2xl p-3.5 flex flex-col items-center gap-2 shadow-inner">
            <span className="font-display text-xs tracking-wider uppercase text-[#F9C44B] drop-shadow">
              Select Entry Fee (Demo Credits)
            </span>

            {/* Stepper Controls with Golden Coin */}
            <div className="flex items-center justify-between w-full max-w-[220px] gap-2 pt-1">
              <button
                type="button"
                onClick={handlePrevFee}
                aria-label="Decrease Fee"
                className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#C97B32] to-[#7A3A0B] border border-[#4A240A] text-[#FFF0C7] flex items-center justify-center shadow active:scale-95 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5 stroke-[3]" />
              </button>

              <div className="flex items-center gap-1.5 px-4 py-1.5 rounded-2xl bg-gradient-to-b from-[#FFF5DC] to-[#FFE28A] border-2 border-[#853B0E] shadow-md">
                <span className="text-base select-none">🪙</span>
                <span className="font-display text-lg text-[#3D210F] font-black">
                  ₹{selectedFee}
                </span>
              </div>

              <button
                type="button"
                onClick={handleNextFee}
                aria-label="Increase Fee"
                className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#C97B32] to-[#7A3A0B] border border-[#4A240A] text-[#FFF0C7] flex items-center justify-center shadow active:scale-95 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5 stroke-[3]" />
              </button>
            </div>

            {/* User Balance Indicator */}
            <span className="text-[11px] text-[#FFF0C7]/80 font-bold mt-1">
              Your Demo Coins: ₹{userBalance.toFixed(0)}
            </span>
          </div>

          {/* Next / Create Room Button */}
          <div className="pt-1">
            <GameButton
              variant="green"
              size="lg"
              onClick={handleCreateRoom}
            >
              Create Table
            </GameButton>
          </div>
        </WoodenPanel>
      </motion.div>

      {/* Confirmation Modal when Room is created */}
      {createdRoomCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-sm">
            <WoodenPanel variant="wood" title="Private Room Created" hangingRopes={false} className="p-5 text-center space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#80D923]/20 border border-[#80D923] text-xs font-bold text-[#80D923]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ready To Share</span>
              </div>

              <div>
                <p className="text-xs text-[#FFF0C7] font-bold">
                  Share this 6-character room code with your friends:
                </p>
                <div className="flex items-center justify-center gap-2 mt-2">
                  <div className="px-5 py-2 rounded-2xl bg-[#1F0E05] border-2 border-[#F9C44B] text-xl font-display font-black text-[#F9C44B] tracking-widest shadow-inner">
                    {createdRoomCode}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    aria-label="Copy Code"
                    className="p-2.5 rounded-xl bg-[#80D923] border border-[#1D4A02] text-[#073D2D] hover:scale-105 active:scale-95 shadow transition-all cursor-pointer"
                  >
                    {copied ? <Check className="w-5 h-5 stroke-[3]" /> : <Copy className="w-5 h-5 stroke-[2.5]" />}
                  </button>
                </div>
              </div>

              {/* Status Note */}
              <div className="p-2.5 rounded-xl bg-[#1F0E05]/80 border border-[#853B0E] text-[11px] text-[#F9C44B] leading-relaxed">
                📌 <strong>UI Preview Phase:</strong> Private table hosting is ready on the client. To roll dice immediately, you can also join a public online match!
              </div>

              <div className="space-y-2 pt-1">
                <GameButton
                  variant="green"
                  size="md"
                  onClick={() => navigate('/home')}
                >
                  Play Online Now
                </GameButton>

                <button
                  type="button"
                  onClick={() => setCreatedRoomCode(null)}
                  className="w-full py-2 text-xs font-display uppercase tracking-wider text-[#FFF0C7]/80 hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
            </WoodenPanel>
          </div>
        </div>
      )}
    </GameScreenLayout>
  );
};

