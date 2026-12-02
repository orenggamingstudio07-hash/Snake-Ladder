import React from 'react';

interface WoodenToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel?: string;
  className?: string;
}

/**
 * 3D Hand-Crafted Mobile Game Wooden Toggle Switch
 * Matches the reference mockup in media_1795181542921_7376c02e.jpg
 */
export const WoodenToggle: React.FC<WoodenToggleProps> = ({
  checked,
  onChange,
  ariaLabel = 'Toggle setting',
  className = '',
}) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={`
        relative w-16 h-8 rounded-full
        transition-all duration-150 cursor-pointer select-none
        border-2 border-[#5C2607]
        shadow-[inset_0_2px_4px_rgba(0,0,0,0.7),0_2px_4px_rgba(0,0,0,0.3)]
        flex items-center
        ${checked ? 'bg-gradient-to-r from-[#15803D] to-[#166534]' : 'bg-gradient-to-r from-[#B91C1C] to-[#991B1B]'}
        ${className}
      `}
    >
      {/* Label Text Inside Track */}
      <span
        className={`
          font-display font-black text-[10px] tracking-wider text-white uppercase drop-shadow
          transition-opacity duration-150 absolute
          ${checked ? 'left-2.5 opacity-100' : 'right-2.5 opacity-100'}
        `}
      >
        {checked ? 'ON' : 'OFF'}
      </span>

      {/* 3D Cream Ivory Wooden Knob */}
      <div
        className={`
          w-6 h-6 rounded-full
          bg-gradient-to-b from-[#FFFDF0] via-[#FCEFC7] to-[#E2D2A4]
          border-2 border-[#5C2607]
          shadow-[0_2px_4px_rgba(0,0,0,0.5),inset_0_1px_2px_rgba(255,255,255,0.8)]
          transition-transform duration-150
          flex items-center justify-center
          absolute top-0.5
          ${checked ? 'translate-x-[34px]' : 'translate-x-1'}
        `}
      >
        <div className="w-1.5 h-1.5 rounded-full bg-[#B89255]/50" />
      </div>
    </button>
  );
};

