import React from 'react';
import { squareToPoint } from '../../utils/boardCoordinates';

interface CollectibleItem {
  square: number;
  type: 'coin' | 'bag' | 'potion' | 'card';
}

const ITEMS: CollectibleItem[] = [
  // Gold Coins
  { square: 5, type: 'coin' },
  { square: 12, type: 'coin' },
  { square: 26, type: 'coin' },
  { square: 48, type: 'coin' },
  { square: 59, type: 'coin' },
  { square: 75, type: 'coin' },
  { square: 84, type: 'coin' },
  { square: 93, type: 'coin' },

  // Blue Gem Bags
  { square: 17, type: 'bag' },
  { square: 44, type: 'bag' },
  { square: 66, type: 'bag' },
  { square: 82, type: 'bag' },
  { square: 95, type: 'bag' },

  // Magic Potions
  { square: 24, type: 'potion' },
  { square: 52, type: 'potion' },
  { square: 74, type: 'potion' },

  // Cards
  { square: 32, type: 'card' },
  { square: 45, type: 'card' },
  { square: 78, type: 'card' },
  { square: 97, type: 'card' },
];

/**
 * High-definition vector collectibles matching the reference game board
 */
export const CollectiblesOverlay: React.FC = () => {
  return (
    <g className="collectibles-overlay" aria-label="Collectibles">
      {ITEMS.map((item) => {
        const pt = squareToPoint(item.square);
        // Place item in center of square
        const x = pt.x;
        const y = pt.y + 6;

        if (item.type === 'coin') {
          return (
            <g key={`coin-${item.square}`} transform={`translate(${x}, ${y})`}>
              <circle cx="0" cy="2" r="15" fill="rgba(0,0,0,0.3)" />
              <circle cx="0" cy="0" r="14" fill="#D97706" />
              <circle cx="0" cy="0" r="12" fill="#FBBF24" />
              <circle cx="0" cy="0" r="9" fill="#FDE68A" stroke="#B45309" strokeWidth="1" />
              <text
                x="0"
                y="4"
                textAnchor="middle"
                fontSize="11"
                fontWeight="900"
                fill="#92400E"
                fontFamily="sans-serif"
              >
                ★
              </text>
            </g>
          );
        }

        if (item.type === 'bag') {
          return (
            <g key={`bag-${item.square}`} transform={`translate(${x}, ${y})`}>
              <ellipse cx="0" cy="8" rx="14" ry="4" fill="rgba(0,0,0,0.25)" />
              {/* Bag Body */}
              <path
                d="M-13 8 C-14 0 -10 -4 -6 -6 L6 -6 C10 -4 14 0 13 8 C12 12 8 14 0 14 C-8 14 -12 12 -13 8 Z"
                fill="#0EA5E9"
                stroke="#0369A1"
                strokeWidth="1.2"
              />
              {/* Gold Tie */}
              <rect x="-7" y="-7" width="14" height="2.5" rx="1" fill="#F59E0B" />
              {/* Top Frill */}
              <path d="M-6 -7 L-9 -12 L-3 -9 L0 -13 L3 -9 L9 -12 L6 -7 Z" fill="#38BDF8" />
              {/* Gold Emblem on pouch */}
              <circle cx="0" cy="4" r="3.5" fill="#FDE047" stroke="#CA8A04" strokeWidth="0.8" />
            </g>
          );
        }

        if (item.type === 'potion') {
          return (
            <g key={`potion-${item.square}`} transform={`translate(${x}, ${y})`}>
              <ellipse cx="0" cy="8" rx="12" ry="3.5" fill="rgba(0,0,0,0.25)" />
              {/* Round Flask Body */}
              <circle cx="0" cy="2" r="11" fill="#A7F3D0" stroke="#047857" strokeWidth="1.2" />
              <circle cx="0" cy="2" r="8" fill="#10B981" opacity="0.85" />
              {/* Flask Neck & Cork */}
              <rect x="-3.5" y="-11" width="7" height="6" fill="#A7F3D0" stroke="#047857" strokeWidth="1" />
              <rect x="-4.5" y="-14" width="9" height="3.5" rx="1" fill="#92400E" stroke="#451A03" strokeWidth="0.8" />
              {/* Little Key charm on string */}
              <path d="M4 -7 L9 -3 L7 0 L10 2" stroke="#F59E0B" strokeWidth="1.2" fill="none" />
            </g>
          );
        }

        if (item.type === 'card') {
          return (
            <g key={`card-${item.square}`} transform={`translate(${x}, ${y}) rotate(-6)`}>
              <rect x="-10" y="-12" width="20" height="26" rx="3" fill="rgba(0,0,0,0.25)" transform="translate(1, 2)" />
              <rect x="-10" y="-12" width="20" height="26" rx="3" fill="#881337" stroke="#FDA4AF" strokeWidth="1" />
              <rect x="-8" y="-10" width="16" height="22" rx="2" fill="#4C0519" />
              <circle cx="0" cy="1" r="5" fill="#E11D48" stroke="#F43F5E" strokeWidth="0.8" />
              <text x="0" y="4" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#FFE4E6">
                ⚔
              </text>
            </g>
          );
        }

        return null;
      })}
    </g>
  );
};
