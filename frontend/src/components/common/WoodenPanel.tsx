import React from 'react';

interface WoodenPanelProps {
  children: React.ReactNode;
  variant?: 'wood' | 'turquoise' | 'dark' | 'parchment';
  className?: string;
  hangingRopes?: boolean;
  withRivets?: boolean;
  withLeaves?: boolean;
  title?: string;
}

const CORNER_BOLT_POSITIONS = [
  'top-2.5 left-2.5',
  'top-2.5 right-2.5',
  'bottom-2.5 left-2.5',
  'bottom-2.5 right-2.5',
];

/**
 * Carved Luxury Hardwood Tabletop Panel
 * Features subtle satin grain, mitered brass trim, and slotted corner brass screws.
 */
export const WoodenPanel: React.FC<WoodenPanelProps> = ({
  children,
  variant = 'wood',
  className = '',
  hangingRopes = false,
  withRivets = true,
  withLeaves: _withLeaves = false,
  title,
}) => {
  const getThemeStyles = () => {
    switch (variant) {
      case 'turquoise':
        return 'bg-gradient-to-b from-[#0E7490] via-[#0B5563] to-[#083344] border border-[#22D3EE]/50 text-[#FFF0C7]';
      case 'parchment':
        return 'bg-gradient-to-b from-[#FCF6E8] via-[#F7ECDA] to-[#EFE0C3] border-2 border-[#B4691E]/75 text-[#3D1E0B] shadow-[0_16px_36px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.75)]';
      case 'dark':
        return 'bg-gradient-to-b from-[#2B1408] via-[#1B0B03] to-[#110601] border border-[#8A4714]/75 text-[#FFF0C7]';
      case 'wood':
      default:
        return 'wood-panel-texture text-[#FFF0C7]';
    }
  };

  return (
    <div className={`relative w-full select-none ${hangingRopes ? 'pt-3' : ''}`}>
      {/* Subtle Brass Chain Hangers when hangingRopes enabled */}
      {hangingRopes && (
        <div className="absolute top-0 inset-x-10 flex justify-between pointer-events-none z-20" aria-hidden="true">
          <div className="w-1 h-3.5 bg-gradient-to-r from-[#78350F] via-[#FDE047] to-[#78350F] rounded-t-sm" />
          <div className="w-1 h-3.5 bg-gradient-to-r from-[#78350F] via-[#FDE047] to-[#78350F] rounded-t-sm" />
        </div>
      )}

      {/* Main Carved Panel Container */}
      <div
        className={`
          relative w-full
          rounded-2xl sm:rounded-3xl
          ${getThemeStyles()}
          overflow-hidden
          ${className}
        `}
      >
        {/* Subtle Horizontal Timber Sheen */}
        {variant === 'wood' && (
          <svg
            viewBox="0 0 400 300"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none opacity-20 mix-blend-overlay select-none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M 0 38 Q 110 30, 220 40 T 400 34" stroke="#FFF" strokeWidth="1.5" fill="none" opacity="0.32" />
            <path d="M 0 92 Q 130 100, 260 88 T 400 95" stroke="#000" strokeWidth="2" fill="none" opacity="0.4" />
            <path d="M 0 155 Q 100 148, 220 158 T 400 150" stroke="#FFF" strokeWidth="1.2" fill="none" opacity="0.22" />
            <path d="M 0 218 Q 140 226, 270 214 T 400 222" stroke="#000" strokeWidth="2.2" fill="none" opacity="0.42" />
          </svg>
        )}

        {/* Slotted Brushed Brass Corner Screws */}
        {withRivets &&
          CORNER_BOLT_POSITIONS.map((pos) => (
            <div
              key={pos}
              className={`absolute ${pos} w-2.5 h-2.5 rounded-full bg-gradient-to-br from-[#FEF3B2] via-[#EAB308] to-[#78350F] border border-[#2B1103] shadow-[0_1px_3px_rgba(0,0,0,0.75)] pointer-events-none z-20 flex items-center justify-center`}
            >
              <div className="w-1.5 h-[1.5px] bg-[#3B1603]/85 rounded-full" />
            </div>
          ))}

        {/* Optional Header Banner */}
        {title && (
          <div className="text-center -mt-3.5 mb-2 relative z-20">
            <div className="inline-block px-5 py-1 rounded-2xl bg-gradient-to-r from-[#F9C44B] via-[#FFE28A] to-[#F9C44B] border-2 border-[#5A2807] shadow-md">
              <span className="font-display text-sm tracking-wider uppercase text-[#3D210F] drop-shadow-xs font-black">
                {title}
              </span>
            </div>
          </div>
        )}

        {/* Content Container */}
        <div className="relative z-10">
          {children}
        </div>
      </div>
    </div>
  );
};
