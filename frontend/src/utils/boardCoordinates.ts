/**
 * Snake & Ladder 10x10 High-Definition Board Coordinate Mapping
 *
 * 1200x1200 Canvas for Razor-Sharp Display:
 * - Canvas size: 1200px x 1200px
 * - Grid origin: (49px, 49px)
 * - Cell size: 110px x 110px
 * - Numbering: 10x10 Zigzag
 *   - Square 1: Bottom-Left -> (104, 1094)
 *   - Square 10: Bottom-Right -> (1094, 1094)
 *   - Square 11: Row above Right -> (1094, 984)
 *   - Square 20: Row above Left -> (104, 984)
 *   - Square 91: Top-Right -> (1094, 104)
 *   - Square 100: Top-Left (Finish) -> (104, 104)
 *   - Square 0: Off-board Holding Area -> (26, 1094)
 */

export interface Point {
  x: number;
  y: number;
}

export const BOARD_CONSTANTS = {
  IMAGE_SIZE: 1200,
  GRID_ORIGIN_X: 49,
  GRID_ORIGIN_Y: 49,
  CELL_SIZE: 110,
  GRID_COUNT: 10,
};

/**
 * Maps any square number (0 to 100) to pixel coordinates in 1200x1200 space.
 */
export const squareToPoint = (square: number): Point => {
  if (square <= 0) {
    return { x: 26, y: 1094 };
  }

  const boundedSquare = Math.min(Math.max(1, square), 100);
  const rowFromBottom = Math.floor((boundedSquare - 1) / 10); // 0 (bottom) to 9 (top)
  const rowTop = 9 - rowFromBottom; // 9 (bottom) to 0 (top)
  const colInRow = (boundedSquare - 1) % 10; // 0..9

  // Zigzag alternating direction:
  // Even rowFromBottom (0, 2, 4, 6, 8) -> Left to Right (col = colInRow)
  // Odd rowFromBottom (1, 3, 5, 7, 9) -> Right to Left (col = 9 - colInRow)
  const column = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;

  const x = BOARD_CONSTANTS.GRID_ORIGIN_X + (column + 0.5) * BOARD_CONSTANTS.CELL_SIZE;
  const y = BOARD_CONSTANTS.GRID_ORIGIN_Y + (rowTop + 0.5) * BOARD_CONSTANTS.CELL_SIZE;

  return { x: Math.round(x), y: Math.round(y) };
};

/**
 * Generates the step-by-step tile hopping path from one square to another.
 * Example: from 2 to 5 -> [3, 4, 5]
 */
export const getHopPath = (fromSquare: number, toSquare: number): number[] => {
  if (fromSquare === toSquare) return [toSquare];
  const path: number[] = [];
  if (toSquare > fromSquare) {
    for (let s = fromSquare + 1; s <= toSquare; s++) {
      path.push(s);
    }
  } else {
    for (let s = fromSquare - 1; s >= toSquare; s--) {
      path.push(s);
    }
  }
  return path;
};

/**
 * Offsets tokens when multiple players occupy the same square so every token remains clearly visible.
 */
export const getTokenOffset = (indexOnSquare: number, totalOnSquare: number): Point => {
  if (totalOnSquare <= 1) {
    return { x: 0, y: 0 };
  }

  const SPACING = 24;

  if (totalOnSquare === 2) {
    return indexOnSquare === 0 ? { x: -SPACING, y: 0 } : { x: SPACING, y: 0 };
  }

  if (totalOnSquare === 3) {
    switch (indexOnSquare) {
      case 0:
        return { x: 0, y: -SPACING };
      case 1:
        return { x: -SPACING, y: Math.round(SPACING * 0.75) };
      case 2:
      default:
        return { x: SPACING, y: Math.round(SPACING * 0.75) };
    }
  }

  // 4 players (2x2 grid)
  switch (indexOnSquare % 4) {
    case 0:
      return { x: -SPACING, y: -SPACING };
    case 1:
      return { x: SPACING, y: -SPACING };
    case 2:
      return { x: -SPACING, y: SPACING };
    case 3:
    default:
      return { x: SPACING, y: SPACING };
  }
};
