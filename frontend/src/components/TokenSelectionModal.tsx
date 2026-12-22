import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, X } from 'lucide-react';
import type { TokenColor, GameRoom } from '../types';
import { useAuthStore } from '../store/useAuthStore';
import { GAME_ASSETS } from '../assets';
import { WoodenPanel, WoodenTitlePlaque, GameButton } from './common';

interface TokenSelectionModalProps {
  isOpen: boolean;
  room: GameRoom | null;
  onConfirm: (color: TokenColor) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

const TOKENS: { color: TokenColor; label: string; asset: string }[] = [
  { color: 'RED', label: 'Red', asset: GAME_ASSETS.game.tokens.RED },
  { color: 'YELLOW', label: 'Yellow', asset: GAME_ASSETS.game.tokens.YELLOW },
  { color: 'BLUE', label: 'Blue', asset: GAME_ASSETS.game.tokens.BLUE },
  { color: 'GREEN', label: 'Green', asset: GAME_ASSETS.game.tokens.GREEN },
];

/**
 * Hand-Crafted Wooden Token Selection Modal
 */
export const TokenSelectionModal: React.FC<TokenSelectionModalProps> = ({
  isOpen,
  room,
  onConfirm,
  onCancel,
  isLoading = false,
}) => {
  const { user } = useAuthStore();
  const [selectedColor, setSelectedColor] = useState<TokenColor>('RED');

  if (!isOpen) return null;

  const totalPlayers = room?.maxPlayers || 3;
  const botNames = ['Vikram', 'Rohan', 'Arjun', 'Karan'];
  const allColors: TokenColor[] = ['RED', 'YELLOW', 'BLUE', 'GREEN'];
  const remainingColors = allColors.filter((c) => c !== selectedColor);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 15 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-sm pt-4"
        >
          {/* Close button */}
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel Token Selection"
            className="absolute top-2 -right-1 z-30 w-8 h-8 rounded-full bg-gradient-to-b from-[#EF4444] to-[#B91C1C] border-2 border-white text-white flex items-center justify-center shadow-lg active:scale-95 cursor-pointer hover:scale-105 transition-transform"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>

          {/* Wooden Title on Top */}
          <div className="flex justify-center -mb-4 relative z-20">
            <WoodenTitlePlaque title="Choose Token" />
          </div>

          {/* Main Wooden Board */}
          <WoodenPanel
            variant="wood"
            withRivets={true}
            withLeaves={true}
            className="p-3 sm:p-4 pt-5 space-y-2.5"
          >
            <div className="space-y-2.5 text-center">
              <span className="text-xs font-display font-black text-[#F9C44B] uppercase tracking-wider block">
                Select Your Token Color
              </span>

              {/* 4 Tokens Grid */}
              <div className="grid grid-cols-4 gap-1.5 py-0.5">
                {TOKENS.map(({ color, label, asset }) => {
                  const isSelected = selectedColor === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`
                        relative flex flex-col items-center p-1.5 rounded-xl transition-all cursor-pointer select-none
                        ${
                          isSelected
                            ? 'bg-[#230C03] border-2 border-[#F9C44B] scale-105 shadow-[0_4px_14px_rgba(249,196,75,0.4)]'
                            : 'bg-[#180702]/70 border-2 border-[#8A4213]/40 hover:border-[#8A4213] hover:bg-[#230C03]/60'
                        }
                      `}
                    >
                      <div className="relative w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center">
                        <img
                          src={asset}
                          alt={label}
                          className="w-full h-full object-contain filter drop-shadow-[0_3px_5px_rgba(0,0,0,0.7)]"
                        />
                        {isSelected && (
                          <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#15803D] border-2 border-white text-white flex items-center justify-center shadow">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] sm:text-[11px] font-display font-black text-[#FFF4D4] mt-0.5 drop-shadow-sm">
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Lobby Overview */}
              <div className="bg-[#230C03] border-2 border-[#8A4213] rounded-xl p-2 sm:p-2.5 text-left text-xs space-y-1.5 shadow-[inset_0_3px_8px_rgba(0,0,0,0.85)]">
                <span className="text-[10px] font-display font-black uppercase text-[#F9C44B] tracking-wider block text-center">
                  Players in Match ({totalPlayers}/{totalPlayers})
                </span>

                {/* You */}
                <div className="flex items-center justify-between p-1.5 rounded-lg bg-[#3D1B07] border border-[#F9C44B]/60 text-[#FFF4D4]">
                  <span className="font-bold text-[#FFF4D4] text-xs">
                    {user?.displayName || user?.username || 'You'} (You)
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-display font-black uppercase bg-[#2E7D1C] border border-[#80D923] text-white shadow-xs">
                    {selectedColor}
                  </span>
                </div>

                {/* Bots */}
                {Array.from({ length: totalPlayers - 1 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-1.5 rounded-lg bg-[#160601]/80 border border-[#8A4213]/40 text-[#D4A373]"
                  >
                    <span className="font-medium text-[#FFE8A3] text-xs">
                      🤖 {botNames[idx]} (Bot)
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#3D1B07] border border-[#8A4213] text-[#FFE8A3]">
                      {remainingColors[idx]}
                    </span>
                  </div>
                ))}
              </div>

              {/* Start Match Button */}
              <div className="pt-0.5">
                <GameButton
                  variant="green"
                  size="md"
                  isLoading={isLoading}
                  onClick={() => onConfirm(selectedColor)}
                >
                  Enter Match Now
                </GameButton>
              </div>
            </div>
          </WoodenPanel>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
