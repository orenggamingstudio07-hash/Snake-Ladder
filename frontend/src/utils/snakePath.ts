import { squareToPoint, type Point } from './boardCoordinates';

export interface DiamondScale {
  x: number;
  y: number;
  angle: number;
  scale: number;
}

export interface SnakeSaddle {
  x: number;
  y: number;
  angle: number;
  rx: number;
  ry: number;
  scale: number;
}

export interface BellyRing {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface FlankSpot {
  x: number;
  y: number;
  rx: number;
  ry: number;
  angle: number;
}

export interface RealSnakeGeometry {
  spinePath: string;
  bodyPath: string;
  litBodyPath: string;
  dorsalHighlightPath: string;
  bellyPath: string;
  bellyRings: BellyRing[];
  saddles: SnakeSaddle[];
  flankSpots: FlankSpot[];
  diamondScales: DiamondScale[];
  specularPath: string;
  headPoint: Point;
  headAngle: number;
  tailPoint: Point;
  tailAngle: number;
}

/**
 * Hand-crafted, authentic multi-wave zig-zag waypoints for the 5 default snakes.
 * Each snake features dramatic serpentine S-coils, natural anatomical bends,
 * a curled whip tail, and a striking neck pose oriented cleanly inside the square.
 */
export const REFERENCE_SNAKE_WAYPOINTS: Record<string, Point[]> = {
  // 1. Blue River Viper (98 -> 58): Winding S-coils between col 1 and col 3
  '98-58': [
    { x: 324, y: 544 }, // Tail at 58
    { x: 265, y: 505 }, // Tail curl
    { x: 425, y: 435 }, // Coil 1 (right into col 3)
    { x: 215, y: 325 }, // Coil 2 (deep left into col 1)
    { x: 405, y: 212 }, // Coil 3 (right into col 3)
    { x: 262, y: 126 }, // S-neck coil left
    { x: 324, y: 104 }, // Head at 98 facing rightward-up
  ],

  // 2. Green Giant Anaconda (91 -> 11): Massive 8-row sinuous zig-zag coils on the right side
  '91-11': [
    { x: 1094, y: 984 }, // Tail at 11
    { x: 1040, y: 940 }, // Tail curl
    { x: 955, y: 840 },  // Coil 1 (inward left)
    { x: 1070, y: 700 }, // Coil 2 (right)
    { x: 925, y: 550 },  // Coil 3 (deep inward left)
    { x: 1065, y: 400 }, // Coil 4 (right)
    { x: 950, y: 250 },  // Coil 5 (inward left)
    { x: 1065, y: 165 }, // Coil 6 (right)
    { x: 1020, y: 118 }, // S-neck approach
    { x: 1094, y: 104 }, // Head at 91
  ],

  // 3. Red Coral Snake (76 -> 53): Dynamic diagonal zig-zag loops
  '76-53': [
    { x: 874, y: 544 }, // Tail at 53
    { x: 915, y: 505 }, // Tail curl
    { x: 800, y: 445 }, // Coil 1
    { x: 675, y: 495 }, // Coil 2 (loop down)
    { x: 625, y: 385 }, // Coil 3 (arch up)
    { x: 585, y: 342 }, // Neck approach
    { x: 544, y: 324 }, // Head at 76
  ],

  // 4. Purple Shadow Python (56 -> 25): Pronounced muscular S-curves
  '56-25': [
    { x: 544, y: 874 }, // Tail at 25
    { x: 490, y: 840 }, // Tail curl
    { x: 655, y: 765 }, // Coil 1 (right)
    { x: 425, y: 665 }, // Coil 2 (left)
    { x: 600, y: 582 }, // Neck approach
    { x: 544, y: 544 }, // Head at 56
  ],

  // 5. Yellow Desert Mamba (40 -> 17): Serpentine coiled slither across rows 1-3
  '40-17': [
    { x: 434, y: 984 }, // Tail at 17
    { x: 475, y: 945 }, // Tail curl
    { x: 375, y: 885 }, // Coil 1 (loop up)
    { x: 255, y: 935 }, // Coil 2 (loop down)
    { x: 185, y: 830 }, // Coil 3 (loop up)
    { x: 84, y: 786 },  // S-neck turn inward
    { x: 104, y: 764 }, // Head at 40 facing inward
  ],
};

/**
 * Dynamically generates organic zig-zag waypoints for any arbitrary snake mapping.
 * Computes alternating lateral wave offsets while ensuring waves stay within board margins.
 */
export const generateDynamicZigZagWaypoints = (head: Point, tail: Point): Point[] => {
  const dx = head.x - tail.x;
  const dy = head.y - tail.y;
  const dist = Math.hypot(dx, dy) || 1;
  const numBends = Math.max(2, Math.min(5, Math.round(dist / 140)));

  // Normal vector
  const nx = -dy / dist;
  const ny = dx / dist;

  // Base lateral wave amplitude
  const amp = Math.min(75, Math.max(35, dist * 0.16));

  const waypoints: Point[] = [tail];

  // Curled tail tip
  waypoints.push({
    x: tail.x + dx * 0.08 + nx * (amp * 0.35),
    y: tail.y + dy * 0.08 + ny * (amp * 0.35),
  });

  // Alternating zig-zag coils
  for (let i = 1; i <= numBends; i++) {
    const t = i / (numBends + 1);
    const sign = i % 2 === 1 ? -1 : 1;
    const waveAmp = amp * Math.sin(t * Math.PI) * sign;

    let wx = tail.x + dx * t + nx * waveAmp;
    let wy = tail.y + dy * t + ny * waveAmp;

    // Constrain within 1200x1200 board playable canvas [75, 1125]
    wx = Math.max(75, Math.min(1125, wx));
    wy = Math.max(75, Math.min(1125, wy));

    waypoints.push({ x: wx, y: wy });
  }

  // Smooth neck approach
  waypoints.push({
    x: head.x - dx * 0.08 - nx * (amp * 0.25),
    y: head.y - dy * 0.08 - ny * (amp * 0.25),
  });

  waypoints.push(head);
  return waypoints;
};

/**
 * Samples a continuous, silky-smooth Catmull-Rom cubic spline through waypoints.
 */
export const sampleCatmullRomSpline = (
  points: Point[],
  samplesPerSegment = 9
): Point[] => {
  if (points.length < 2) return points;
  const result: Point[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = i > 0 ? points[i - 1] : points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = i < points.length - 2 ? points[i + 2] : p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    const numSamples =
      i === points.length - 2 ? samplesPerSegment + 1 : samplesPerSegment;
    for (let j = 0; j < numSamples; j++) {
      const u = j / samplesPerSegment;
      const b0 = (1 - u) ** 3;
      const b1 = 3 * (1 - u) ** 2 * u;
      const b2 = 3 * (1 - u) * u ** 2;
      const b3 = u ** 3;

      const x = b0 * p1.x + b1 * cp1x + b2 * cp2x + b3 * p2.x;
      const y = b0 * p1.y + b1 * cp1y + b2 * cp2y + b3 * p2.y;
      result.push({ x, y });
    }
  }

  return result;
};

const buildClosedRibbon = (sideA: Point[], sideB: Point[]): string => {
  if (sideA.length === 0 || sideB.length === 0) return '';
  let d = `M ${sideA[0].x.toFixed(1)} ${sideA[0].y.toFixed(1)}`;
  for (let i = 1; i < sideA.length; i++) {
    d += ` L ${sideA[i].x.toFixed(1)} ${sideA[i].y.toFixed(1)}`;
  }
  for (let i = sideB.length - 1; i >= 0; i--) {
    d += ` L ${sideB[i].x.toFixed(1)} ${sideB[i].y.toFixed(1)}`;
  }
  return `${d} Z`;
};

/**
 * Builds realistic 3D tapered snake geometry:
 * - Natural anatomical taper (razor-smooth pointed whip tail -> muscular mid-body -> tapered neck)
 * - Concentric 3D cylindrical body ribbons (dark flank terminator -> rich midtone -> lit dorsal crest)
 * - Subtle underside ventral rim & curved scutes
 * - Organic curved dorsal saddle bands & alternating lateral flank blotches
 * - World-space top-left specular highlight ridge
 */
export const buildRealSnakeGeometry = (
  head: Point,
  tail: Point,
  key = '',
  maxRadius = 17
): RealSnakeGeometry => {
  const waypoints =
    REFERENCE_SNAKE_WAYPOINTS[key] ||
    generateDynamicZigZagWaypoints(head, tail);

  const spinePoints = sampleCatmullRomSpline(waypoints, 14);
  const n = spinePoints.length;

  const left: Point[] = [];
  const right: Point[] = [];
  const litLeft: Point[] = [];
  const litRight: Point[] = [];
  const crestLeft: Point[] = [];
  const crestRight: Point[] = [];
  const bellyLeft: Point[] = [];
  const bellyRight: Point[] = [];
  const bellyRings: BellyRing[] = [];
  const saddles: SnakeSaddle[] = [];
  const flankSpots: FlankSpot[] = [];
  const diamondScales: DiamondScale[] = [];
  const specular: Point[] = [];

  for (let i = 0; i < n; i++) {
    const t = i / (n - 1); // 0 at tail, 1 at head
    const p = spinePoints[i];

    const prev = spinePoints[Math.max(0, i - 1)];
    const next = spinePoints[Math.min(n - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

    // Anatomical taper: continuous whip point at tail (0.04) -> muscular mid-body -> tucked neck (0.64)
    let factor: number;
    if (t < 0.14) {
      factor = 0.04 + Math.pow(t / 0.14, 0.72) * 0.68;
    } else if (t < 0.84) {
      factor = 0.72 + Math.sin(((t - 0.14) / 0.7) * Math.PI) * 0.34;
    } else {
      factor = 0.72 - ((t - 0.84) / 0.16) * 0.1;
    }
    const r = maxRadius * factor;

    left.push({ x: p.x + nx * r, y: p.y + ny * r });
    right.push({ x: p.x - nx * r, y: p.y - ny * r });

    // Cylindrical core (slightly shifted toward top-left light source)
    const lx = -0.55;
    const ly = -0.83;
    litLeft.push({
      x: p.x + nx * (r * 0.82) + lx * (r * 0.12),
      y: p.y + ny * (r * 0.82) + ly * (r * 0.12),
    });
    litRight.push({
      x: p.x - nx * (r * 0.74) + lx * (r * 0.12),
      y: p.y - ny * (r * 0.74) + ly * (r * 0.12),
    });

    // Upper dorsal crest highlight ribbon
    crestLeft.push({
      x: p.x + nx * (r * 0.36) + lx * (r * 0.22),
      y: p.y + ny * (r * 0.36) + ly * (r * 0.22),
    });
    crestRight.push({
      x: p.x - nx * (r * 0.32) + lx * (r * 0.22),
      y: p.y - ny * (r * 0.32) + ly * (r * 0.22),
    });

    // Subtle underside ventral edge along the shadow-side flank
    const br1 = r * 0.64;
    const br2 = r * 0.98;
    bellyLeft.push({ x: p.x - nx * br1, y: p.y - ny * br1 });
    bellyRight.push({ x: p.x - nx * br2, y: p.y - ny * br2 });

    if (i % 4 === 0 && t > 0.1 && t < 0.92) {
      bellyRings.push({
        x1: p.x - nx * br1,
        y1: p.y - ny * br1,
        x2: p.x - nx * br2,
        y2: p.y - ny * br2,
      });
    }

    // Organic dorsal saddle bands spanning across the cylindrical back
    if (i % 7 === 3 && t > 0.08 && t < 0.91) {
      saddles.push({
        x: p.x,
        y: p.y,
        angle,
        rx: r * 0.62,
        ry: r * 0.94,
        scale: Math.max(0.7, Math.min(1.3, r / 16)),
      });
    }

    // Alternating lateral flank blotches between saddles
    if (i % 7 === 6 && t > 0.12 && t < 0.88) {
      const side = (Math.floor(i / 7) % 2 === 0 ? 1 : -1) * r * 0.6;
      flankSpots.push({
        x: p.x + nx * side,
        y: p.y + ny * side,
        rx: r * 0.36,
        ry: r * 0.24,
        angle,
      });
    }

    if (i % 4 === 2 && t > 0.12 && t < 0.88) {
      diamondScales.push({
        x: p.x,
        y: p.y,
        angle,
        scale: Math.max(0.65, Math.min(1.25, r / 15)),
      });
    }

    // World-space top-left wet specular ridge along the upper dorsal curve
    specular.push({
      x: p.x + lx * (r * 0.32),
      y: p.y + ly * (r * 0.32),
    });
  }

  const bodyPath = buildClosedRibbon(left, right);
  const litBodyPath = buildClosedRibbon(litLeft, litRight);
  const dorsalHighlightPath = buildClosedRibbon(crestLeft, crestRight);
  const bellyPath = buildClosedRibbon(bellyLeft, bellyRight);

  let specularPath = `M ${specular[0].x.toFixed(1)} ${specular[0].y.toFixed(1)}`;
  for (let i = 1; i < specular.length; i++) {
    specularPath += ` L ${specular[i].x.toFixed(1)} ${specular[i].y.toFixed(1)}`;
  }

  let spinePath = `M ${spinePoints[0].x.toFixed(1)} ${spinePoints[0].y.toFixed(1)}`;
  for (let i = 1; i < spinePoints.length; i++) {
    spinePath += ` L ${spinePoints[i].x.toFixed(1)} ${spinePoints[i].y.toFixed(1)}`;
  }

  const pLast = spinePoints[n - 1];
  const pSecondLast = spinePoints[Math.max(0, n - 4)];
  const headAngle =
    (Math.atan2(pLast.y - pSecondLast.y, pLast.x - pSecondLast.x) * 180) / Math.PI;

  const pFirst = spinePoints[0];
  const pSecond = spinePoints[1];
  const tailAngle =
    (Math.atan2(pFirst.y - pSecond.y, pFirst.x - pSecond.x) * 180) / Math.PI;

  return {
    spinePath,
    bodyPath,
    litBodyPath,
    dorsalHighlightPath,
    bellyPath,
    bellyRings,
    saddles,
    flankSpots,
    diamondScales,
    specularPath,
    headPoint: head,
    headAngle,
    tailPoint: tail,
    tailAngle,
  };
};

/**
 * Computes a smooth, sampled zig-zag path from head down to tail
 * specifically for animating pawns sliding down the snake.
 * Samples along the snake's actual serpentine spline coils.
 */
export const getSnakeDescentPath = (
  headSquare: number,
  tailSquare: number,
  samplesPerSegment = 14
): Point[] => {
  const head = squareToPoint(headSquare);
  const tail = squareToPoint(tailSquare);
  const key = `${headSquare}-${tailSquare}`;

  const waypoints =
    REFERENCE_SNAKE_WAYPOINTS[key] ||
    generateDynamicZigZagWaypoints(head, tail);

  // waypoints: index 0 is tail, index (length - 1) is head
  const spinePoints = sampleCatmullRomSpline(waypoints, samplesPerSegment);

  // Reverse so the first point is at the head, moving downwards along coils to the tail
  const descentPoints = [...spinePoints].reverse();

  // Uniformly offset all points by +8 in Y to match token pedestal positioning
  const mapped = descentPoints.map((pt) => ({
    x: Math.round(pt.x),
    y: Math.round(pt.y + 8),
  }));

  if (mapped.length > 0) {
    mapped[0] = { x: head.x, y: head.y + 8 };
    mapped[mapped.length - 1] = { x: tail.x, y: tail.y + 8 };
  }

  return mapped;
};

/**
 * Backward compatibility helpers
 */
export const buildSnakeCubicPath = (
  tail: Point,
  head: Point,
  sway: [number, number] = [60, -60]
): string => {
  const dx = head.x - tail.x;
  const dy = head.y - tail.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const c1 = {
    x: tail.x + dx * 0.33 + nx * sway[0],
    y: tail.y + dy * 0.33 + ny * sway[0],
  };
  const c2 = {
    x: tail.x + dx * 0.66 + nx * sway[1],
    y: tail.y + dy * 0.66 + ny * sway[1],
  };

  return `M ${tail.x} ${tail.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${head.x} ${head.y}`;
};

export const sampleCubic = (
  tail: Point,
  head: Point,
  sway: [number, number],
  count: number
): Point[] => {
  const dx = head.x - tail.x;
  const dy = head.y - tail.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const c1 = {
    x: tail.x + dx * 0.33 + nx * sway[0],
    y: tail.y + dy * 0.33 + ny * sway[0],
  };
  const c2 = {
    x: tail.x + dx * 0.66 + nx * sway[1],
    y: tail.y + dy * 0.66 + ny * sway[1],
  };

  const points: Point[] = [];
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const u = 1 - t;
    const x =
      u * u * u * tail.x +
      3 * u * u * t * c1.x +
      3 * u * t * t * c2.x +
      t * t * t * head.x;
    const y =
      u * u * u * tail.y +
      3 * u * u * t * c1.y +
      3 * u * t * t * c2.y +
      t * t * t * head.y;
    points.push({ x, y });
  }
  return points;
};
