import React from 'react';
import { BOARD_CONSTANTS } from '../../utils/boardCoordinates';

interface TileData {
  square: number;
  x: number;
  y: number;
  rowTop: number;
  col: number;
  isLight: boolean;
  shadeShift: number;
  isTurnSquare: boolean;
}

const buildTiles = (): TileData[] => {
  const tiles: TileData[] = [];
  const { GRID_ORIGIN_X, GRID_ORIGIN_Y, CELL_SIZE } = BOARD_CONSTANTS;

  for (let square = 1; square <= 100; square++) {
    const rowFromBottom = Math.floor((square - 1) / 10);
    const rowTop = 9 - rowFromBottom;
    const colInRow = (square - 1) % 10;
    const col = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;

    const x = GRID_ORIGIN_X + col * CELL_SIZE;
    const y = GRID_ORIGIN_Y + rowTop * CELL_SIZE;
    const isLight = (rowTop + col) % 2 === 0;
    const shadeShift = ((square * 7 + rowTop * 3) % 3) - 1;
    const isTurnSquare = square < 100 && square % 10 === 0;

    tiles.push({
      square,
      x,
      y,
      rowTop,
      col,
      isLight,
      shadeShift,
      isTurnSquare,
    });
  }

  return tiles;
};

const BOARD_TILES = buildTiles();

const FRAME_CORNER_BRASS_NAILS = [
  { cx: 22, cy: 22 },
  { cx: 1178, cy: 22 },
  { cx: 22, cy: 1178 },
  { cx: 1178, cy: 1178 },
];

/**
 * Artisanal Carved Hardwood & Inlaid Marquetry Board Surface (1200x1200 SVG):
 * - Multi-stepped walnut/mahogany outer frame with organic fractal wood-grain shader,
 *   45-degree mitered corners, carved oak bead molding, and brushed brass inner fillet
 * - Alternating maple/birch and toasted teak parquetry tiles with dual-axis wood grain,
 *   3D chamfered bevels, dark inlay grout seams, and letterpress-carved numbers
 * - Authentic inset directional frame shadows, overhead warm sunlight bloom, and
 *   brass-framed Start (Sq 1) & Golden Crown Victory (Sq 100) inlays
 */
export const BoardSurface: React.FC = React.memo(() => {
  const { GRID_ORIGIN_X, GRID_ORIGIN_Y, CELL_SIZE } = BOARD_CONSTANTS;
  const gridSpan = CELL_SIZE * 10; // 1100

  return (
    <g className="board-surface-layer" aria-hidden="true">
      <defs>
        {/* Procedural Organic Hardwood Grain Filter (Horizontal Fiber) */}
        <filter id="board-wood-fiber-h" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.012 0.16"
            numOctaves="3"
            seed="17"
            result="noise"
          />
          <feColorMatrix
            type="matrix"
            values="0.28 0 0 0 0.16  0.14 0 0 0 0.06  0.04 0 0 0 0.01  0 0 0 0.22 0"
            in="noise"
            result="grain"
          />
          <feComposite in="grain" in2="SourceGraphic" operator="over" />
        </filter>

        {/* Fine Parquetry Tile Grain Overlay */}
        <pattern
          id="board-parquet-grain-h"
          width="110"
          height="55"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 0 9 Q 32 5 64 10 T 110 8 M 0 24 Q 38 28 76 22 T 110 25 M 0 41 Q 28 37 62 43 T 110 40"
            fill="none"
            stroke="#592A0A"
            strokeWidth="0.95"
            opacity="0.16"
          />
          <path
            d="M 0 16 Q 45 12 85 18 T 110 15 M 0 33 Q 42 36 88 31 T 110 34"
            fill="none"
            stroke="#FFF5DF"
            strokeWidth="0.7"
            opacity="0.14"
          />
        </pattern>

        <pattern
          id="board-parquet-grain-v"
          width="55"
          height="110"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 10 0 Q 6 34 11 68 T 9 110 M 27 0 Q 32 40 25 78 T 28 110 M 44 0 Q 40 30 46 65 T 43 110"
            fill="none"
            stroke="#421D06"
            strokeWidth="0.95"
            opacity="0.18"
          />
          <path
            d="M 18 0 Q 14 44 20 86 T 17 110 M 36 0 Q 40 38 34 82 T 37 110"
            fill="none"
            stroke="#FDE7C2"
            strokeWidth="0.65"
            opacity="0.1"
          />
        </pattern>

        {/* Outer Frame Walnut Gradient */}
        <linearGradient id="board-frame-base" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9E561E" />
          <stop offset="32%" stopColor="#70360F" />
          <stop offset="72%" stopColor="#4B2107" />
          <stop offset="100%" stopColor="#280F02" />
        </linearGradient>

        {/* Stepped Oak Molding Bead */}
        <linearGradient id="board-molding-oak" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E3A456" />
          <stop offset="45%" stopColor="#9C571E" />
          <stop offset="100%" stopColor="#3E1A05" />
        </linearGradient>

        {/* Brushed Brass Inner Fillet */}
        <linearGradient id="board-brass-trim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="28%" stopColor="#D97706" />
          <stop offset="56%" stopColor="#FDE68A" />
          <stop offset="82%" stopColor="#92400E" />
          <stop offset="100%" stopColor="#451A03" />
        </linearGradient>

        {/* Light Tile (Warm Satin Maple / Birch) */}
        <linearGradient id="tile-light-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF5DD" />
          <stop offset="52%" stopColor="#F3DDB0" />
          <stop offset="100%" stopColor="#DCBA81" />
        </linearGradient>

        {/* Dark Tile (Rich Toasted Teak / Caramel Walnut) */}
        <linearGradient id="tile-dark-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E3B36E" />
          <stop offset="52%" stopColor="#C88E46" />
          <stop offset="100%" stopColor="#A66A29" />
        </linearGradient>

        {/* Square 100 Victory Tile Burnished Gold */}
        <radialGradient id="tile-100-grad" cx="46%" cy="42%" r="68%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="42%" stopColor="#FBBF24" />
          <stop offset="82%" stopColor="#C26D0A" />
          <stop offset="100%" stopColor="#78350F" />
        </radialGradient>

        {/* Square 1 Start Tile Deep Jade Wood Inlay */}
        <radialGradient id="tile-1-grad" cx="46%" cy="42%" r="68%">
          <stop offset="0%" stopColor="#ECFDF5" />
          <stop offset="48%" stopColor="#93E5BE" />
          <stop offset="100%" stopColor="#1F8A5B" />
        </radialGradient>

        {/* Raised Frame Directional Inner Shadows */}
        <linearGradient id="frame-shadow-top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#120601" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#120601" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="frame-shadow-left" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#120601" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#120601" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="frame-shadow-bot" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#120601" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#120601" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="frame-shadow-right" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stopColor="#120601" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#120601" stopOpacity="0" />
        </linearGradient>

        {/* Overhead Sunlight Bloom & Subtle Vignette */}
        <radialGradient id="board-sunlight-sheen" cx="28%" cy="22%" r="74%">
          <stop offset="0%" stopColor="#FFFBE8" stopOpacity="0.2" />
          <stop offset="48%" stopColor="#FFF6D6" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#1A0902" stopOpacity="0.24" />
        </radialGradient>

        <radialGradient id="board-brass-stud" cx="35%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="45%" stopColor="#EAB308" />
          <stop offset="88%" stopColor="#92400E" />
          <stop offset="100%" stopColor="#3B1603" />
        </radialGradient>

        <clipPath id="board-grid-clip">
          <rect
            x={GRID_ORIGIN_X}
            y={GRID_ORIGIN_Y}
            width={gridSpan}
            height={gridSpan}
            rx="4"
          />
        </clipPath>
      </defs>

      {/* =====================================================================
          1. MULTI-STEPPED CARVED HARDWOOD OUTER FRAME
          ===================================================================== */}
      <rect x="0" y="0" width="1200" height="1200" fill="url(#board-frame-base)" />
      <rect
        x="0"
        y="0"
        width="1200"
        height="1200"
        fill="url(#board-frame-base)"
        filter="url(#board-wood-fiber-h)"
        opacity="0.72"
      />

      {/* Stepped Oak Picture-Frame Molding Ring */}
      <rect
        x="14"
        y="14"
        width="1172"
        height="1172"
        rx="14"
        fill="none"
        stroke="url(#board-molding-oak)"
        strokeWidth="5"
        opacity="0.75"
      />
      <rect
        x="18"
        y="18"
        width="1164"
        height="1164"
        rx="11"
        fill="none"
        stroke="#220C02"
        strokeWidth="2.4"
        opacity="0.68"
      />

      {/* Outer Frame 3D Chamfer Highlights & Shadows */}
      <path d="M 4 1196 L 4 4 L 1196 4" fill="none" stroke="#F8C884" strokeWidth="4" opacity="0.46" />
      <path d="M 1196 4 L 1196 1196 L 4 1196" fill="none" stroke="#140601" strokeWidth="5.5" opacity="0.68" />

      {/* 45-Degree Mitered Woodworking Corner Seams */}
      <g stroke="#1E0B02" strokeWidth="2.4" opacity="0.65">
        <line x1="0" y1="0" x2={GRID_ORIGIN_X} y2={GRID_ORIGIN_Y} />
        <line x1="1200" y1="0" x2={GRID_ORIGIN_X + gridSpan} y2={GRID_ORIGIN_Y} />
        <line x1="0" y1="1200" x2={GRID_ORIGIN_X} y2={GRID_ORIGIN_Y + gridSpan} />
        <line x1="1200" y1="1200" x2={GRID_ORIGIN_X + gridSpan} y2={GRID_ORIGIN_Y + gridSpan} />
      </g>

      {/* Subtle Brushed Brass Corner Frame Pins */}
      {FRAME_CORNER_BRASS_NAILS.map((pin, idx) => (
        <g key={`frame-pin-${idx}`}>
          <circle cx={pin.cx + 1} cy={pin.cy + 1.5} r="5.5" fill="#140601" opacity="0.55" />
          <circle
            cx={pin.cx}
            cy={pin.cy}
            r="5.2"
            fill="url(#board-brass-stud)"
            stroke="#2B1103"
            strokeWidth="1"
          />
          <line
            x1={pin.cx - 3}
            y1={pin.cy - 1}
            x2={pin.cx + 3}
            y2={pin.cy + 1}
            stroke="#3B1603"
            strokeWidth="1"
            opacity="0.7"
          />
        </g>
      ))}

      {/* Recessed Inner Cove & Brushed Brass Inlay Fillet */}
      <rect
        x={GRID_ORIGIN_X - 10}
        y={GRID_ORIGIN_Y - 10}
        width={gridSpan + 20}
        height={gridSpan + 20}
        rx="8"
        fill="#1F0B02"
      />
      <rect
        x={GRID_ORIGIN_X - 6}
        y={GRID_ORIGIN_Y - 6}
        width={gridSpan + 12}
        height={gridSpan + 12}
        rx="6"
        fill="none"
        stroke="url(#board-brass-trim)"
        strokeWidth="4.4"
      />

      {/* =====================================================================
          2. 10x10 INLAID WOODEN PARQUETRY TILES (49..1149, exact 110x110 grid)
          ===================================================================== */}
      <g clipPath="url(#board-grid-clip)">
        {/* Dark Walnut Grout Bed */}
        <rect
          x={GRID_ORIGIN_X}
          y={GRID_ORIGIN_Y}
          width={gridSpan}
          height={gridSpan}
          fill="#3E1B06"
        />

        {BOARD_TILES.map((tile) => {
          const isWin = tile.square === 100;
          const isStart = tile.square === 1;
          const fillUrl = isWin
            ? 'url(#tile-100-grad)'
            : isStart
            ? 'url(#tile-1-grad)'
            : tile.isLight
            ? 'url(#tile-light-grad)'
            : 'url(#tile-dark-grad)';

          return (
            <g key={tile.square}>
              {/* Inlaid Tile Block */}
              <rect
                x={tile.x + 1.3}
                y={tile.y + 1.3}
                width={CELL_SIZE - 2.6}
                height={CELL_SIZE - 2.6}
                rx="3.5"
                fill={fillUrl}
              />

              {/* Alternating Grain Direction (Parquetry Craftsmanship) */}
              <rect
                x={tile.x + 1.3}
                y={tile.y + 1.3}
                width={CELL_SIZE - 2.6}
                height={CELL_SIZE - 2.6}
                rx="3.5"
                fill={
                  tile.isLight
                    ? 'url(#board-parquet-grain-h)'
                    : 'url(#board-parquet-grain-v)'
                }
              />

              {/* Subtle Organic Timber Stain Shift */}
              {tile.shadeShift !== 0 && !isWin && !isStart && (
                <rect
                  x={tile.x + 1.3}
                  y={tile.y + 1.3}
                  width={CELL_SIZE - 2.6}
                  height={CELL_SIZE - 2.6}
                  rx="3.5"
                  fill={tile.shadeShift > 0 ? '#FFF7E6' : '#4A1F05'}
                  opacity={tile.shadeShift > 0 ? 0.08 : 0.06}
                />
              )}

              {/* 3D Chamfered Tile Bevel (top/left catchlight + bottom/right shade) */}
              <path
                d={`M ${tile.x + 3.2} ${tile.y + CELL_SIZE - 3.2} V ${tile.y + 3.2} H ${tile.x + CELL_SIZE - 3.2}`}
                fill="none"
                stroke="#FFF9EB"
                strokeWidth="1.7"
                opacity={isWin ? 0.72 : 0.52}
              />
              <path
                d={`M ${tile.x + CELL_SIZE - 2.6} ${tile.y + 3.2} V ${tile.y + CELL_SIZE - 2.6} H ${tile.x + 3.2}`}
                fill="none"
                stroke="#3E1A05"
                strokeWidth="1.9"
                opacity="0.38"
              />

              {/* Square 1: Brass-Trimmed Carved Jade START Plaque */}
              {isStart && (
                <g opacity="0.92">
                  <rect
                    x={tile.x + 15}
                    y={tile.y + 66}
                    width="80"
                    height="24"
                    rx="6"
                    fill="#064E3B"
                    stroke="url(#board-brass-trim)"
                    strokeWidth="1.8"
                  />
                  <text
                    x={tile.x + 55}
                    y={tile.y + 82.5}
                    textAnchor="middle"
                    fill="#FEF9C3"
                    fontSize="13.5"
                    fontWeight="900"
                    letterSpacing="1.3"
                  >
                    START
                  </text>
                </g>
              )}

              {/* Square 100: Burnished Golden Crown & Victory Halo */}
              {isWin && (
                <g transform={`translate(${tile.x + 55}, ${tile.y + 67})`}>
                  <circle cx="0" cy="0" r="28" fill="#FEF08A" opacity="0.28" />
                  <path
                    d="M -22 12 L -26 -8 L -11 2 L 0 -14 L 11 2 L 26 -8 L 22 12 Z"
                    fill="#78350F"
                    stroke="#FEF9C3"
                    strokeWidth="1.9"
                    strokeLinejoin="round"
                  />
                  <rect x="-22" y="13.5" width="44" height="5.5" rx="2.5" fill="#451A03" />
                  <circle cx="-26" cy="-9" r="2.8" fill="#FEF08A" />
                  <circle cx="0" cy="-15.5" r="3.2" fill="#FEF08A" />
                  <circle cx="26" cy="-9" r="2.8" fill="#FEF08A" />
                  <circle cx="0" cy="4" r="2.6" fill="#EF4444" stroke="#FEF08A" strokeWidth="0.9" />
                </g>
              )}

              {/* Subtle Engraved Upward Turn Chevron at Row Ends (10, 20, ..., 90) */}
              {tile.isTurnSquare && (
                <path
                  d={`M ${tile.x + 83} ${tile.y + 92} L ${tile.x + 92} ${tile.y + 79} L ${tile.x + 101} ${tile.y + 92}`}
                  fill="none"
                  stroke="#4E2207"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.34"
                />
              )}

              {/* Letterpress Carved Square Number (crisp bevel emboss + dark walnut ink) */}
              <text
                x={tile.x + 11.6}
                y={tile.y + 33.1}
                fill="#FFF8E6"
                fontSize={tile.square === 100 ? '23' : '25'}
                fontWeight="800"
                fontFamily="'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"
                opacity="0.52"
              >
                {tile.square}
              </text>
              <text
                x={tile.x + 11}
                y={tile.y + 31.8}
                fill={isWin ? '#4A1802' : isStart ? '#043828' : '#3A1906'}
                fontSize={tile.square === 100 ? '23' : '25'}
                fontWeight="800"
                fontFamily="'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"
              >
                {tile.square}
              </text>
            </g>
          );
        })}

        {/* Subtle Directional Inner Shadows Cast by Raised Frame */}
        <rect
          x={GRID_ORIGIN_X}
          y={GRID_ORIGIN_Y}
          width={gridSpan}
          height="24"
          fill="url(#frame-shadow-top)"
        />
        <rect
          x={GRID_ORIGIN_X}
          y={GRID_ORIGIN_Y}
          width="22"
          height={gridSpan}
          fill="url(#frame-shadow-left)"
        />
        <rect
          x={GRID_ORIGIN_X}
          y={GRID_ORIGIN_Y + gridSpan - 18}
          width={gridSpan}
          height="18"
          fill="url(#frame-shadow-bot)"
        />
        <rect
          x={GRID_ORIGIN_X + gridSpan - 18}
          y={GRID_ORIGIN_Y}
          width="18"
          height={gridSpan}
          fill="url(#frame-shadow-right)"
        />

        {/* Warm Overhead Sunlight Bloom & Natural Board Vignette */}
        <rect
          x={GRID_ORIGIN_X}
          y={GRID_ORIGIN_Y}
          width={gridSpan}
          height={gridSpan}
          fill="url(#board-sunlight-sheen)"
        />
      </g>
    </g>
  );
});
