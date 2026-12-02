import React from 'react';
import { Settings } from 'lucide-react';
import { GAME_ASSETS } from '../../assets';
import { useOperatorStore } from '../../store/useOperatorStore';
import { formatRupees } from '../../utils/platformBridge';
import type { UserProfile } from '../../types';

interface GameTopBarProps {
  user: UserProfile | null;
  currentBalance?: number;
  onOpenSettings: () => void;
  className?: string;
}

/**
 * 2D Cartoon Jungle Leaf Sprout (pointing right)
 */
export const LeafSproutRight: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 34 26"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`pointer-events-none select-none ${className}`}
  >
    {/* Upper Leaf */}
    <path
      d="M2 13 C6 4, 18 1, 31 4 C 28 14, 17 19, 2 13 Z"
      fill="#7ED321"
      stroke="#194D07"
      strokeWidth="1.5"
    />
    <path
      d="M5 11 C13 8, 21 7, 27 5"
      stroke="#B6F355"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    {/* Lower Leaf */}
    <path
      d="M3 14 C10 13, 20 17, 28 24 C 18 26, 9 22, 3 14 Z"
      fill="#5BA615"
      stroke="#194D07"
      strokeWidth="1.5"
    />
    <path
      d="M6 15 C13 17, 18 19, 24 22"
      stroke="#8EE42F"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * 2D Cartoon Jungle Leaf Sprout (pointing left)
 */
export const LeafSproutLeft: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 34 26"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`pointer-events-none select-none -scale-x-100 ${className}`}
  >
    {/* Upper Leaf */}
    <path
      d="M2 13 C6 4, 18 1, 31 4 C 28 14, 17 19, 2 13 Z"
      fill="#7ED321"
      stroke="#194D07"
      strokeWidth="1.5"
    />
    <path
      d="M5 11 C13 8, 21 7, 27 5"
      stroke="#B6F355"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    {/* Lower Leaf */}
    <path
      d="M3 14 C10 13, 20 17, 28 24 C 18 26, 9 22, 3 14 Z"
      fill="#5BA615"
      stroke="#194D07"
      strokeWidth="1.5"
    />
    <path
      d="M6 15 C13 17, 18 19, 24 22"
      stroke="#8EE42F"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Golden Star Coin matching the mockup
 */
export const GoldenStarCoin: React.FC<{ size?: number; className?: string }> = ({
  size = 26,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)] ${className}`}
  >
    {/* Outer Coin Body */}
    <circle cx="16" cy="16" r="14.5" fill="url(#starCoinOuter)" stroke="#7A3E05" strokeWidth="1.5" />
    <circle cx="16" cy="16" r="11.5" fill="url(#starCoinInner)" stroke="#FFAE1A" strokeWidth="1" />
    
    {/* 5-pointed Embossed Golden Star */}
    <path
      d="M16 8 L18.2 12.8 L23.5 13.3 L19.5 16.8 L20.7 22 L16 19.2 L11.3 22 L12.5 16.8 L8.5 13.3 L13.8 12.8 Z"
      fill="#FFF8D6"
      stroke="#C27A00"
      strokeWidth="0.8"
      strokeLinejoin="round"
    />

    <defs>
      <linearGradient id="starCoinOuter" x1="16" y1="1" x2="16" y2="31" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFE680" />
        <stop offset="45%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
      <linearGradient id="starCoinInner" x1="16" y1="4" x2="16" y2="28" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FBBF24" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
  </svg>
);

export const GameTopBar: React.FC<GameTopBarProps> = ({
  user,
  currentBalance = 0,
  onOpenSettings,
  className = '',
}) => {
  const operatorSession = useOperatorStore((s) => s.session);
  const operatorBalance = useOperatorStore((s) => s.balance);
  const displayName = user?.displayName || user?.username || operatorSession?.username || 'Guest';
  const showOperatorBalance = operatorBalance !== null && Number.isFinite(operatorBalance);
  
  // Use avatar2 (girl in pink dress / brown hair) or user's customized avatar
  const resolvedAvatar = user?.avatarUrl && user.avatarUrl.startsWith('http')
    ? user.avatarUrl
    : GAME_ASSETS.avatars.avatar2;

  return (
    <header className={`w-full flex items-center justify-between gap-1.5 sm:gap-2 px-0.5 select-none shrink-0 ${className}`}>
      {/* ================= LEFT: Profile Walnut & Brass Badge ================= */}
      <div className="relative flex items-center min-w-0">
        {/* Square-Rounded Avatar with Brass Rim */}
        <div className="relative z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#160802] border-[1.5px] border-[#C97B22]/85 shadow-[0_4px_10px_rgba(0,0,0,0.65)] p-0.5 overflow-hidden shrink-0 flex items-center justify-center">
          <img
            src={resolvedAvatar}
            alt={displayName}
            className="w-full h-full object-cover rounded-lg"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = GAME_ASSETS.avatars.avatar2;
            }}
          />
        </div>

        {/* Carved Walnut Nameplate */}
        <div className="relative -ml-2 flex items-center h-8 pl-3.5 pr-3.5 rounded-r-xl wood-capsule min-w-0">
          <span className="font-display font-bold text-xs sm:text-sm text-[#FFF0C7] tracking-wide truncate max-w-[95px] sm:max-w-[140px]">
            {displayName}
          </span>
        </div>
      </div>

      {/* ================= RIGHT: Coin Balance & Settings ================= */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {showOperatorBalance ? (
          <div
            aria-label={`Balance ${formatRupees(operatorBalance!)}`}
            className="relative flex items-center gap-1.5 h-8 sm:h-9 px-2.5 rounded-lg wood-capsule tabular-nums"
          >
            <GoldenStarCoin size={16} />
            <span className="font-display font-bold text-xs text-[#FEF08A]">
              {formatRupees(operatorBalance!)}
            </span>
          </div>
        ) : (
          <div className="relative hidden items-center">
            <button
              type="button"
              onClick={() => undefined}
              aria-label={`Current Balance: ${formatRupees(currentBalance)}.`}
              className="relative flex items-center gap-1.5 h-8 px-2.5 rounded-xl wood-capsule cursor-pointer"
            >
              <GoldenStarCoin size={18} />
              <span className="font-display font-bold text-xs text-white">
                {currentBalance.toFixed(2)}
              </span>
            </button>
          </div>
        )}

        {/* Carved Walnut Settings Button */}
        <button
          type="button"
          onClick={onOpenSettings}
          title="Game Settings"
          aria-label="Game Settings"
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg wood-capsule flex items-center justify-center text-[#FDE68A] hover:brightness-110 active:scale-95 cursor-pointer transition-all shrink-0"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
