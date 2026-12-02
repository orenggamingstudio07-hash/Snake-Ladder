import {
  REFERENCE_LADDER_VISUALS,
  REFERENCE_SNAKE_VISUALS,
  type LadderVisual,
  type SnakeVisual,
} from '../config/referenceBoardConfig';

type BoardMapping = Record<number, number> | undefined;

const SNAKE_PALETTE = [
  { color: '#0284C7', belly: '#E0F2FE', spots: '#0C4A6E', outline: '#075985' },
  { color: '#16A34A', belly: '#FEF08A', spots: '#052E16', outline: '#064E3B' },
  { color: '#DC2626', belly: '#FEF9C3', spots: '#1E1B4B', outline: '#7F1D1D' },
  { color: '#9333EA', belly: '#F5D0FE', spots: '#3B0764', outline: '#581C87' },
  { color: '#D97706', belly: '#FFFBEB', spots: '#78350F', outline: '#713F12' },
];

/**
 * Turns the compact API mapping ({ head: tail }) into production SVG data.
 * Keeping this transformation at the view boundary means custom rooms and
 * future board variants automatically get the same rich rendering.
 */
export const buildSnakeVisuals = (mapping: BoardMapping): SnakeVisual[] => {
  if (!mapping || Object.keys(mapping).length === 0) return REFERENCE_SNAKE_VISUALS;

  return Object.entries(mapping)
    .map(([headValue, tailValue], index) => {
      const head = Number(headValue);
      const tail = Number(tailValue);
      const palette = SNAKE_PALETTE[index % SNAKE_PALETTE.length];
      return {
        id: `snake-${head}-${tail}`,
        head,
        tail,
        sway: [index % 2 === 0 ? 50 : -54, index % 3 === 0 ? -40 : 42] as [number, number],
        thickness: 24 + (index % 3) * 2,
        ...palette,
        headAngle: index % 2 === 0 ? 0 : -45,
        name: `Snake ${head} → ${tail}`,
      };
    })
    .filter((snake) => snake.head > snake.tail && snake.head <= 100 && snake.tail >= 1);
};

export const buildLadderVisuals = (mapping: BoardMapping): LadderVisual[] => {
  if (!mapping || Object.keys(mapping).length === 0) return REFERENCE_LADDER_VISUALS;

  return Object.entries(mapping)
    .map(([fromValue, toValue], index) => ({
      id: `ladder-${fromValue}-${toValue}`,
      from: Number(fromValue),
      to: Number(toValue),
      width: 44 + (index % 3) * 3,
      variant: index % 3 === 1 ? ('golden' as const) : ('wooden' as const),
    }))
    .filter((ladder) => ladder.to > ladder.from && ladder.from >= 1 && ladder.to <= 100);
};
