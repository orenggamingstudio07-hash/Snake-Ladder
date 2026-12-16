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
