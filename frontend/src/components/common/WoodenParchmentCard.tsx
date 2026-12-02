import React from 'react';
import { Pencil } from 'lucide-react';
import { GAME_ASSETS } from '../../assets';

interface WoodenParchmentCardProps {
  children: React.ReactNode;
  avatarUrl?: string | null;
  username?: string;
  onEditUsername?: () => void;
  headerBar?: React.ReactNode;
  className?: string;
}

const CORNER_PIN_POSITIONS = [
  'top-2.5 left-2.5',
  'top-2.5 right-2.5',
  'bottom-2.5 left-2.5',
  'bottom-2.5 right-2.5',
];

/**
 * Hand-Crafted Walnut Frame with Warm Ivory Parchment Interior
 */
export const WoodenParchmentCard: React.FC<WoodenParchmentCardProps> = ({
  children,
  avatarUrl,
  username,
  onEditUsername,
  headerBar,
  className = '',
}) => {
  const resolvedAvatar =
    avatarUrl && avatarUrl.startsWith('http')
      ? avatarUrl
      : GAME_ASSETS.avatars.avatar2;

  const hasAvatarHeader = Boolean(username || avatarUrl);

  return (
    <div className={`relative w-full select-none ${hasAvatarHeader ? 'pt-10' : ''} ${className}`}>
      {/* Outer Carved Walnut Frame (overflow kept visible so avatar crest is never clipped) */}
      <div className="relative w-full rounded-3xl wood-panel-texture p-2.5 sm:p-3 shadow-[0_18px_36px_rgba(0,0,0,0.8)]">
        {/* Clipped Timber Grain Layer */}
        <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none select-none">
          <svg
            viewBox="0 0 400 500"
            preserveAspectRatio="none"
            className="w-full h-full opacity-20 mix-blend-overlay"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M 0 40 Q 110 30, 220 42 T 400 35" stroke="#FFF" strokeWidth="1.5" fill="none" opacity="0.32" />
            <path d="M 0 110 Q 130 120, 260 105 T 400 112" stroke="#000" strokeWidth="2" fill="none" opacity="0.4" />
            <path d="M 0 220 Q 110 212, 230 224 T 400 216" stroke="#FFF" strokeWidth="1.2" fill="none" opacity="0.22" />
            <path d="M 0 340 Q 140 350, 280 335 T 400 344" stroke="#000" strokeWidth="2" fill="none" opacity="0.42" />
          </svg>
        </div>

        {/* Brushed Brass Corner Screws */}
        {CORNER_PIN_POSITIONS.map((pos) => (
          <div
            key={pos}
            className={`absolute ${pos} w-2.5 h-2.5 rounded-full bg-gradient-to-br from-[#FEF3B2] via-[#EAB308] to-[#78350F] border border-[#2B1103] shadow-sm pointer-events-none z-20 flex items-center justify-center`}
          >
            <div className="w-1.5 h-[1.5px] bg-[#3B1603]/85 rounded-full" />
          </div>
        ))}

        {/* Top Arch Crest with Avatar */}
        {hasAvatarHeader && (
          <div className="relative -mt-12 mb-2.5 flex flex-col items-center z-20">
            <div className="relative flex flex-col items-center">
              <div className="relative z-10 w-20 h-20 rounded-full border-[3px] border-[#D99B38] bg-[#160802] shadow-[0_6px_14px_rgba(0,0,0,0.75)] p-0.5 overflow-hidden flex items-center justify-center">
                <img
                  src={resolvedAvatar}
                  alt={username || 'Player Avatar'}
                  className="w-full h-full object-cover rounded-full"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = GAME_ASSETS.avatars.avatar2;
                  }}
                />
              </div>

              {username && (
                <div className="relative z-10 -mt-2 flex items-center gap-1.5">
                  <div className="flex items-center h-7 px-3.5 rounded-full wood-capsule shadow-md">
                    <span className="font-display font-bold text-xs sm:text-sm text-[#FFF0C7] tracking-wide">
                      {username}
                    </span>
                  </div>

                  {onEditUsername && (
                    <button
                      type="button"
                      onClick={onEditUsername}
                      title="Edit Username"
                      aria-label="Edit Username"
                      className="w-7 h-7 rounded-full bg-gradient-to-b from-[#22C55E] to-[#15803D] border border-[#86EFAC]/75 flex items-center justify-center text-white shadow-md hover:brightness-110 active:scale-95 cursor-pointer transition-all"
                    >
                      <Pencil className="w-3.5 h-3.5 stroke-[2.25]" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Optional Custom Header Bar */}
        {headerBar && (
          <div className="relative z-10 -mt-0.5 mb-2 w-full">
            {headerBar}
          </div>
        )}

        {/* Main Ivory Parchment Surface */}
        <div className="relative w-full rounded-2xl bg-gradient-to-b from-[#FCF6E8] to-[#F4E6CA] p-3.5 sm:p-4 border border-[#B4691E]/55 shadow-[inset_0_2px_6px_rgba(90,40,8,0.18)] overflow-hidden">
          <div className="relative z-10">{children}</div>
        </div>
      </div>
    </div>
  );
};
