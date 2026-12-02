import React from 'react';
import type { TokenColor } from '../../types';

export interface WoodPalette {
  highlight: string;
  mid: string;
  dark: string;
  deep: string;
  collar: string;
  badgeBg: string;
  badgeBorder: string;
  grain: string;
  ring: string;
}

export const WOODEN_PAWN_PALETTES: Record<TokenColor, WoodPalette> = {
  RED: {
    highlight: '#FFA494',
    mid: '#C53030',
    dark: '#821B1B',
    deep: '#3D0707',
    collar: '#F59E0B',
    badgeBg: 'rgba(88, 14, 14, 0.94)',
    badgeBorder: '#FBBF24',
    grain: 'rgba(255, 180, 160, 0.28)',
    ring: '#EF4444',
  },
  YELLOW: {
    highlight: '#FFF3A8',
    mid: '#D97706',
    dark: '#92400E',
    deep: '#3D1702',
    collar: '#FCD34D',
    badgeBg: 'rgba(92, 45, 8, 0.94)',
    badgeBorder: '#FDE047',
    grain: 'rgba(255, 240, 180, 0.32)',
    ring: '#F59E0B',
  },
  GREEN: {
    highlight: '#A7F3D0',
    mid: '#16A34A',
    dark: '#14532D',
    deep: '#03200F',
    collar: '#86EFAC',
    badgeBg: 'rgba(15, 60, 30, 0.94)',
    badgeBorder: '#4ADE80',
    grain: 'rgba(200, 255, 220, 0.28)',
    ring: '#22C55E',
  },
  BLUE: {
    highlight: '#BAE6FD',
    mid: '#2563EB',
    dark: '#1E3A8A',
    deep: '#0B1530',
    collar: '#93C5FD',
    badgeBg: 'rgba(18, 38, 90, 0.94)',
    badgeBorder: '#60A5FA',
    grain: 'rgba(210, 235, 255, 0.28)',
    ring: '#3B82F6',
  },
};

export const getWoodPalette = (color?: string): WoodPalette => {
  const key = (color || 'RED').toUpperCase() as TokenColor;
  return WOODEN_PAWN_PALETTES[key] || WOODEN_PAWN_PALETTES.RED;
};

interface TurnedWoodPawnBodyProps {
  uid: string;
  color?: string;
  isCurrentTurn?: boolean;
  scale?: number;
}

/**
 * Shared 3D Lathe-Turned Hardwood Pawn Artwork (SVG <g> centered at origin 0,0).
 * Used both inside the 1200x1200 GameBoard SVG (`PlayerToken`) and standalone `<TurnedWoodPawnIcon>`.
 */
export const TurnedWoodPawnBody: React.FC<TurnedWoodPawnBodyProps> = ({
  uid,
  color = 'RED',
  isCurrentTurn = false,
  scale = 1,
}) => {
  const cfg = getWoodPalette(color);
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '-');
  const headGradId = `wood-head-grad-${safeUid}`;
  const bodyGradId = `wood-body-grad-${safeUid}`;
  const baseGradId = `wood-base-grad-${safeUid}`;
  const collarGradId = `wood-collar-grad-${safeUid}`;

  return (
    <g transform={`scale(${scale})`}>
      <defs>
        <radialGradient id={headGradId} cx="34%" cy="28%" r="68%">
          <stop offset="0%" stopColor={cfg.highlight} />
          <stop offset="38%" stopColor={cfg.mid} />
          <stop offset="82%" stopColor={cfg.dark} />
          <stop offset="100%" stopColor={cfg.deep} />
        </radialGradient>

        <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={cfg.highlight} stopOpacity="0.85" />
          <stop offset="28%" stopColor={cfg.mid} />
          <stop offset="78%" stopColor={cfg.dark} />
          <stop offset="100%" stopColor={cfg.deep} />
        </linearGradient>

        <linearGradient id={baseGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={cfg.mid} />
          <stop offset="40%" stopColor={cfg.highlight} />
          <stop offset="80%" stopColor={cfg.dark} />
          <stop offset="100%" stopColor={cfg.deep} />
        </linearGradient>

        <linearGradient id={collarGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={cfg.highlight} />
          <stop offset="45%" stopColor={cfg.collar} />
          <stop offset="85%" stopColor={cfg.dark} />
          <stop offset="100%" stopColor={cfg.deep} />
        </linearGradient>
      </defs>

      {/* Active Turn Gold Ring */}
      {isCurrentTurn && (
        <g>
          <ellipse
            cx="0"
            cy="23"
            rx="27"
            ry="11"
            fill="none"
            stroke="#FBBF24"
            strokeWidth="3"
            opacity="0.95"
          />
          <ellipse cx="0" cy="23" rx="23" ry="9" fill="rgba(251, 191, 36, 0.18)" />
        </g>
      )}

      {/* Ambient & Contact Shadows */}
      <ellipse cx="1" cy="23" rx="22" ry="7.5" fill="rgba(0, 0, 0, 0.38)" />
      <ellipse cx="0" cy="21.5" rx="17" ry="5.5" fill="rgba(8, 3, 1, 0.68)" />

      {/* Lower Tiered Hardwood Base */}
      <ellipse
        cx="0"
        cy="19"
        rx="18.5"
        ry="6"
        fill={`url(#${baseGradId})`}
        stroke={cfg.deep}
        strokeWidth="1.2"
      />
      <path
        d="M -17.5 18 C -17.5 14.5 -13.5 12.5 -11.5 12.5 L 11.5 12.5 C 13.5 12.5 17.5 14.5 17.5 18 Z"
        fill={`url(#${baseGradId})`}
        stroke={cfg.deep}
        strokeWidth="1"
      />
      <path
        d="M -16 17.5 Q 0 14 16 17.5"
        stroke={cfg.highlight}
        strokeWidth="1.2"
        fill="none"
        opacity="0.8"
      />
      <ellipse
        cx="0"
        cy="12.5"
        rx="13.5"
        ry="4.2"
        fill={`url(#${baseGradId})`}
        stroke={cfg.deep}
        strokeWidth="0.8"
      />

      {/* Waisted Lathe-Turned Stem */}
      <path
        d="M -13 12.5 C -12 6 -7 -1 -5.5 -7 L 5.5 -7 C 7 -1 12 6 13 12.5 Z"
        fill={`url(#${bodyGradId})`}
        stroke={cfg.deep}
        strokeWidth="1.2"
      />

      {/* Chiseled Lathe Grooves */}
      <path d="M -11 8 Q 0 10.5 11 8" stroke={cfg.deep} strokeWidth="1" fill="none" opacity="0.55" />
      <path d="M -8.5 2 Q 0 4 8.5 2" stroke={cfg.deep} strokeWidth="0.8" fill="none" opacity="0.45" />

      {/* Vertical Wood Grain Striations */}
      <path
        d="M -6.5 11 C -5.5 5 -3 0 -2 -6"
        stroke={cfg.grain}
        strokeWidth="1.2"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M 3.5 11 C 2.5 5 1 0 0 -6"
        stroke={cfg.grain}
        strokeWidth="1"
        fill="none"
        strokeLinecap="round"
        opacity="0.75"
      />

      {/* Satin Lacquer Highlight */}
      <path
        d="M -10 10 C -9 5 -5 -1 -3.5 -6"
        stroke={cfg.highlight}
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
        opacity="0.85"
      />

      {/* Carved Neck Collar Ring */}
      <ellipse
        cx="0"
        cy="-8"
        rx="9.5"
        ry="3.4"
        fill={`url(#${collarGradId})`}
        stroke={cfg.deep}
        strokeWidth="1"
      />
      <path
        d="M -8.5 -8 Q 0 -9.5 8.5 -8"
        stroke={cfg.highlight}
        strokeWidth="1.1"
        fill="none"
        opacity="0.85"
      />

      {/* Spherical Turned Finial Head */}
      <circle
        cx="0"
        cy="-21.5"
        r="9.5"
        fill={`url(#${headGradId})`}
        stroke={cfg.deep}
        strokeWidth="1.2"
      />
      <ellipse
        cx="-3"
        cy="-25"
        rx="3.5"
        ry="2.2"
        transform="rotate(-28, -3, -25)"
        fill="rgba(255, 255, 255, 0.75)"
      />
      <path
        d="M -7.5 -22 C -7 -27 -2 -29.5 3 -29"
        stroke={cfg.highlight}
        strokeWidth="1.4"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
      <circle cx="0" cy="-30.8" r="1.4" fill={cfg.collar} stroke={cfg.deep} strokeWidth="0.6" />
    </g>
  );
};

interface TurnedWoodPawnIconProps {
  uid: string;
  color?: string;
  width?: number;
  height?: number;
  isCurrentTurn?: boolean;
  className?: string;
}

/**
 * Standalone HTML SVG icon rendering the exact same 3D turned hardwood board pawn.
 */
export const TurnedWoodPawnIcon: React.FC<TurnedWoodPawnIconProps> = ({
  uid,
  color = 'RED',
  width = 24,
  height = 29,
  isCurrentTurn = false,
  className = '',
}) => (
  <svg
    width={width}
    height={height}
    viewBox="-26 -35 52 65"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`select-none pointer-events-none shrink-0 ${className}`}
    aria-hidden="true"
  >
    <TurnedWoodPawnBody uid={uid} color={color} isCurrentTurn={isCurrentTurn} />
  </svg>
);
