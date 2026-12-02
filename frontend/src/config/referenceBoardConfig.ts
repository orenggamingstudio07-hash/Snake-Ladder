export interface SnakeVisual {
  id: string;
  head: number;
  tail: number;
  sway: [number, number];
  thickness: number;
  color: string;
  belly: string;
  spots: string;
  outline: string;
  headAngle: number;
  name: string;
}

export interface LadderVisual {
  id: string;
  from: number;
  to: number;
  width: number;
  variant: 'golden' | 'wooden';
}

export const REFERENCE_SNAKE_VISUALS: SnakeVisual[] = [
  {
    id: 's-98-58',
    head: 98,
    tail: 58,
    sway: [52, -42],
    thickness: 26,
    color: '#0284C7',
    belly: '#E0F2FE',
    spots: '#0C4A6E',
    outline: '#075985',
    headAngle: 0,
    name: 'Blue River Viper',
  },
  {
    id: 's-91-11',
    head: 91,
    tail: 11,
    sway: [-58, 46],
    thickness: 28,
    color: '#16A34A',
    belly: '#FEF08A',
    spots: '#052E16',
    outline: '#064E3B',
    headAngle: -90,
    name: 'Green Anaconda',
  },
  {
    id: 's-76-53',
    head: 76,
    tail: 53,
    sway: [50, -38],
    thickness: 26,
    color: '#DC2626',
    belly: '#FEF9C3',
    spots: '#1E1B4B',
    outline: '#7F1D1D',
    headAngle: 0,
    name: 'Red Coral Snake',
  },
  {
    id: 's-56-25',
    head: 56,
    tail: 25,
    sway: [-48, 40],
    thickness: 25,
    color: '#9333EA',
    belly: '#F5D0FE',
    spots: '#3B0764',
    outline: '#581C87',
    headAngle: -45,
    name: 'Purple Python',
  },
  {
    id: 's-40-17',
    head: 40,
    tail: 17,
    sway: [42, -34],
    thickness: 25,
    color: '#D97706',
    belly: '#FFFBEB',
    spots: '#78350F',
    outline: '#713F12',
    headAngle: 45,
    name: 'Yellow Mamba',
  },
];

export const REFERENCE_LADDER_VISUALS: LadderVisual[] = [
  { id: 'l-7-14', from: 7, to: 14, width: 45, variant: 'wooden' },
  { id: 'l-21-80', from: 21, to: 80, width: 50, variant: 'golden' },
  { id: 'l-24-36', from: 24, to: 36, width: 45, variant: 'wooden' },
  { id: 'l-33-55', from: 33, to: 55, width: 46, variant: 'wooden' },
  { id: 'l-58-77', from: 58, to: 77, width: 48, variant: 'golden' },
  { id: 'l-73-87', from: 73, to: 87, width: 45, variant: 'wooden' },
];
