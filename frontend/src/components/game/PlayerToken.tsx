import React from 'react';
import { motion } from 'motion/react';
import { squareToPoint, getTokenOffset } from '../../utils/boardCoordinates';
import type { TokenColor } from '../../types';
import { TurnedWoodPawnBody } from './TurnedWoodPawn';
import { getWoodPalette } from './woodPawnPalettes';

interface PlayerTokenProps {
  id: string;
  name: string;
  color: TokenColor;
  position: number;
  isCurrentTurn?: boolean;
  indexOnSquare?: number;
  totalOnSquare?: number;
  overrideCoordinates?: { x: number; y: number } | null;
  slidingPath?: { x: number[]; y: number[] } | null;
  isSliding?: boolean;
  isClimbingLadder?: boolean;
  isKnockedOut?: boolean;
}

/**
 * Photorealistic Lathe-Turned Wooden Game Pawn on the 1200x1200 Board
 */
export const PlayerToken: React.FC<PlayerTokenProps> = React.memo(({
  id,
  name,
  color,
  position,
  isCurrentTurn = false,
  indexOnSquare = 0,
  totalOnSquare = 1,
  overrideCoordinates = null,
  slidingPath = null,
  isSliding = false,
  isClimbingLadder = false,
  isKnockedOut = false,
}) => {
  const basePoint = squareToPoint(position);
  const offset = getTokenOffset(indexOnSquare, totalOnSquare);
  // Keep multi-token offsets compact so all 3D pawns stay neatly inside the 110x110 square
  const compactScale = totalOnSquare >= 3 ? 0.84 : totalOnSquare === 2 ? 0.92 : 1;
  const rawX = overrideCoordinates ? overrideCoordinates.x : basePoint.x + offset.x * compactScale;
  const targetX = position <= 0 && !overrideCoordinates ? Math.max(48, rawX) : rawX;
  const targetY = overrideCoordinates ? overrideCoordinates.y : basePoint.y + offset.y * compactScale + 6;
  const pawnScale = totalOnSquare >= 3 ? 1.0 : totalOnSquare === 2 ? 1.14 : 1.28;

  const cfg = getWoodPalette(color);
  const animX = slidingPath?.x && slidingPath.x.length > 0 ? slidingPath.x : targetX;
  const animY = slidingPath?.y && slidingPath.y.length > 0 ? slidingPath.y : targetY;

  const displayLabel = name.slice(0, 8);
  const pillWidth = Math.max(66, Math.min(104, displayLabel.length * 10 + 20));
  const halfPill = pillWidth / 2;
  const pillHeight = 23;
  const halfHeight = pillHeight / 2;

  return (
    <motion.g
      initial={false}
      style={{ willChange: 'transform' }}
      animate={{
        x: animX,
        y: animY,
        rotate: 0,
        scale: isSliding ? 1.08 : 1,
      }}
      transition={
        isSliding
          ? {
            x: { duration: 1.25, ease: 'linear' },
            y: { duration: 1.25, ease: 'linear' },
            scale: { duration: 0.22, ease: 'easeOut' },
          }
          : isKnockedOut
            ? {
              duration: 0.45,
              ease: 'easeInOut',
            }
            : isClimbingLadder
              ? {
                duration: 0.62,
                ease: [0.32, 0, 0.22, 1],
              }
              : {
                duration: 0.19,
                ease: [0.22, 1, 0.36, 1],
              }
      }
      className={`player-token-cone ${isSliding || isKnockedOut ? 'pointer-events-none z-50 filter drop-shadow-[0_8px_16px_rgba(0,0,0,0.85)]' : ''
        }`}
    >
      <TurnedWoodPawnBody
        uid={`board-${id}-${color}`}
        color={color}
        isCurrentTurn={isCurrentTurn}
        scale={pawnScale}
      />

      {/* Crisp Anchored Player Nameplate Badge */}
      <g transform={`translate(0, ${totalOnSquare > 1 ? -40 : -46})`}>
        <rect
          x={-halfPill}
          y={-halfHeight + 2.5}
          width={pillWidth}
          height={pillHeight}
          rx={halfHeight}
          fill="rgba(0, 0, 0, 0.65)"
        />
        <rect
          x={-halfPill}
          y={-halfHeight}
          width={pillWidth}
          height={pillHeight}
          rx={halfHeight}
          fill={cfg.badgeBg}
          stroke={isCurrentTurn ? '#FDE047' : cfg.badgeBorder}
          strokeWidth={isCurrentTurn ? 2.6 : 1.7}
          filter={isCurrentTurn ? 'drop-shadow(0 0 6px rgba(253, 224, 71, 0.8))' : undefined}
        />
        <rect
          x={-halfPill + 6}
          y={-halfHeight + 2}
          width={pillWidth - 12}
          height={halfHeight * 0.65}
          rx={4}
          fill="#FFFFFF"
          opacity="0.14"
        />
        <path
          d={`M -5 ${halfHeight - 0.5} L 0 ${halfHeight + 5.5} L 5 ${halfHeight - 0.5} Z`}
          fill={isCurrentTurn ? '#FDE047' : cfg.badgeBorder}
        />
        <text
          x="0"
          y="5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="14"
          fontWeight="800"
          fontFamily="'Inter', 'Plus Jakarta Sans', system-ui, sans-serif"
          letterSpacing="0.2px"
          style={{
            paintOrder: 'stroke',
            stroke: 'rgba(0, 0, 0, 0.85)',
            strokeWidth: '2.5px',
            strokeLinejoin: 'round',
          }}
        >
          {displayLabel}
        </text>
      </g>
    </motion.g>
  );
});
