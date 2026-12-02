import React from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { GAME_ASSETS } from '../../assets';
import type { TokenColor } from '../../types';

interface GameTokenSelectorProps {
  selectedColor: TokenColor;
  onSelect: (color: TokenColor) => void;
  className?: string;
  disabled?: boolean;
}

// Ordered strictly as requested: Red, Yellow, Blue, Green
const TOKENS: { color: TokenColor; name: string; asset: string; glow: string }[] = [
  {
    color: 'RED',
    name: 'Red',
    asset: GAME_ASSETS.game.tokens.RED,
    glow: 'rgba(239, 68, 68, 0.7)',
  },
  {
    color: 'YELLOW',
    name: 'Yellow',
    asset: GAME_ASSETS.game.tokens.YELLOW,
    glow: 'rgba(245, 158, 11, 0.7)',
  },
  {
    color: 'BLUE',
    name: 'Blue',
    asset: GAME_ASSETS.game.tokens.BLUE,
    glow: 'rgba(59, 130, 246, 0.7)',
  },
  {
    color: 'GREEN',
    name: 'Green',
    asset: GAME_ASSETS.game.tokens.GREEN,
    glow: 'rgba(34, 197, 94, 0.7)',
  },
];

export const GameTokenSelector: React.FC<GameTokenSelectorProps> = ({
  selectedColor,
  onSelect,
  className = '',
  disabled = false,
}) => {
  return (
    <div className={`w-full flex items-center justify-center gap-3 sm:gap-4 py-2 ${className}`}>
      {TOKENS.map((token) => {
        const isSelected = selectedColor === token.color;

        return (
          <button
            key={token.color}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(token.color)}
            className="flex flex-col items-center gap-1.5 focus:outline-none group relative cursor-pointer"
          >
            {/* Token Pin Container with Golden Glow on Active */}
            <div className="relative flex items-center justify-center">
              {/* Golden Highlight Aura & Pulse Animation */}
              {isSelected && (
                <motion.div
                  animate={{ scale: [1, 1.15, 1], opacity: [0.7, 1, 0.7] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute -inset-2 rounded-full border-2 border-[#F9C44B] bg-[#F9C44B]/20 pointer-events-none"
                  style={{
                    boxShadow: `0 0 16px 4px ${token.glow}`,
                  }}
                />
              )}

              {/* Token Graphic */}
              <div
                className={`
                  w-14 h-14 sm:w-16 sm:h-16 rounded-2xl p-1.5 flex items-center justify-center
                  transition-all duration-200
                  ${isSelected 
                    ? 'scale-110 drop-shadow-[0_8px_12px_rgba(0,0,0,0.8)]' 
                    : 'opacity-85 hover:opacity-100 hover:scale-105'
                  }
                `}
              >
                <img
                  src={token.asset}
                  alt={`${token.name} Token`}
                  className="w-full h-full object-contain filter drop-shadow-md"
                />
              </div>

              {/* Selected Checkmark Badge */}
              {isSelected && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#80D923] border-2 border-white flex items-center justify-center shadow-md z-10"
                >
                  <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                </motion.div>
              )}
            </div>

            {/* Token Color Label */}
            <span
              className={`
                text-xs font-display tracking-wider uppercase drop-shadow
                ${isSelected ? 'text-[#F9C44B] font-black' : 'text-[#FFF0C7]/80 group-hover:text-white'}
              `}
            >
              {token.name}
            </span>
          </button>
        );
      })}
    </div>
  );
};

