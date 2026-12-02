import React from 'react';
import { GAME_ASSETS } from '../../assets';

interface TabletopCrestProps {
  ariaLabel?: string;
  size?: 'md' | 'lg';
  className?: string;
}

/**
 * Studio-crafted Luxury Tabletop Brand Crest:
 * - Mahogany & brushed brass medallion with sculpted emerald snake, golden-teak ladder,
 *   3D ivory die, crimson & sapphire turned-wood pawns, and walnut "SNAKE & LADDER" nameplate.
 * - Feathered outer emerald edge blends seamlessly into the arena baize backdrop.
 */
export const TabletopCrest: React.FC<TabletopCrestProps> = ({
  ariaLabel = 'Snake & Ladder Logo',
  size = 'lg',
  className = '',
}) => {
  const maxWidth =
    size === 'lg'
      ? 'max-w-[295px] sm:max-w-[335px]'
      : 'max-w-[250px] sm:max-w-[285px]';

  return (
    <div className={`relative w-full ${maxWidth} mx-auto select-none ${className}`}>
      {/* Subtle warm chandelier spotlight behind crest */}
      <div
        className="absolute inset-2 rounded-full blur-2xl pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(251, 191, 36, 0.16) 0%, rgba(16, 185, 129, 0.1) 50%, transparent 76%)',
        }}
      />

      <img
        src={GAME_ASSETS.branding.crest}
        alt={ariaLabel}
        draggable={false}
        className="relative z-10 w-full h-auto mx-auto block object-contain drop-shadow-[0_14px_26px_rgba(0,0,0,0.65)]"
      />
    </div>
  );
};
