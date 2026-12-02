import { describe, it, expect } from 'vitest';
import {
  squareToPoint,
  getTokenOffset,
  getHopPath,
  BOARD_CONSTANTS,
} from './boardCoordinates';

describe('Snake & Ladder Board Coordinates (1200x1200px High-Definition Canvas)', () => {
  describe('squareToPoint Mapping', () => {
    it('maps Square 1 to bottom-left corner center', () => {
      const pt = squareToPoint(1);
      expect(pt).toEqual({ x: 104, y: 1094 });
    });

    it('maps Square 10 to bottom-right corner center', () => {
      const pt = squareToPoint(10);
      expect(pt).toEqual({ x: 1094, y: 1094 });
    });

    it('maps Square 11 to row above at right (zigzag turn)', () => {
      const pt = squareToPoint(11);
      expect(pt).toEqual({ x: 1094, y: 984 });
    });

    it('maps Square 20 to row above at left (zigzag end of row)', () => {
      const pt = squareToPoint(20);
      expect(pt).toEqual({ x: 104, y: 984 });
    });

    it('maps Square 91 to top row at right', () => {
      const pt = squareToPoint(91);
      expect(pt).toEqual({ x: 1094, y: 104 });
    });

    it('maps Square 100 to top-left corner winning tile', () => {
      const pt = squareToPoint(100);
      expect(pt).toEqual({ x: 104, y: 104 });
    });

    it('maps Square 0 to off-board staging / start holding area', () => {
      const pt = squareToPoint(0);
      expect(pt.x).toBeLessThan(104);
      expect(pt.y).toBe(1094);
    });

    it('keeps all 100 squares within the 1200x1200 coordinate space with proper padding', () => {
      for (let sq = 1; sq <= 100; sq++) {
        const pt = squareToPoint(sq);
        expect(pt.x).toBeGreaterThanOrEqual(BOARD_CONSTANTS.GRID_ORIGIN_X);
        expect(pt.x).toBeLessThanOrEqual(BOARD_CONSTANTS.IMAGE_SIZE - 49);
        expect(pt.y).toBeGreaterThanOrEqual(BOARD_CONSTANTS.GRID_ORIGIN_Y);
        expect(pt.y).toBeLessThanOrEqual(BOARD_CONSTANTS.IMAGE_SIZE - 49);
      }
    });
  });

  describe('getHopPath', () => {
    it('generates intermediate hopping steps', () => {
      expect(getHopPath(1, 4)).toEqual([2, 3, 4]);
      expect(getHopPath(10, 12)).toEqual([11, 12]);
      expect(getHopPath(5, 5)).toEqual([5]);
    });
  });

  describe('Multi-Token Offsets', () => {
    it('returns zero offset for single token on a square', () => {
      const offset = getTokenOffset(0, 1);
      expect(offset).toEqual({ x: 0, y: 0 });
    });

    it('splits 2 tokens horizontally so both remain visible', () => {
      const token1 = getTokenOffset(0, 2);
      const token2 = getTokenOffset(1, 2);

      expect(token1.x).toBeLessThan(0);
      expect(token2.x).toBeGreaterThan(0);
      expect(token1.y).toBe(0);
      expect(token2.y).toBe(0);
      expect(token2.x - token1.x).toBeGreaterThanOrEqual(30);
    });

    it('arranges 3 tokens in a stable formation', () => {
      const t1 = getTokenOffset(0, 3);
      const t2 = getTokenOffset(1, 3);
      const t3 = getTokenOffset(2, 3);

      expect(t1.y).toBeLessThan(0);
      expect(t2.x).toBeLessThan(0);
      expect(t3.x).toBeGreaterThan(0);
    });

    it('arranges 4 tokens in a 2x2 quadrant formation', () => {
      const t0 = getTokenOffset(0, 4);
      const t1 = getTokenOffset(1, 4);
      const t2 = getTokenOffset(2, 4);
      const t3 = getTokenOffset(3, 4);

      expect(t0.x).toBeLessThan(0);
      expect(t0.y).toBeLessThan(0);
      expect(t1.x).toBeGreaterThan(0);
      expect(t1.y).toBeLessThan(0);
      expect(t2.x).toBeLessThan(0);
      expect(t2.y).toBeGreaterThan(0);
      expect(t3.x).toBeGreaterThan(0);
      expect(t3.y).toBeGreaterThan(0);
    });
  });
});
