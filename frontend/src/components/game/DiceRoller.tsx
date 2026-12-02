import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { playSound } from "../../utils/sounds";
import "./DiceRoller.css";

export type DiceFace = 1 | 2 | 3 | 4 | 5 | 6;

export interface DiceRollerProps {
  /** When true, this seat can click to roll. */
  hasTurn?: boolean;
  disabled?: boolean;
  show?: boolean;
  /** 0 = no face yet; 1–6 = final face from server / RNG. */
  value: 0 | DiceFace;
  /** Increment every roll so the same face can animate again. */
  diceRollNumber: number;
  /** Optional: spin before value is known. */
  optimisticRolling?: boolean;
  /** Called after tumble finishes (safe to move pawns). */
  onRollDone: () => void;
  /** Called when user clicks the die (you roll RNG / call API, then set value). */
  onRollClick: () => void;
  /** Play dice SFX when tumble starts (default true). */
  playDiceSound?: boolean;
  dieSize?: number;
  /** Library tumble seconds (default 0.65). */
  rollTime?: number;
}

/**
 * Hand-Carved Authentic Jungle Wooden Die Face SVG
 * Exact replication of reference image media_1795610321518_fc797008.png:
 * - Rich warm birch/pine timber (#F5D48E -> #B88232)
 * - Deep black/dark brown carved cavity pips with inner shadow & bottom light catch
 * - Chiseled corner notches & flowing horizontal wood grain fibers
 */
export const ReferenceWoodenFaceSVG: React.FC<{
  value: number;
  size?: number;
  className?: string;
}> = ({ value, size = 54, className = "" }) => {
  const faceVal = Math.min(6, Math.max(1, value || 1));
  const gradId = `wd-grad-${faceVal}`;

  // Pip positions on a 54x54 square coordinate system (center is 27, 27)
  const pipCoords: Record<number, Array<[number, number]>> = {
    1: [[27, 27]],
    2: [
      [17, 17],
      [37, 37],
    ],
    3: [
      [17, 17],
      [27, 27],
      [37, 37],
    ],
    4: [
      [17, 17],
      [37, 17],
      [17, 37],
      [37, 37],
    ],
    5: [
      [17, 17],
      [37, 17],
      [27, 27],
      [17, 37],
      [37, 37],
    ],
    6: [
      [17, 15],
      [37, 15],
      [17, 27],
      [37, 27],
      [17, 39],
      [37, 39],
    ],
  };

  const pips = pipCoords[faceVal] || pipCoords[1];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 54 54"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none pointer-events-none ${className}`}
    >
      <defs>
        {/* Warm Birch / Pine Wood Face Gradient */}
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5D48E" />
          <stop offset="28%" stopColor="#E6BD6E" />
          <stop offset="68%" stopColor="#D4A753" />
          <stop offset="100%" stopColor="#B88232" />
        </linearGradient>

        {/* Deep Carved Cavity Core Gradient */}
        <radialGradient id="wd-cavity" cx="42%" cy="38%" r="58%">
          <stop offset="0%" stopColor="#2E0E03" />
          <stop offset="65%" stopColor="#140501" />
          <stop offset="100%" stopColor="#050100" />
        </radialGradient>
      </defs>

      {/* 1. Base Outer Wooden Rim */}
      <rect
        x="1.5"
        y="1.5"
        width="51"
        height="51"
        rx="8"
        fill="#6E320A"
        stroke="#3A1703"
        strokeWidth="1.8"
      />

      {/* 2. Main Face (Warm Birch Timber) */}
      <rect
        x="3.5"
        y="3.5"
        width="47"
        height="47"
        rx="6.5"
        fill={`url(#${gradId})`}
      />

      {/* 3. Authentic Wood Notches (Weathered Timber Cracks from Reference) */}
      {/* Upper-Left Corner Fissure */}
      <path d="M3.5 13 L9 7.5 L11 9.5 L5 15 Z" fill="#7D430E" opacity="0.65" />
      {/* Lower-Right Corner Fracture */}
      <path d="M45 50.5 L50.5 45 L48.5 43 L43 48.5 Z" fill="#7D430E" opacity="0.6" />

      {/* Flowing Wood Grain Fibers */}
      <path d="M4 18 Q27 15 50 19" stroke="#B88232" strokeWidth="0.8" fill="none" opacity="0.4" />
      <path d="M4 29 Q27 33 50 28" stroke="#945E16" strokeWidth="0.9" fill="none" opacity="0.32" />
      <path d="M4 39 Q27 36 50 40" stroke="#B88232" strokeWidth="0.8" fill="none" opacity="0.35" />

      {/* 4. Chiseled Bevel Rim Light & Shadow */}
      <rect
        x="3.5"
        y="3.5"
        width="47"
        height="47"
        rx="6.5"
        fill="none"
        stroke="#682F08"
        strokeWidth="1.2"
        opacity="0.85"
      />
      {/* Top sunlit inner rim */}
      <path d="M4.5 4.5 L49.5 4.5" stroke="#FFE9B0" strokeWidth="1" strokeLinecap="round" opacity="0.6" />

      {/* 5. Deep Carved Black Pips */}
      {pips.map(([px, py], idx) => {
        const isSingle = faceVal === 1;
        const rx = isSingle ? 5.6 : 4.1;
        const ry = isSingle ? 5.1 : 3.8;

        return (
          <g key={idx}>
            {/* Outer Chiseled Rim Shadow */}
            <ellipse
              cx={px}
              cy={py}
              rx={rx + 0.7}
              ry={ry + 0.7}
              fill="#5A2408"
              opacity="0.6"
            />
            {/* Deep Black Hole Fill */}
            <ellipse cx={px} cy={py} rx={rx} ry={ry} fill="url(#wd-cavity)" />
            {/* Upper Cavity Shadow (Depth illusion) */}
            <ellipse
              cx={px}
              cy={py - 0.9}
              rx={rx * 0.8}
              ry={ry * 0.55}
              fill="#000"
              opacity="0.95"
            />
            {/* Lower Bevel Sunlight Reflection on Rim */}
            <path
              d={`M ${px - rx * 0.7} ${py + ry * 0.3} Q ${px} ${py + ry * 0.9} ${px + rx * 0.7} ${py + ry * 0.3}`}
              stroke="rgba(255, 235, 175, 0.65)"
              strokeWidth="0.9"
              fill="none"
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
};

// Target base isometric orientation angles for each face (1-6)
// Tilted -15deg on X so the sunlit top bevel is cleanly visible (never the dark underside)
const BASE_ANGLES: Record<number, { x: number; y: number }> = {
  1: { x: -15, y: 14 },
  6: { x: -15, y: 194 },
  2: { x: -15, y: -76 },
  5: { x: -15, y: 104 },
  3: { x: -105, y: 0 },
  4: { x: 75, y: 0 },
};

/**
 * True 3D Wooden Dice Roller
 * Features:
 * - Real 3D CSS Cube with 6 physical wooden faces
 * - Physical friction-based tumble deceleration (zero magnetic snap or rubber overshoot)
 * - Solid hardwood impact & subtle table bounce
 * - Fully borderless design
 */
export default React.memo(function DiceRoller({
  hasTurn = false,
  disabled = false,
  show = true,
  value = 0,
  diceRollNumber = 0,
  optimisticRolling = false,
  onRollDone,
  onRollClick,
  playDiceSound = true,
  dieSize = 54,
  rollTime = 0.56,
}: DiceRollerProps) {
  const [isRolling, setIsRolling] = useState(false);
  const isRollingRef = useRef(false);
  const [rotation, setRotation] = useState<{ x: number; y: number; z: number }>(() => {
    const target = BASE_ANGLES[value || 1] || BASE_ANGLES[1];
    return { x: target.x, y: target.y, z: 0 };
  });

  const onRollDoneRef = useRef(onRollDone);
  const rollDoneTimerRef = useRef<number | null>(null);
  const lastRollNumberRef = useRef(diceRollNumber);
  const currentRotationRef = useRef(rotation);

  useEffect(() => {
    onRollDoneRef.current = onRollDone;
  }, [onRollDone]);

  useEffect(() => {
    currentRotationRef.current = rotation;
  }, [rotation]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (rollDoneTimerRef.current != null) {
        window.clearTimeout(rollDoneTimerRef.current);
      }
    };
  }, []);

  const trigger3DTumble = useCallback(
    (targetVal: number) => {
      isRollingRef.current = true;
      setIsRolling(true);
      if (playDiceSound) {
        playSound("diceRolling");
      }

      const target = BASE_ANGLES[targetVal] || BASE_ANGLES[1];

      // Add 3 full revolutions in X and 4 in Y with smooth forward momentum
      const prevX = currentRotationRef.current.x;
      const prevY = currentRotationRef.current.y;

      const nextX = (Math.floor(prevX / 360) + 3) * 360 + target.x;
      const nextY = (Math.floor(prevY / 360) + 4) * 360 + target.y;

      setRotation({ x: nextX, y: nextY, z: 0 });

      // Keep buffer so CSS cube rotation + jump arc completely settle before moving pawns
      const durationMs = Math.round(rollTime * 1000) + 60;
      if (rollDoneTimerRef.current != null) {
        window.clearTimeout(rollDoneTimerRef.current);
      }

      rollDoneTimerRef.current = window.setTimeout(() => {
        isRollingRef.current = false;
        setIsRolling(false);
        if (onRollDoneRef.current) {
          onRollDoneRef.current();
        }
      }, durationMs);
    },
    [playDiceSound, rollTime]
  );

  // Trigger tumble whenever diceRollNumber changes
  useEffect(() => {
    if (diceRollNumber > 0 && diceRollNumber !== lastRollNumberRef.current) {
      lastRollNumberRef.current = diceRollNumber;
      trigger3DTumble(value || 1);
    }
  }, [diceRollNumber, value, trigger3DTumble]);

  // If value is updated at rest on initial mount, snap rotation to match face
  useEffect(() => {
    if (!isRollingRef.current && diceRollNumber === 0 && value > 0) {
      const target = BASE_ANGLES[value] || BASE_ANGLES[1];
      setRotation({ x: target.x, y: target.y, z: 0 });
    }
  }, [value, diceRollNumber]);

  if (!show) return null;

  const showOptimistic = Boolean(optimisticRolling && !isRolling);
  const canClick = hasTurn && !disabled && !isRolling && !showOptimistic;

  const handleDieClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!canClick) return;
    onRollClick();
  };

  const halfSize = Math.round(dieSize / 2);

  return (
    <div
      className={`true-3d-dice-container ${canClick ? "ready" : "rolled"}${
        isRolling ? " is-rolling" : ""
      }${showOptimistic ? " is-optimistic" : ""}`}
      style={{ width: dieSize + 12, height: dieSize + 12 }}
    >
      {/* Invisible Click Overlay Button */}
      <button
        className="true-3d-dice-click-target"
        type="button"
        disabled={!canClick}
        onClick={handleDieClick}
        aria-label={hasTurn ? "Roll dice" : "Waiting for turn"}
      />

      {/* Ambient Ground Contact Shadow */}
      <div className={`true-3d-contact-shadow ${isRolling ? "shadow-jumping" : ""}`} />

      {/* Physics Jump & Settle Wrapper */}
      <div className={`true-3d-jump-wrapper ${isRolling ? "jump-active" : ""}`}>
        {/* 3D Perspective Viewport */}
        <div
          className="true-3d-viewport"
          style={{ width: dieSize, height: dieSize }}
        >
          {/* Main 3D Cube with natural friction easing */}
          <div
            className="true-3d-cube"
            style={{
              width: dieSize,
              height: dieSize,
              transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg) rotateZ(${rotation.z}deg)`,
              transitionDuration: `${rollTime}s`,
            }}
          >
            {/* Face 1: Front */}
            <div
              className="cube-face cube-face-front"
              style={{
                width: dieSize,
                height: dieSize,
                transform: `rotateY(0deg) translateZ(${halfSize}px)`,
              }}
            >
              <ReferenceWoodenFaceSVG value={1} size={dieSize} />
            </div>

            {/* Face 6: Back */}
            <div
              className="cube-face cube-face-back"
              style={{
                width: dieSize,
                height: dieSize,
                transform: `rotateY(180deg) translateZ(${halfSize}px)`,
              }}
            >
              <ReferenceWoodenFaceSVG value={6} size={dieSize} />
            </div>

            {/* Face 2: Right */}
            <div
              className="cube-face cube-face-right"
              style={{
                width: dieSize,
                height: dieSize,
                transform: `rotateY(90deg) translateZ(${halfSize}px)`,
              }}
            >
              <ReferenceWoodenFaceSVG value={2} size={dieSize} />
            </div>

            {/* Face 5: Left */}
            <div
              className="cube-face cube-face-left"
              style={{
                width: dieSize,
                height: dieSize,
                transform: `rotateY(-90deg) translateZ(${halfSize}px)`,
              }}
            >
              <ReferenceWoodenFaceSVG value={5} size={dieSize} />
            </div>

            {/* Face 3: Top */}
            <div
              className="cube-face cube-face-top"
              style={{
                width: dieSize,
                height: dieSize,
                transform: `rotateX(90deg) translateZ(${halfSize}px)`,
              }}
            >
              <ReferenceWoodenFaceSVG value={3} size={dieSize} />
            </div>

            {/* Face 4: Bottom */}
            <div
              className="cube-face cube-face-bottom"
              style={{
                width: dieSize,
                height: dieSize,
                transform: `rotateX(-90deg) translateZ(${halfSize}px)`,
              }}
            >
              <ReferenceWoodenFaceSVG value={4} size={dieSize} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

export { ReferenceWoodenFaceSVG as ReferenceWoodenDiceFace };
