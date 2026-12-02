import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';

export type GameButtonVariant = 'wood' | 'teak' | 'green' | 'turquoise' | 'gold' | 'red';

interface GameButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: GameButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  isLoading?: boolean;
  icon?: React.ReactNode;
  badge?: string;
  withRivets?: boolean;
  withHangingRopes?: boolean;
}

/**
 * Hand-crafted 2D Cartoon Mobile Game Wooden Plank
 * Uses organic SVG splines for real horizontal wood grain, knots, chiseled notches, golden-bamboo rim, and brass bolts.
 */
const RealisticWoodPlankSVG: React.FC<{
  variant: GameButtonVariant;
  withRivets?: boolean;
  isPressed?: boolean;
}> = ({ variant, withRivets = true, isPressed = false }) => {
  // Gradients for base timber face
  const getGradients = () => {
    switch (variant) {
      case 'teak':
        return {
          faceTop: '#8C4419',
          faceMid: '#682F0D',
          faceDeep: '#451D06',
          faceBottom: '#290F03',
          outerRim: '#C97B22',
          groove: '#1C0802',
          underbelly: '#140501',
          grainLight: 'rgba(255, 224, 165, 0.16)',
          grainDark: 'rgba(20, 6, 1, 0.42)',
        };
      case 'green':
        return {
          faceTop: '#24944E',
          faceMid: '#187039',
          faceDeep: '#104D27',
          faceBottom: '#083017',
          outerRim: '#6EE7B7',
          groove: '#062612',
          underbelly: '#041A0C',
          grainLight: 'rgba(209, 250, 229, 0.2)',
          grainDark: 'rgba(4, 24, 10, 0.45)',
        };
      case 'turquoise':
        return {
          faceTop: '#14B8A6',
          faceMid: '#0F8B7E',
          faceDeep: '#0A5E56',
          faceBottom: '#053B36',
          outerRim: '#5EEAD4',
          groove: '#042421',
          underbelly: '#021816',
          grainLight: 'rgba(204, 251, 241, 0.2)',
          grainDark: 'rgba(2, 25, 23, 0.45)',
        };
      case 'gold':
        return {
          faceTop: '#FBBF24',
          faceMid: '#D97706',
          faceDeep: '#92400E',
          faceBottom: '#592306',
          outerRim: '#FEF08A',
          groove: '#3A1B02',
          underbelly: '#261201',
          grainLight: 'rgba(255, 248, 200, 0.24)',
          grainDark: 'rgba(50, 25, 2, 0.4)',
        };
      case 'red':
        return {
          faceTop: '#DC2626',
          faceMid: '#B91C1C',
          faceDeep: '#7F1D1D',
          faceBottom: '#450A0A',
          outerRim: '#FCA5A5',
          groove: '#300404',
          underbelly: '#200202',
          grainLight: 'rgba(255, 200, 200, 0.18)',
          grainDark: 'rgba(40, 2, 2, 0.48)',
        };
      case 'wood':
      default:
        return {
          faceTop: '#7D3B12',
          faceMid: '#59270A',
          faceDeep: '#3A1705',
          faceBottom: '#210B02',
          outerRim: '#C97B22',
          groove: '#1C0802',
          underbelly: '#140501',
          grainLight: 'rgba(255, 224, 165, 0.16)',
          grainDark: 'rgba(22, 7, 2, 0.45)',
        };
    }
  };

  const g = getGradients();
  const faceY = isPressed ? 7 : 3;
  const faceHeight = 58;
  const underbellyY = 62;

  const idPrefix = `plank_${variant}_${isPressed ? 'p' : 'n'}`;

  return (
    <svg
      viewBox="0 0 380 72"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Main Wood Face Gradient */}
        <linearGradient id={`${idPrefix}_face`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={g.faceTop} />
          <stop offset="22%" stopColor={g.faceMid} />
          <stop offset="65%" stopColor={g.faceDeep} />
          <stop offset="100%" stopColor={g.faceBottom} />
        </linearGradient>

        {/* Outer Carved Golden Bamboo Bevel Rim */}
        <linearGradient id={`${idPrefix}_rim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF4BC" />
          <stop offset="35%" stopColor={g.outerRim} />
          <stop offset="100%" stopColor="#8A4808" />
        </linearGradient>

        {/* Brass Rivet Outer Rim */}
        <radialGradient id={`${idPrefix}_brassOuter`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFF2A8" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#78350F" />
        </radialGradient>

        {/* Brass Rivet Inner Core */}
        <radialGradient id={`${idPrefix}_brassInner`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFE066" />
          <stop offset="70%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </radialGradient>
      </defs>

      {/* 1. Heavy Timber 3D Underbelly (Physical Plank Thickness) */}
      <path
        d={`M 14 ${underbellyY - 10} Q 14 70 32 70 L 348 70 Q 366 70 366 ${underbellyY - 10} Z`}
        fill={g.underbelly}
      />

      {/* 2. Outer Carved Golden Bamboo / Timber Bevel Frame */}
      <rect
        x="6"
        y={faceY}
        width="368"
        height={faceHeight}
        rx="18"
        fill={`url(#${idPrefix}_rim)`}
        stroke="#421B05"
        strokeWidth="1.5"
      />

      {/* 3. Recessed Chiseled Inner Groove */}
      <rect
        x="9"
        y={faceY + 3}
        width="362"
        height={faceHeight - 6}
        rx="15"
        fill={g.groove}
      />

      {/* 4. Main Timber Plank Face */}
      <rect
        x="11"
        y={faceY + 4}
        width="358"
        height={faceHeight - 8}
        rx="14"
        fill={`url(#${idPrefix}_face)`}
      />

      {/* 5. Sunlit Chiseled Top Bevel Highlight */}
      <path
        d={`M 26 ${faceY + 6} L 354 ${faceY + 6}`}
        stroke="rgba(255, 245, 195, 0.55)"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* 6. Subtle Satin Wood Fiber Sheen (clean chamfered plank finish) */}
      <path
        d={`M 16 ${faceY + 15} Q 190 ${faceY + 11}, 364 ${faceY + 15}`}
        stroke={g.grainLight}
        strokeWidth="1.2"
        fill="none"
      />
      <path
        d={`M 14 ${faceY + 28} Q 190 ${faceY + 32}, 366 ${faceY + 28}`}
        stroke={g.grainDark}
        strokeWidth="1.4"
        fill="none"
      />
      <path
        d={`M 18 ${faceY + 42} Q 190 ${faceY + 39}, 364 ${faceY + 42}`}
        stroke={g.grainDark}
        strokeWidth="1.2"
        fill="none"
      />

      {/* 9. Hammered Golden Brass Bolts on Left and Right Ends */}
      {withRivets && (
        <>
          {/* Left Bolt */}
          <g transform={`translate(28, ${faceY + 25})`}>
            {/* Bolt drop shadow */}
            <circle cx="0" cy="1.5" r="7" fill="#140601" opacity="0.75" />
            {/* Brass Outer Rim */}
            <circle cx="0" cy="0" r="6" fill={`url(#${idPrefix}_brassOuter)`} stroke="#4A1E05" strokeWidth="0.8" />
            {/* Brass Inner Core */}
            <circle cx="0" cy="0" r="4.2" fill={`url(#${idPrefix}_brassInner)`} />
            {/* Screw Slot */}
            <line x1="-2.8" y1="0" x2="2.8" y2="0" stroke="#381502" strokeWidth="1.4" strokeLinecap="round" />
          </g>

          {/* Right Bolt */}
          <g transform={`translate(352, ${faceY + 25})`}>
            {/* Bolt drop shadow */}
            <circle cx="0" cy="1.5" r="7" fill="#140601" opacity="0.75" />
            {/* Brass Outer Rim */}
            <circle cx="0" cy="0" r="6" fill={`url(#${idPrefix}_brassOuter)`} stroke="#4A1E05" strokeWidth="0.8" />
            {/* Brass Inner Core */}
            <circle cx="0" cy="0" r="4.2" fill={`url(#${idPrefix}_brassInner)`} />
            {/* Screw Slot */}
            <line x1="-2.8" y1="0" x2="2.8" y2="0" stroke="#381502" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        </>
      )}
    </svg>
  );
};

export const GameButton: React.FC<GameButtonProps> = ({
  children,
  variant = 'wood',
  size = 'md',
  fullWidth = true,
  isLoading = false,
  icon,
  badge,
  withRivets = true,
  withHangingRopes = false,
  className = '',
  disabled,
  ...props
}) => {
  const [isPressed, setIsPressed] = useState(false);

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'h-[42px] sm:h-[44px] text-xs sm:text-sm px-4';
      case 'lg':
        return 'h-[64px] sm:h-[70px] text-base sm:text-lg px-7';
      case 'md':
      default:
        return 'h-[48px] sm:h-[52px] text-sm sm:text-base px-5';
    }
  };

  return (
    <div className={`relative ${fullWidth ? 'w-full' : 'inline-block'} ${withHangingRopes ? 'pt-2' : ''}`}>
      {/* Subtle Brass Mounting Studs */}
      {withHangingRopes && (
        <div className="absolute top-0 inset-x-12 flex justify-between pointer-events-none z-10" aria-hidden="true">
          <div className="w-1 h-2.5 bg-gradient-to-b from-[#78350F] to-[#FDE047] rounded-t-sm" />
          <div className="w-1 h-2.5 bg-gradient-to-b from-[#78350F] to-[#FDE047] rounded-t-sm" />
        </div>
      )}

      <button
        disabled={disabled || isLoading}
        onMouseDown={() => setIsPressed(true)}
        onMouseUp={() => setIsPressed(false)}
        onMouseLeave={() => setIsPressed(false)}
        onTouchStart={() => setIsPressed(true)}
        onTouchEnd={() => setIsPressed(false)}
        className={`
          relative group cursor-pointer select-none
          ${fullWidth ? 'w-full' : 'inline-flex'}
          font-display tracking-wider uppercase
          flex items-center justify-center gap-3
          ${getSizeClasses()}
          transition-transform duration-75
          disabled:opacity-60 disabled:cursor-not-allowed
          ${isPressed ? 'translate-y-1' : ''}
          filter drop-shadow-[0_8px_14px_rgba(0,0,0,0.7)]
          ${className}
        `}
        {...props}
      >
        {/* Authentic SVG Hardwood Plank Graphic */}
        <RealisticWoodPlankSVG
          variant={variant}
          withRivets={withRivets && size !== 'sm'}
          isPressed={isPressed}
        />

        {/* 3D Wax Ribbon Badge */}
        {badge && (
          <span className="absolute -top-1 -right-1 z-20 px-3 py-0.5 rounded-full bg-gradient-to-r from-[#E63946] via-[#DC2626] to-[#991B1B] border-2 border-[#FFE28A] text-[10px] font-black text-white uppercase tracking-wider shadow-lg drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
            {badge}
          </span>
        )}

        {/* Button Inner Content */}
        <div className="relative z-10 flex items-center justify-center gap-2 sm:gap-2.5 w-full px-4 sm:px-6">
          {isLoading ? (
            <Loader2 className="h-6 w-6 animate-spin text-[#FFF4D4]" />
          ) : (
            <>
              {icon && (
                <span className="shrink-0 filter drop-shadow-[0_3px_5px_rgba(0,0,0,0.9)]">
                  {icon}
                </span>
              )}
              <span className="font-display font-black text-[#FFF4D4] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] tracking-wide text-center">
                {children}
              </span>
            </>
          )}
        </div>
      </button>
    </div>
  );
};
