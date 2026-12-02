import React, { useMemo } from 'react';
import { GAME_ASSETS } from '../../assets';

export type BackgroundVariant = 'jungle' | 'wooden' | 'arena';

interface JungleBackgroundProps {
  variant?: BackgroundVariant;
  children?: React.ReactNode;
  showFireflies?: boolean;
  className?: string;
}

/**
 * Photorealistic Emerald Baize & Brass Casino Tabletop Backdrop (`arena` variant)
 * paired with subtle toned jungle/wooden variants for menu screens.
 */
export const JungleBackground: React.FC<JungleBackgroundProps> = ({
  variant = 'jungle',
  children,
  showFireflies = true,
  className = '',
}) => {
  const bgImage =
    variant === 'wooden'
      ? GAME_ASSETS.backgrounds.wooden
      : GAME_ASSETS.backgrounds.jungle;

  // Deterministic fireflies for decorative menu screens only
  const fireflies = useMemo(() => {
    return Array.from({ length: 12 }).map((_, i) => ({
      id: i,
      left: `${(i * 7 + 5) % 92}%`,
      bottom: `${(i * 8 + 10) % 85}%`,
      size: 3.5 + (i % 4) * 1.4,
      delay: `${(i * 0.7) % 5}s`,
      duration: `${4 + (i % 4) * 1.5}s`,
      color: i % 3 === 0 ? '#F9C44B' : i % 3 === 1 ? '#80D923' : '#12CFC0',
    }));
  }, []);

  if (variant === 'arena') {
    return (
      <div
        className={`relative w-full h-full overflow-hidden select-none bg-[#031912] ${className}`}
      >
        {/* 1. Deep Emerald Casino-Baize Spotlight Gradient */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 85% 70% at 50% 44%, #0E543D 0%, #073828 42%, #031D14 76%, #010D09 100%)',
          }}
        />

        {/* 2. Overhead Warm Dealer-Lamp Specular Halo Behind Board */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(251, 191, 36, 0.085) 0%, rgba(16, 185, 129, 0.08) 38%, transparent 72%)',
          }}
        />

        {/* 3. Woven Wool-Felt Micro-Texture + Fine Champagne-Gold Table Pinstripes */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            {/* Crossed Wool Baize Cloth Weave */}
            <pattern
              id="arena-baize-weave"
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 0 3 H 6 M 3 0 V 6"
                stroke="#A7F3D0"
                strokeWidth="0.45"
                opacity="0.065"
              />
              <circle cx="1.5" cy="1.5" r="0.5" fill="#000000" opacity="0.16" />
              <circle cx="4.5" cy="4.5" r="0.5" fill="#FFFFFF" opacity="0.035" />
            </pattern>

            {/* Felt Micro-Noise Film */}
            <filter id="arena-felt-grain" x="0%" y="0%" width="100%" height="100%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.72"
                numOctaves="2"
                seed="9"
                result="feltNoise"
              />
              <feColorMatrix
                type="matrix"
                values="0 0 0 0 0.05  0 0 0 0 0.28  0 0 0 0 0.18  0 0 0 0.14 0"
                in="feltNoise"
              />
            </filter>
          </defs>

          <rect width="100%" height="100%" fill="url(#arena-baize-weave)" />
          <rect width="100%" height="100%" filter="url(#arena-felt-grain)" opacity="0.65" />

          {/* Recessed Subtle Gold Casino-Table Pinstripe Frame */}
          <rect
            x="10"
            y="10"
            width="calc(100% - 20px)"
            height="calc(100% - 20px)"
            rx="22"
            fill="none"
            stroke="#D99B38"
            strokeWidth="1"
            opacity="0.18"
          />
          <rect
            x="15"
            y="15"
            width="calc(100% - 30px)"
            height="calc(100% - 30px)"
            rx="18"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="0.6"
            opacity="0.1"
          />
        </svg>

        {/* 4. Subtle Dark Perimeter Edge Shadow (gives tactile table pit depth) */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 68px rgba(0, 0, 0, 0.72)',
          }}
        />

        {/* Screen Content */}
        <div className="relative z-10 w-full h-full flex flex-col">
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden select-none ${className}`}>
      {/* Background Graphic Layer */}
      <img
        src={bgImage}
        alt="Jungle background"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
        loading="eager"
      />

      {/* Atmospheric deep-emerald contrast vignette (tones down bright cartoon edges) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(4, 24, 17, 0.25) 0%, rgba(2, 14, 10, 0.72) 100%)',
        }}
      />

      {/* Subtle Jungle Fireflies */}
      {showFireflies && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          {fireflies.map((f) => (
            <span
              key={f.id}
              className="firefly"
              style={{
                left: f.left,
                bottom: f.bottom,
                width: `${f.size}px`,
                height: `${f.size}px`,
                backgroundColor: f.color,
                boxShadow: `0 0 ${f.size * 2}px ${f.size}px ${f.color}88`,
                animationDelay: f.delay,
                animationDuration: f.duration,
              }}
            />
          ))}
        </div>
      )}

      {/* Screen Content */}
      <div className="relative z-10 w-full h-full flex flex-col">
        {children}
      </div>
    </div>
  );
};
