import React from 'react';

interface HangingTitleProps {
  title: string;
  subtitle?: string;
  variant?: 'turquoise' | 'wood' | 'gold';
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const HangingTitle: React.FC<HangingTitleProps> = ({
  title,
  subtitle,
  variant = 'turquoise',
  className = '',
  size = 'md',
}) => {
  const getPlaqueGradient = () => {
    switch (variant) {
      case 'wood':
        return 'from-[#C97B32] via-[#B96A23] to-[#7A3A0B] border-[#441D05]';
      case 'gold':
        return 'from-[#FDE68A] via-[#F9C44B] to-[#D97706] border-[#78350F]';
      case 'turquoise':
      default:
        return 'from-[#22E5D6] via-[#12CFC0] to-[#0A887E] border-[#044742]';
    }
  };

  const getTextSize = () => {
    switch (size) {
      case 'sm':
        return 'text-lg sm:text-xl py-1 px-4';
      case 'lg':
        return 'text-2xl sm:text-3xl py-2 px-8';
      case 'md':
      default:
        return 'text-xl sm:text-2xl py-1.5 px-6';
    }
  };

  return (
    <div className={`relative flex flex-col items-center justify-center pt-4 select-none ${className}`}>
      {/* Hanging Ropes & Ceiling Mount */}
      <div className="absolute top-0 inset-x-0 flex justify-center gap-24 pointer-events-none" aria-hidden="true">
        <div className="w-2.5 h-5 bg-gradient-to-b from-[#4A240A] via-[#854518] to-[#4A240A] border-x border-[#2E1404] shadow-sm rounded-t-sm" />
        <div className="w-2.5 h-5 bg-gradient-to-b from-[#4A240A] via-[#854518] to-[#4A240A] border-x border-[#2E1404] shadow-sm rounded-t-sm" />
      </div>

      {/* Decorative Wooden Plaque */}
      <div
        className={`relative bg-gradient-to-b ${getPlaqueGradient()} border-[1.5px] border-[#C97B22]/85 rounded-2xl shadow-[0_8px_18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,224,165,0.28),inset_0_-2px_4px_rgba(0,0,0,0.5)] flex flex-col items-center justify-center ${getTextSize()}`}
      >
        {/* Brass Mounting Rings */}
        <div className="absolute -top-1.5 left-6 w-2.5 h-2.5 rounded-full border border-[#FBBF24] bg-[#2B1103]" />
        <div className="absolute -top-1.5 right-6 w-2.5 h-2.5 rounded-full border border-[#FBBF24] bg-[#2B1103]" />

        {/* Title Text */}
        <h1 className="font-display font-bold tracking-wide uppercase text-[#FFF0C7] text-game-title text-center leading-tight">
          {title}
        </h1>

        {/* Optional Subtitle */}
        {subtitle && (
          <span className="text-[11px] font-semibold text-[#FDE68A]/90 tracking-wide mt-0.5">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
};

