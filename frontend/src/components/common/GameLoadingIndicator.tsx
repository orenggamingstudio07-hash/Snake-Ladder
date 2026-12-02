import React from 'react';
import { motion } from 'motion/react';
import { GAME_ASSETS } from '../../assets';

interface GameLoadingIndicatorProps {
  text?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const GameLoadingIndicator: React.FC<GameLoadingIndicatorProps> = ({
  text = 'Loading...',
  className = '',
  size = 'md',
}) => {
  const getDiceSize = () => {
    switch (size) {
      case 'sm':
        return 'w-10 h-10';
      case 'lg':
        return 'w-20 h-20';
      case 'md':
      default:
        return 'w-14 h-14';
    }
  };

  return (
    <div className={`flex flex-col items-center justify-center gap-3 select-none ${className}`}>
      {/* 3D Rolling Dice Animation */}
      <motion.div
        animate={{ rotate: 360, y: [0, -8, 0] }}
        transition={{
          rotate: { duration: 3, repeat: Infinity, ease: 'linear' },
          y: { duration: 0.8, repeat: Infinity, ease: 'easeInOut' },
        }}
        className={`${getDiceSize()} filter drop-shadow-[0_8px_12px_rgba(0,0,0,0.6)]`}
      >
        <img
          src={GAME_ASSETS.decorations.dice}
          alt="Loading Dice"
          className="w-full h-full object-contain"
        />
      </motion.div>

      {/* Loading Text Plaque */}
      {text && (
        <div className="px-4 py-1 rounded-xl bg-[#200E05]/80 border border-[#F9C44B]/40 shadow-sm">
          <span className="font-display text-xs uppercase tracking-wider text-[#F9C44B] drop-shadow animate-pulse">
            {text}
          </span>
        </div>
      )}
    </div>
  );
};

