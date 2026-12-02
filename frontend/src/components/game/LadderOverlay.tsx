import React from 'react';
import { squareToPoint } from '../../utils/boardCoordinates';
import {
  REFERENCE_LADDER_VISUALS,
  type LadderVisual,
} from '../../config/referenceBoardConfig';

interface LadderOverlayProps {
  activeLadderBase?: number | null;
  ladders?: LadderVisual[];
}

/**
 * Large, Handcrafted Realistic 3D Hardwood & Bamboo Ladder:
 * - Bold tabletop proportions (44-50px span, thick 11-13px sculpted rails, sturdy 10-12px rungs)
 * - Subtle grounded base flare with interpolated rail paths and clipped wood-grain / bamboo fiber shading
 * - Through-tenon protruding rung tips with cut end-grain bevels and recessed inner mortise shadows
 * - Wooden: carved teak/walnut rails, organic grain streaks, beveled timber caps, and flush oak dowel pins
 * - Golden bamboo: lacquered honey-bamboo culms, raised bulging node joints, and crossed hemp twine lashings
 */
const RealisticLadder: React.FC<{
  ladder: LadderVisual;
  isActive: boolean;
}> = ({ ladder, isActive }) => {
  const base = squareToPoint(ladder.from);
  const top = squareToPoint(ladder.to);

  const dx = top.x - base.x;
  const dy = top.y - base.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return null;

  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const rotation = angleDeg + 90;

  // Substantial scale so every rung, grain streak, dowel, and rope lashing reads crisply
  const width = Math.max(44, ladder.width);
  const halfW = width / 2;
  const topHalfW = halfW * 0.94;
  const botHalfW = halfW * 1.06;

  const railW = Math.max(10.8, Math.min(13.2, width * 0.255));
  const rungH = Math.max(9.8, Math.min(12.2, railW * 0.92));
  const railExt = 15;
  const railTopY = -distance - railExt;
  const railBotY = railExt;
  const railHeight = railBotY - railTopY;

  const rungSpacing = 44;
  const rungCount = Math.max(2, Math.floor(distance / rungSpacing));
  const startOffset = (distance - (rungCount - 1) * rungSpacing) / 2;
  const rungs = Array.from(
    { length: rungCount },
    (_, i) => startOffset + i * rungSpacing
  );

  // Bamboo node joints halfway between rungs
  const bambooNodes: number[] = [];
  for (let i = 0; i < rungs.length - 1; i++) {
    bambooNodes.push((rungs[i] + rungs[i + 1]) / 2);
  }

  // World-space shadow offset (+5, +7) converted into ladder local coordinates
  const rad = (-rotation * Math.PI) / 180;
  const shadowX = 5 * Math.cos(rad) - 7 * Math.sin(rad);
  const shadowY = 5 * Math.sin(rad) + 7 * Math.cos(rad);

  const isGolden = ladder.variant === 'golden';
  const prefix = `ladder-${ladder.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`;

  const railGradId = `${prefix}-rail`;
  const rungGradId = `${prefix}-rung`;
  const pegGradId = `${prefix}-peg`;
  const ropeGradId = `${prefix}-rope`;

  const outerHalfAt = (y: number): number => {
    const t = Math.max(0, Math.min(1, (y - railTopY) / railHeight));
    return topHalfW + (botHalfW - topHalfW) * t;
  };

  const railCenterXAt = (side: -1 | 1, y: number): number =>
    side * (outerHalfAt(y) - railW / 2);

  const buildRailPath = (side: -1 | 1, inset = 0): string => {
    const r = Math.max(2, railW / 2 - inset);
    const capYTop = railTopY + inset + r;
    const capYBot = railBotY - inset - r;

    const topOut = side * (outerHalfAt(capYTop) - inset);
    const topIn = side * (outerHalfAt(capYTop) - railW + inset);
    const botOut = side * (outerHalfAt(capYBot) - inset);
    const botIn = side * (outerHalfAt(capYBot) - railW + inset);

    const topMid = (topOut + topIn) / 2;
    const botMid = (botOut + botIn) / 2;

    if (side < 0) {
      return `M ${topOut.toFixed(2)} ${capYTop.toFixed(2)} Q ${topMid.toFixed(2)} ${(railTopY + inset - r * 0.45).toFixed(2)}, ${topIn.toFixed(2)} ${capYTop.toFixed(2)} L ${botIn.toFixed(2)} ${capYBot.toFixed(2)} Q ${botMid.toFixed(2)} ${(railBotY - inset + r * 0.45).toFixed(2)}, ${botOut.toFixed(2)} ${capYBot.toFixed(2)} Z`;
    }
    return `M ${topIn.toFixed(2)} ${capYTop.toFixed(2)} Q ${topMid.toFixed(2)} ${(railTopY + inset - r * 0.45).toFixed(2)}, ${topOut.toFixed(2)} ${capYTop.toFixed(2)} L ${botOut.toFixed(2)} ${capYBot.toFixed(2)} Q ${botMid.toFixed(2)} ${(railBotY - inset + r * 0.45).toFixed(2)}, ${botIn.toFixed(2)} ${capYBot.toFixed(2)} Z`;
  };

  const rails: Array<{ side: -1 | 1; key: string; clipId: string }> = [
    { side: -1, key: 'left', clipId: `${prefix}-clip-left` },
    { side: 1, key: 'right', clipId: `${prefix}-clip-right` },
  ];

  // Natural wood grain striations
  const grainSteps = Math.max(4, Math.floor(distance / 72));
  const grainSegments = Array.from({ length: grainSteps }, (_, i) => {
    const segY = railTopY + ((i + 0.5) / grainSteps) * railHeight;
    return { segY, drift: i % 2 === 0 ? 1.8 : -1.8 };
  });

  return (
    <g
      transform={`translate(${base.x}, ${base.y}) rotate(${rotation})`}
      style={
        isActive
          ? { filter: 'drop-shadow(0 0 16px rgba(245,158,11,0.95))' }
          : undefined
      }
    >
      <defs>
        {/* 1. Cylindrical Hardwood / Honey Bamboo Rail Gradient */}
        <linearGradient id={railGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          {isGolden ? (
            <>
              <stop offset="0%" stopColor="#5C2A05" />
              <stop offset="22%" stopColor="#C97E10" />
              <stop offset="48%" stopColor="#FEE57F" />
              <stop offset="76%" stopColor="#B4620A" />
              <stop offset="100%" stopColor="#3B1802" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#260E03" />
              <stop offset="20%" stopColor="#7C3C14" />
              <stop offset="46%" stopColor="#D18842" />
              <stop offset="78%" stopColor="#692E0D" />
              <stop offset="100%" stopColor="#1E0A02" />
            </>
          )}
        </linearGradient>

        {/* 2. Cylindrical Turned Rung Gradient */}
        <linearGradient id={rungGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          {isGolden ? (
            <>
              <stop offset="0%" stopColor="#FEF5BA" />
              <stop offset="28%" stopColor="#E6A01F" />
              <stop offset="76%" stopColor="#9E5209" />
              <stop offset="100%" stopColor="#421C03" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#EAB06A" />
              <stop offset="26%" stopColor="#A65A24" />
              <stop offset="78%" stopColor="#5C280B" />
              <stop offset="100%" stopColor="#210B02" />
            </>
          )}
        </linearGradient>

        {/* 3. Hardwood Dowel Pin Gradient */}
        <radialGradient id={pegGradId} cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#F5CA90" />
          <stop offset="55%" stopColor="#9B5825" />
          <stop offset="100%" stopColor="#331303" />
        </radialGradient>

        {/* 4. Natural Hemp / Jute Twine Gradient */}
        <linearGradient id={ropeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF0C7" />
          <stop offset="48%" stopColor="#CE9E5F" />
          <stop offset="100%" stopColor="#653E17" />
        </linearGradient>

        {rails.map((r) => (
          <clipPath key={r.clipId} id={r.clipId}>
            <path d={buildRailPath(r.side, 0.9)} />
          </clipPath>
        ))}
      </defs>

      {/* =====================================================================
          1. WORLD-ALIGNED SOFT CAST DROP SHADOW ONTO BOARD TILES
          ===================================================================== */}
      <g transform={`translate(${shadowX.toFixed(2)}, ${shadowY.toFixed(2)})`} opacity="0.32">
        {rails.map((r) => (
          <path key={`shadow-${r.key}`} d={buildRailPath(r.side, 0)} fill="#040201" />
        ))}
        {rungs.map((rY, idx) => {
          const hOut = outerHalfAt(-rY) + 1.8;
          return (
            <rect
              key={`shadow-rung-${idx}`}
              x={-hOut}
              y={-rY - rungH / 2}
              width={hOut * 2}
              height={rungH}
              rx={rungH * 0.42}
              fill="#040201"
            />
          );
        })}
      </g>

      {/* =====================================================================
          2. TURNED CYLINDRICAL RUNGS & THROUGH-TENON PROTRUDING TIPS
          ===================================================================== */}
      {rungs.map((rY, idx) => {
        const y = -rY;
        const hOut = outerHalfAt(y);
        const hInner = hOut - railW;
        const tenonOverhang = 2.4;

        return (
          <g key={`rung-${idx}`}>
            {/* Soft Drop Shadow Cast Downward Beneath Rung */}
            <rect
              x={-hInner - 1}
              y={y - rungH / 2 + 2.2}
              width={(hInner + 1) * 2}
              height={rungH}
              rx={rungH * 0.4}
              fill="#060201"
              opacity="0.36"
            />

            {/* Protruding Chamfered Rung Tenon Tips on Outer Face of Rails */}
            <rect
              x={-hOut - tenonOverhang}
              y={y - rungH * 0.36}
              width={tenonOverhang + 2}
              height={rungH * 0.72}
              rx={2}
              fill={isGolden ? '#854007' : '#4E2208'}
              stroke="#1E0A02"
              strokeWidth="0.9"
            />
            <rect
              x={hOut - 2}
              y={y - rungH * 0.36}
              width={tenonOverhang + 2}
              height={rungH * 0.72}
              rx={2}
              fill={isGolden ? '#854007' : '#4E2208'}
              stroke="#1E0A02"
              strokeWidth="0.9"
            />

            {/* Rung Outer Carved Bevel */}
            <rect
              x={-hInner - 2}
              y={y - rungH / 2}
              width={(hInner + 2) * 2}
              height={rungH}
              rx={rungH * 0.38}
              fill={isGolden ? '#421C03' : '#210B02'}
            />

            {/* Rung 3D Turned Timber / Bamboo Core */}
            <rect
              x={-hInner - 1}
              y={y - rungH / 2 + 1}
              width={(hInner + 1) * 2}
              height={rungH - 2}
              rx={(rungH - 2) * 0.38}
              fill={`url(#${rungGradId})`}
            />

            {/* Turned Wood Grain Striations */}
            <path
              d={`M ${-hInner + 2} ${y - 1.2} H ${hInner - 2}`}
              stroke={isGolden ? '#78350F' : '#381404'}
              strokeWidth="0.75"
              opacity="0.32"
            />
            <path
              d={`M ${-hInner + 3} ${y + 1.6} H ${hInner - 3}`}
              stroke={isGolden ? '#78350F' : '#381404'}
              strokeWidth="0.65"
              opacity="0.24"
            />

            {/* Satin Top Reflection Along Rung */}
            <path
              d={`M ${-hInner + 2} ${y - rungH * 0.25} H ${hInner - 2}`}
              stroke={isGolden ? '#FEF9C3' : '#FDE8C4'}
              strokeWidth="1.25"
              strokeLinecap="round"
              opacity="0.4"
            />

            {/* Recessed Mortise Shadow Where Rung Sockets into Left & Right Rails */}
            <ellipse
              cx={-hInner + 0.5}
              cy={y}
              rx="1.8"
              ry={rungH * 0.44}
              fill="#120601"
              opacity="0.6"
            />
            <ellipse
              cx={hInner - 0.5}
              cy={y}
              rx="1.8"
              ry={rungH * 0.44}
              fill="#120601"
              opacity="0.6"
            />

            {/* Bamboo Center Node Ring on Golden Rungs */}
            {isGolden && (
              <g>
                <line
                  x1={-0.8}
                  y1={y - rungH / 2 + 0.9}
                  x2={-0.8}
                  y2={y + rungH / 2 - 0.9}
                  stroke="#522304"
                  strokeWidth="1.6"
                  opacity="0.78"
                />
                <line
                  x1={0.9}
                  y1={y - rungH / 2 + 1.3}
                  x2={0.9}
                  y2={y + rungH / 2 - 1.3}
                  stroke="#FEF3B2"
                  strokeWidth="0.85"
                  opacity="0.55"
                />
              </g>
            )}
          </g>
        );
      })}

      {/* =====================================================================
          3. CHUNKY CARVED HARDWOOD OR BAMBOO SIDE RAILS & JOINERY
          ===================================================================== */}
      {rails.map((rail) => (
        <g key={rail.key}>
          {/* Outer Dark Carved Frame */}
          <path
            d={buildRailPath(rail.side, 0)}
            fill={isGolden ? '#421C03' : '#210B02'}
          />

          {/* Main 3D Cylindrical Timber / Bamboo Body */}
          <path
            d={buildRailPath(rail.side, 1)}
            fill={`url(#${railGradId})`}
          />

          {/* Clipped Interior Wood Grain & Satin Varnish Reflection */}
          <g clipPath={`url(#${rail.clipId})`}>
            {grainSegments.map((gSeg, gIdx) => {
              const cx = railCenterXAt(rail.side, gSeg.segY);
              return (
                <path
                  key={`${rail.key}-grain-${gIdx}`}
                  d={`M ${cx - gSeg.drift} ${gSeg.segY - 28} Q ${cx + gSeg.drift} ${gSeg.segY}, ${cx - gSeg.drift * 0.6} ${gSeg.segY + 28}`}
                  fill="none"
                  stroke={isGolden ? '#78350F' : '#2A0F03'}
                  strokeWidth="0.85"
                  strokeLinecap="round"
                  opacity={isGolden ? 0.24 : 0.36}
                />
              );
            })}

            {/* Continuous Satin Varnish Ridge Highlight */}
            <path
              d={`M ${(railCenterXAt(rail.side, railTopY + 6) - railW * 0.08).toFixed(2)} ${railTopY + 6} L ${(railCenterXAt(rail.side, railBotY - 6) - railW * 0.08).toFixed(2)} ${railBotY - 6}`}
              stroke={isGolden ? '#FEF9C3' : '#FDE8C4'}
              strokeWidth="1.65"
              strokeLinecap="round"
              opacity="0.28"
            />
          </g>

          {/* Rounded End-Grain Timber / Hollow Bamboo Cane Caps */}
          <ellipse
            cx={railCenterXAt(rail.side, railTopY + 4.5)}
            cy={railTopY + 4.5}
            rx={railW * 0.34}
            ry={2.2}
            fill={isGolden ? '#2A1002' : '#4A1F08'}
            stroke={isGolden ? '#B4620A' : '#8A461B'}
            strokeWidth="0.75"
            opacity="0.9"
          />
          <ellipse
            cx={railCenterXAt(rail.side, railBotY - 4.5)}
            cy={railBotY - 4.5}
            rx={railW * 0.34}
            ry={2.2}
            fill={isGolden ? '#381603' : '#351504'}
            stroke={isGolden ? '#B4620A' : '#7C3C14'}
            strokeWidth="0.75"
            opacity="0.85"
          />

          {/* Golden Bamboo: Raised Bulging Culm Node Rings Between Rungs */}
          {isGolden &&
            bambooNodes.map((nY, nIdx) => {
              const ny = -nY;
              const nCx = railCenterXAt(rail.side, ny);
              return (
                <g key={`${rail.key}-node-${nIdx}`}>
                  <rect
                    x={nCx - railW / 2 - 1}
                    y={ny - 2.6}
                    width={railW + 2}
                    height={5.2}
                    rx={2.2}
                    fill="#5C2A05"
                  />
                  <rect
                    x={nCx - railW / 2 - 0.3}
                    y={ny - 1.5}
                    width={railW + 0.6}
                    height={3}
                    rx={1.3}
                    fill="#EAB308"
                    opacity="0.9"
                  />
                  <line
                    x1={nCx - railW * 0.36}
                    y1={ny - 0.8}
                    x2={nCx + railW * 0.36}
                    y2={ny - 0.8}
                    stroke="#FEF9C3"
                    strokeWidth="0.8"
                    opacity="0.72"
                  />
                </g>
              );
            })}

          {/* Rung-to-Rail Hardware: Crossed Hemp Lashings (Bamboo) or Oak Dowel Pins (Hardwood) */}
          {rungs.map((rY, rIdx) => {
            const y = -rY;
            const rCx = railCenterXAt(rail.side, y);
            const rLeft = rCx - railW / 2;
            const rRight = rCx + railW / 2;

            return isGolden ? (
              <g key={`${rail.key}-lash-${rIdx}`}>
                {/* Dark Shadow Beneath Hemp Wrapping */}
                <path
                  d={`M ${rLeft - 0.5} ${y - 5.2} L ${rRight + 0.5} ${y + 5.2} M ${rRight + 0.5} ${y - 5.2} L ${rLeft - 0.5} ${y + 5.2}`}
                  stroke="#260E02"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  opacity="0.68"
                />
                {/* Crossed Natural Hemp Rope Strands */}
                <path
                  d={`M ${rLeft} ${y - 4.8} L ${rRight} ${y + 4.8} M ${rRight} ${y - 4.8} L ${rLeft} ${y + 4.8}`}
                  stroke={`url(#${ropeGradId})`}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                {/* Center Cinch Collar Band */}
                <rect
                  x={rLeft - 0.6}
                  y={y - 1.5}
                  width={railW + 1.2}
                  height={3}
                  rx={1.3}
                  fill={`url(#${ropeGradId})`}
                  stroke="#421C03"
                  strokeWidth="0.55"
                />
              </g>
            ) : (
              <g key={`${rail.key}-peg-${rIdx}`}>
                <circle
                  cx={rCx}
                  cy={y}
                  r={3.2}
                  fill="#190801"
                  opacity="0.72"
                />
                <circle
                  cx={rCx}
                  cy={y}
                  r={2.5}
                  fill={`url(#${pegGradId})`}
                  stroke="#260E03"
                  strokeWidth="0.55"
                />
                <circle
                  cx={rCx - 0.6}
                  cy={y - 0.6}
                  r={0.65}
                  fill="#FDE8C4"
                  opacity="0.65"
                />
              </g>
            );
          })}
        </g>
      ))}

      {/* =====================================================================
          4. ACTIVE LADDER CLIMBING HIGHLIGHT
          ===================================================================== */}
      {isActive && (
        <g>
          <circle
            cx="0"
            cy="0"
            r="34"
            fill="rgba(245,158,11,0.22)"
            stroke="#F59E0B"
            strokeWidth="3.2"
          />
          <circle cx="0" cy="0" r="14" fill="#FEF08A" opacity="0.65" />
        </g>
      )}
    </g>
  );
};

export const LadderOverlay: React.FC<LadderOverlayProps> = React.memo(({
  activeLadderBase,
  ladders = REFERENCE_LADDER_VISUALS,
}) => {
  return (
    <g
      className="ladders-vector-overlay"
      aria-label="Ladders"
      data-ladder-count={ladders.length}
    >
      {ladders.map((ladder) => (
        <RealisticLadder
          key={ladder.id}
          ladder={ladder}
          isActive={activeLadderBase === ladder.from}
        />
      ))}
    </g>
  );
});

export type { LadderVisual };
