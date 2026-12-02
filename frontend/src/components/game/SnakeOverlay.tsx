import React from 'react';
import { squareToPoint } from '../../utils/boardCoordinates';
import {
  buildRealSnakeGeometry,
  type RealSnakeGeometry,
} from '../../utils/snakePath';
import {
  REFERENCE_SNAKE_VISUALS,
  type SnakeVisual,
} from '../../config/referenceBoardConfig';

interface SnakeOverlayProps {
  activeSnakeHead?: number | null;
  snakes?: SnakeVisual[];
}

interface RealisticSnakeHeadProps {
  x: number;
  y: number;
  angleDeg: number;
  color: string;
  belly: string;
  spots: string;
  outline: string;
  thickness: number;
  isActive: boolean;
  snakeId: string;
}

/**
 * Sculpted Anatomical Viper / Python Head:
 * - Predatory lanceolate skull tapering from muscular quadrate jaw lobes through
 *   sunken cheeks into a realistic bluntly rounded rostral snout
 * - Layered 3D lower jaw / sub-labial lip rim + rostral tongue notch
 * - True anatomical crown shields (parietal, frontal, prefrontal, internasal)
 *   and dark post-ocular predator stripes sweeping back along the jaw
 * - Overhanging sculpted supraocular brow ridges casting shadow onto recessed
 *   amber-gold reptilian eyes with sharp vertical slit pupils & wet catchlights
 * - Articulated tapered crimson forked tongue emerging beneath the rostral snout
 */
const RealisticSnakeHead: React.FC<RealisticSnakeHeadProps> = ({
  x,
  y,
  angleDeg,
  color,
  belly,
  spots,
  outline,
  thickness,
  isActive,
  snakeId,
}) => {
  const scale = Math.max(0.88, Math.min(1.08, thickness / 25.5));
  const safeId = snakeId.replace(/[^a-zA-Z0-9_-]/g, '-');
  const headGradId = `snake-head-grad-${safeId}`;
  const eyeGradId = `snake-eye-${safeId}`;
  const jawShadeId = `snake-jaw-shade-${safeId}`;
  const snoutBridgeId = `snake-snout-bridge-${safeId}`;

  return (
    <g transform={`translate(${x} ${y}) rotate(${angleDeg}) scale(${scale})`}>
      <defs>
        {/* 3D Cranial Crown Dome Shading */}
        <radialGradient id={headGradId} cx="42%" cy="44%" r="64%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="28%" stopColor={color} stopOpacity="0.92" />
          <stop offset="76%" stopColor={color} />
          <stop offset="100%" stopColor={outline} />
        </radialGradient>

        {/* Sub-labial / Jaw Rim Darkening */}
        <linearGradient id={jawShadeId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={outline} />
          <stop offset="55%" stopColor={color} />
          <stop offset="100%" stopColor={outline} />
        </linearGradient>

        {/* Raised Nasal Bridge Highlight */}
        <linearGradient id={snoutBridgeId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.14" />
          <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
        </linearGradient>

        {/* Fiery Reptilian Amber-Gold Eye Iris */}
        <radialGradient id={eyeGradId} cx="38%" cy="34%" r="66%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="35%" stopColor="#F59E0B" />
          <stop offset="75%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#290D02" />
        </radialGradient>
      </defs>

      {/* 1. Soft Cast Drop Shadow */}
      <path
        d="M -32 -12 C -24 -25, -8 -26, 4 -19 C 15 -14, 24 -12, 34 -9.5 C 41 -7.5, 44 -4, 44 0 C 44 4, 41 7.5, 34 9.5 C 24 12, 15 14, 4 19 C -8 26, -24 25, -32 12 Z"
        fill="#040201"
        opacity="0.38"
        transform="translate(4.5, 6.5)"
      />

      {/* 2. Articulated Tapered Forked Tongue (drawn underneath snout lip) */}
      <g>
        <path
          d="M 38 0 C 43 1.4, 47.5 -1.3, 51.6 0 C 53.8 -2, 55.6 -3.4, 57.5 -4.4 M 51.6 0 C 53.8 2, 55.6 3.4, 57.5 4.4"
          fill="none"
          stroke="#881337"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 38.5 0 C 43 1.1, 47.5 -1.1, 51.5 0 C 53.6 -1.8, 55.5 -3.1, 57.2 -4.1 M 51.5 0 C 53.6 1.8, 55.5 3.1, 57.2 4.1"
          fill="none"
          stroke="#FB7185"
          strokeWidth="0.95"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* 3. Neck Collar Blend into Cranium Base */}
      <path
        d="M -36 -11.5 C -30 -14, -24 -15, -18 -13 L -18 13 C -24 15, -30 14, -36 11.5 Z"
        fill={outline}
      />

      {/* 4. Subtle Lower Jaw / Labial Rim Margin (3D overhang) */}
      <path
        d="M -27 -13 C -20 -24.5, -6 -25, 6 -18.5 C 16 -13.5, 25 -11.5, 34 -9 C 40 -7, 43 -3.5, 43 0 C 43 3.5, 40 7, 34 9 C 25 11.5, 16 13.5, 6 18.5 C -6 25, -20 24.5, -27 13 Z"
        fill="#070301"
      />
      <path
        d="M -22 14 C -11 22.8, 4 20.5, 16 13.5 C 24 10.5, 32 8.5, 38.5 5.2 C 31 8, 22 9.5, 14 12.2 C 3 18.2, -10 20.5, -22 14 Z"
        fill={belly}
        opacity="0.48"
      />
      <path
        d="M -22 -14 C -11 -22.8, 4 -20.5, 16 -13.5 C 24 -10.5, 32 -8.5, 38.5 -5.2 C 31 -8, 22 -9.5, 14 -12.2 C 3 -18.2, -10 -20.5, -22 -14 Z"
        fill={belly}
        opacity="0.26"
      />

      {/* 5. Sculpted Upper Skull Silhouette (Quadrate Jaws -> Sunken Cheeks -> Blunt Rostrum) */}
      <path
        d="M -28 -11 C -25 -16, -20 -22.8, -7 -22.5 C 2 -22.3, 8 -16.8, 15 -14 C 22 -11.2, 29 -10.4, 34 -8.4 C 39.5 -6.2, 41.5 -3.4, 41.5 0 C 41.5 3.4, 39.5 6.2, 34 8.4 C 29 10.4, 22 11.2, 15 14 C 8 16.8, 2 22.3, -7 22.5 C -20 22.8, -25 16, -28 11 C -30.5 4.5, -30.5 -4.5, -28 -11 Z"
        fill={color}
        stroke="#080301"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* 6. 3D Cranial Shading Gradient */}
      <path
        d="M -27.5 -10.5 C -24.5 -15.5, -19.5 -22, -7 -21.8 C 2 -21.6, 8 -16, 15 -13.4 C 22 -10.8, 29 -9.8, 33.8 -8 C 39 -6, 40.8 -3.2, 40.8 0 C 40.8 3.2, 39 6, 33.8 8 C 29 9.8, 22 10.8, 15 13.4 C 8 16, 2 21.6, -7 21.8 C -19.5 22, -24.5 15.5, -27.5 10.5 Z"
        fill={`url(#${headGradId})`}
      />

      {/* 7. Recessed Orbital Cheek Shadows (gives depth beneath brow ridges) */}
      <ellipse cx="10.5" cy="-12.5" rx="9" ry="4.6" transform="rotate(14, 10.5, -12.5)" fill="#050201" opacity="0.34" />
      <ellipse cx="10.5" cy="12.5" rx="9" ry="4.6" transform="rotate(-14, 10.5, 12.5)" fill="#050201" opacity="0.34" />

      {/* 8. Dark Post-Ocular Predator Jaw Stripes (authentic snake facial contrast) */}
      <path
        d="M 4 -13.8 C -3 -17, -12 -18.8, -22 -14.5 C -16 -12.2, -7 -11.5, 1 -11 Z"
        fill={spots}
        opacity="0.78"
      />
      <path
        d="M 4 13.8 C -3 17, -12 18.8, -22 14.5 C -16 12.2, -7 11.5, 1 11 Z"
        fill={spots}
        opacity="0.78"
      />

      {/* 9. Anatomical Reptile Crown Plates (Parietals, Frontal, Prefrontals, Internasals) */}
      <g opacity="0.82">
        {/* Left & Right Parietal Shields */}
        <path
          d="M -20 -2.2 C -17 -9.5, -7 -11.2, -1 -6.2 C -2.5 -2.2, -9 -1, -20 -2.2 Z"
          fill={spots}
          fillOpacity="0.45"
          stroke={outline}
          strokeWidth="0.9"
        />
        <path
          d="M -20 2.2 C -17 9.5, -7 11.2, -1 6.2 C -2.5 2.2, -9 1, -20 2.2 Z"
          fill={spots}
          fillOpacity="0.45"
          stroke={outline}
          strokeWidth="0.9"
        />
        {/* Central Frontal Shield */}
        <path
          d="M -2 0 C 0 -5.6, 8.5 -6.2, 15.5 -3.6 C 17.2 -1.2, 17.2 1.2, 15.5 3.6 C 8.5 6.2, 0 5.6, -2 0 Z"
          fill={spots}
          fillOpacity="0.38"
          stroke={outline}
          strokeWidth="0.95"
        />
        {/* Paired Prefrontal & Internasal Scales */}
        <path
          d="M 16.5 -4.8 C 21 -6.4, 26.5 -5.8, 30 -3.2 C 26 -1.5, 21 -1.2, 16.5 -4.8 Z"
          fill={color}
          stroke={outline}
          strokeWidth="0.85"
        />
        <path
          d="M 16.5 4.8 C 21 6.4, 26.5 5.8, 30 3.2 C 26 1.5, 21 1.2, 16.5 4.8 Z"
          fill={color}
          stroke={outline}
          strokeWidth="0.85"
        />
        {/* Rostral Snout Cap */}
        <path
          d="M 31.5 -5.8 C 36.8 -4.8, 39.8 -2.5, 39.8 0 C 39.8 2.5, 36.8 4.8, 31.5 5.8 C 33.2 2, 33.2 -2, 31.5 -5.8 Z"
          fill={spots}
          fillOpacity="0.32"
          stroke={outline}
          strokeWidth="0.85"
        />
      </g>

      {/* 10. Raised Nasal & Cranial Ridge Sheen */}
      <path
        d="M -12 0 C 2 -4, 18 -3.5, 32 -1.2 C 18 1.5, 2 2, -12 0 Z"
        fill={`url(#${snoutBridgeId})`}
      />

      {/* 11. Recessed Slanted Reptilian Eyes (underneath sculpted brow overhang) */}
      {/* Left Eye */}
      <g transform="translate(10.5, -12.6) rotate(17)">
        <ellipse cx="0" cy="0" rx="6.6" ry="3.7" fill="#060301" />
        <ellipse cx="0" cy="0" rx="5.5" ry="2.9" fill={`url(#${eyeGradId})`} />
        {/* Upper eyelid shadow cast by brow plate */}
        <path d="M -5.4 -0.4 C -2.5 -3.1, 2.5 -3.1, 5.4 -0.4 C 2.5 -1.6, -2.5 -1.6, -5.4 -0.4 Z" fill="#080301" opacity="0.52" />
        {/* Sharp vertical viper slit pupil */}
        <path d="M 0.4 -2.75 Q 1.35 0 0.4 2.75 Q -0.55 0 0.4 -2.75 Z" fill="#040201" />
        {/* Wet corneal catchlights */}
        <circle cx="1.85" cy="-0.85" r="1.05" fill="#FFFFFF" opacity="0.96" />
        <circle cx="-1.6" cy="1.05" r="0.45" fill="#FEF08A" opacity="0.65" />
      </g>

      {/* Right Eye */}
      <g transform="translate(10.5, 12.6) rotate(-17)">
        <ellipse cx="0" cy="0" rx="6.6" ry="3.7" fill="#060301" />
        <ellipse cx="0" cy="0" rx="5.5" ry="2.9" fill={`url(#${eyeGradId})`} />
        <path d="M -5.4 0.4 C -2.5 3.1, 2.5 3.1, 5.4 0.4 C 2.5 1.6, -2.5 1.6, -5.4 0.4 Z" fill="#080301" opacity="0.52" />
        <path d="M 0.4 -2.75 Q 1.35 0 0.4 2.75 Q -0.55 0 0.4 -2.75 Z" fill="#040201" />
        <circle cx="1.85" cy="0.85" r="1.05" fill="#FFFFFF" opacity="0.96" />
        <circle cx="-1.6" cy="-1.05" r="0.45" fill="#FEF08A" opacity="0.65" />
      </g>

      {/* 12. Sculpted Supraocular Brow Plates Overhanging Eyes */}
      <g>
        <path
          d="M 1.5 -14.2 C 6.5 -17.6, 14.8 -16.8, 20.8 -11.4 C 15.5 -12.8, 7.5 -13, 1.5 -14.2 Z"
          fill={color}
          stroke="#070301"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M 4 -15 C 9 -16.4, 14.5 -15.4, 18.5 -12.6"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="0.95"
          opacity="0.42"
          strokeLinecap="round"
        />
        <path
          d="M 1.5 14.2 C 6.5 17.6, 14.8 16.8, 20.8 11.4 C 15.5 12.8, 7.5 13, 1.5 14.2 Z"
          fill={color}
          stroke="#070301"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M 4 15 C 9 16.4, 14.5 15.4, 18.5 12.6"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="0.95"
          opacity="0.34"
          strokeLinecap="round"
        />
      </g>

      {/* 13. Slit Nostrils & Subtle Loreal Heat Pits */}
      <ellipse cx="34.5" cy="-4.4" rx="1.65" ry="0.82" transform="rotate(-22, 34.5, -4.4)" fill="#050201" opacity="0.9" />
      <ellipse cx="34.5" cy="4.4" rx="1.65" ry="0.82" transform="rotate(22, 34.5, 4.4)" fill="#050201" opacity="0.9" />
      <circle cx="24.5" cy="-8.2" r="0.95" fill="#070301" opacity="0.6" />
      <circle cx="24.5" cy="8.2" r="0.95" fill="#070301" opacity="0.6" />

      {/* 14. Labial Lip Scale Grooves Along Snout Margin */}
      <g stroke={outline} strokeWidth="0.75" opacity="0.65">
        <line x1="21" y1="-11.5" x2="22.5" y2="-9" />
        <line x1="27" y1="-10.2" x2="28" y2="-7.8" />
        <line x1="21" y1="11.5" x2="22.5" y2="9" />
        <line x1="27" y1="10.2" x2="28" y2="7.8" />
      </g>

      {/* 15. Active Venom Flare Highlight (static, non-blinking) */}
      {isActive && (
        <circle
          cx="6"
          cy="0"
          r="40"
          fill="none"
          stroke="#EF4444"
          strokeWidth="3.2"
          opacity="0.85"
        />
      )}
    </g>
  );
};

/**
 * Realistic 3D Serpentine Snake Overlay:
 * - Razor-smooth whip-tapered silhouette clipped for crisp edge wrapping
 * - Concentric 3D cylindrical volume shading (dark flank terminator -> rich skin -> lit crest)
 * - Subtle underside ventral scale rim + organic curved saddle bands & flank blotches
 * - Overlapping teardrop reptile scale pattern + world-space top-left wet specular sheen
 * - Sculpted anatomical viper head with supraocular brow ridges, slit eyes, and forked tongue
 */
export const SnakeOverlay: React.FC<SnakeOverlayProps> = React.memo(({
  activeSnakeHead,
  snakes = REFERENCE_SNAKE_VISUALS,
}) => (
  <g
    className="snakes-vector-overlay"
    aria-label="Snakes"
    data-snake-count={snakes.length}
  >
    <defs>
      {/* Overlapping Teardrop / Diamond Reptile Dorsal Scale Mesh */}
      <pattern
        id="snake-reptile-mesh"
        width="10"
        height="10"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(30)"
      >
        <path
          d="M 5 0 Q 9 5 5 10 Q 1 5 5 0 Z M 0 -5 Q 4 0 0 5 M 10 -5 Q 6 0 10 5 M 0 5 Q 4 10 0 15 M 10 5 Q 6 10 10 15"
          fill="none"
          stroke="rgba(0,0,0,0.3)"
          strokeWidth="0.8"
        />
        <path
          d="M 5 0.8 Q 8.2 5 5 9.2"
          fill="none"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="0.55"
        />
      </pattern>
    </defs>

    {snakes.map((snake) => {
      const head = squareToPoint(snake.head);
      const tail = squareToPoint(snake.tail);
      const key = `${snake.head}-${snake.tail}`;
      const isActive = activeSnakeHead === snake.head;

      const geo: RealSnakeGeometry = buildRealSnakeGeometry(
        head,
        tail,
        key,
        Math.max(14, snake.thickness * 0.65)
      );

      const safeId = snake.id.replace(/[^a-zA-Z0-9_-]/g, '-');
      const clipId = `snake-body-clip-${safeId}`;
      const gradientId = `snake-gradient-${safeId}`;

      return (
        <g
          key={snake.id}
          style={{
            filter: isActive
              ? 'drop-shadow(0 0 14px rgba(239,68,68,0.9))'
              : undefined,
          }}
        >
          <defs>
            <clipPath id={clipId}>
              <path d={geo.bodyPath} />
            </clipPath>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={snake.color} />
              <stop offset="70%" stopColor={snake.color} />
              <stop offset="100%" stopColor={snake.outline} />
            </linearGradient>
          </defs>

          {/* 1. Cast Shadow onto Board Tiles */}
          <path
            d={geo.bodyPath}
            fill="#040201"
            opacity="0.34"
            transform="translate(4.5, 6.5)"
          />

          {/* 2. Dark Anatomical Outer Silhouette (Cylindrical Terminator Rim) */}
          <path
            d={geo.bodyPath}
            fill={snake.outline}
            stroke="#080301"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />

          {/* 3. Interior Cylindrical Shading, Scales & Markings (Clipped Cleanly to Body) */}
          <g clipPath={`url(#${clipId})`}>
            {/* 3a. Lit Midtone Cylindrical Core */}
            <path d={geo.litBodyPath} fill={`url(#${gradientId})`} />

            {/* 3b. Subtle Ventral Underside Rim & Curved Scutes */}
            <path d={geo.bellyPath} fill={snake.belly} opacity="0.46" />
            {geo.bellyRings.map((ring, idx) => (
              <line
                key={`${snake.id}-ring-${idx}`}
                x1={ring.x1}
                y1={ring.y1}
                x2={ring.x2}
                y2={ring.y2}
                stroke={snake.outline}
                strokeWidth="1.05"
                strokeLinecap="round"
                opacity="0.42"
              />
            ))}

            {/* 3c. Soft 3D Muscular Dorsal Crest */}
            <path d={geo.dorsalHighlightPath} fill="#FFFFFF" opacity="0.16" />

            {/* 3d. Organic Curved Viper / Python Dorsal Saddle Bands */}
            {geo.saddles.map((s, idx) => (
              <g
                key={`${snake.id}-saddle-${idx}`}
                transform={`translate(${s.x} ${s.y}) rotate(${s.angle})`}
              >
                <path
                  d={`M ${-s.rx * 0.72} ${-s.ry} C ${-s.rx * 0.28} ${-s.ry * 0.45}, ${s.rx * 0.28} ${-s.ry * 0.45}, ${s.rx * 0.72} ${-s.ry} C ${s.rx * 0.52} 0, ${s.rx * 0.52} 0, ${s.rx * 0.72} ${s.ry} C ${s.rx * 0.28} ${s.ry * 0.45}, ${-s.rx * 0.28} ${s.ry * 0.45}, ${-s.rx * 0.72} ${s.ry} C ${-s.rx * 0.52} 0, ${-s.rx * 0.52} 0, ${-s.rx * 0.72} ${-s.ry} Z`}
                  fill={snake.spots}
                  stroke={snake.outline}
                  strokeWidth="1.1"
                  opacity="0.72"
                />
                <ellipse
                  cx="0"
                  cy="0"
                  rx={s.rx * 0.34}
                  ry={s.ry * 0.32}
                  fill={snake.belly}
                  opacity="0.2"
                />
              </g>
            ))}

            {/* 3e. Alternating Lateral Flank Blotches */}
            {geo.flankSpots.map((spot, idx) => (
              <ellipse
                key={`${snake.id}-flank-${idx}`}
                cx={spot.x}
                cy={spot.y}
                rx={spot.rx}
                ry={spot.ry}
                transform={`rotate(${spot.angle}, ${spot.x}, ${spot.y})`}
                fill={snake.spots}
                opacity="0.52"
              />
            ))}

            {/* 3f. Fine Reptile Scale Mesh */}
            <path
              d={geo.bodyPath}
              fill="url(#snake-reptile-mesh)"
              opacity="0.38"
            />

            {/* 3g. Wet Glossy Top-Left Dorsal Specular Sheen */}
            <path
              d={geo.specularPath}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="4.6"
              strokeLinecap="round"
              opacity="0.14"
            />
            <path
              d={geo.specularPath}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.3"
            />
          </g>

          {/* 4. Sculpted Anatomical Snake Head */}
          <RealisticSnakeHead
            x={geo.headPoint.x}
            y={geo.headPoint.y}
            angleDeg={geo.headAngle}
            color={snake.color}
            belly={snake.belly}
            spots={snake.spots}
            outline={snake.outline}
            thickness={snake.thickness}
            isActive={isActive}
            snakeId={snake.id}
          />
        </g>
      );
    })}
  </g>
));

export type { SnakeVisual };
