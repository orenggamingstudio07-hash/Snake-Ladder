import React from 'react';

interface WoodenTitlePlaqueProps {
  title: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Carved Hardwood & Brushed Brass Title Plaque
 */
export const WoodenTitlePlaque: React.FC<WoodenTitlePlaqueProps> = ({
  title,
  className = '',
  size = 'md',
}) => {
  const isSm = size === 'sm';

  return (
    <div className={`relative inline-flex items-center justify-center select-none ${className}`}>
      <div
        className={`
          relative
          ${isSm ? 'px-4 py-1 sm:px-5 rounded-xl border' : 'px-7 py-1.5 sm:px-9 sm:py-2 rounded-2xl border-[1.5px]'}
          wood-capsule
          flex items-center justify-center gap-2.5
          border-[#C97B22]/85
        `}
        style={{
          boxShadow:
            '0 6px 14px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,224,165,0.28), inset 0 -2px 4px rgba(0,0,0,0.6)',
        }}
      >
        <span className="w-1.5 h-1.5 rotate-45 bg-[#FBBF24] border border-[#4A1E05] shrink-0" aria-hidden="true" />
        <h1
          className={`
            font-display font-bold
            ${isSm ? 'text-xs sm:text-sm tracking-wider' : 'text-lg sm:text-xl tracking-wider'}
            text-[#FDE68A]
            uppercase
          `}
          style={{
            textShadow: '0 1.5px 0 #1C0A02, 0 3px 6px rgba(0,0,0,0.65)',
          }}
        >
          {title}
        </h1>
        <span className="w-1.5 h-1.5 rotate-45 bg-[#FBBF24] border border-[#4A1E05] shrink-0" aria-hidden="true" />
      </div>
    </div>
  );
};
