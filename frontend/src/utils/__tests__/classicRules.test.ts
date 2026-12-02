import { describe, it, expect } from 'vitest';
import { getHopPath, squareToPoint, getTokenOffset } from '../boardCoordinates';
import { buildSnakeVisuals, buildLadderVisuals } from '../boardVisuals';

describe('Snake & Ladder Classic Game Rules (Section 9 Acceptance Tests)', () => {
  const canonicalSnakes: Record<number, number> = {
    40: 17,
    56: 25,
    76: 53,
    91: 11,
    98: 58,
  };

  const canonicalLadders: Record<number, number> = {
    7: 14,
    21: 80,
    24: 36,
    33: 55,
    58: 77,
    73: 87,
  };

  // Turn calculation engine simulator adhering to Section 2, 3, 4, 6
  function simulateRoll({
    fromPos,
    roll,
    currentOrder,
    totalPlayers,
    otherPlayers = [],
    snakes = canonicalSnakes,
    ladders = canonicalLadders,
  }: {
    fromPos: number;
    roll: number;
    currentOrder: number;
    totalPlayers: number;
    otherPlayers?: { playerId: string; position: number }[];
    snakes?: Record<number, number>;
    ladders?: Record<number, number>;
  }) {
    let targetPos = fromPos + roll;
    let finalPos = targetPos;
    let eventType: 'NORMAL' | 'SNAKE' | 'LADDER' = 'NORMAL';

    if (targetPos > 100) {
      // Rule 2 & 9: Exact overshoot rule: remain on current square and turn passes
      targetPos = fromPos;
      finalPos = fromPos;
      eventType = 'NORMAL';
    } else if (snakes[targetPos]) {
      // Rule 3: Snake head moves to tail
      finalPos = snakes[targetPos];
      eventType = 'SNAKE';
    } else if (ladders[targetPos]) {
      // Rule 3: Ladder base moves to top
      finalPos = ladders[targetPos];
      eventType = 'LADDER';
    }

    const isGameOver = finalPos >= 100;
    // Rule 2: Rolling 6 does NOT grant an extra turn; rotate to next player
    const nextOrder = (currentOrder % totalPlayers) + 1;

    // Rule 4: Multiple pawns may occupy the same square; no knockouts
    const updatedOtherPlayers = otherPlayers.map((p) => ({ ...p }));

    return {
      targetPos,
      finalPos,
      eventType,
      isGameOver,
      nextOrder,
      updatedOtherPlayers,
    };
  }

  it('Scenario 1: Start at 0, roll 3 -> Move to 3', () => {
    // Pawns begin off-board at 0
    expect(squareToPoint(0)).toEqual({ x: 26, y: 1094 });

    const result = simulateRoll({
      fromPos: 0,
      roll: 3,
      currentOrder: 1,
      totalPlayers: 2,
    });

    expect(result.targetPos).toBe(3);
    expect(result.finalPos).toBe(3);
    expect(result.eventType).toBe('NORMAL');
    expect(result.isGameOver).toBe(false);
    expect(result.nextOrder).toBe(2);

    // Step-by-step hop path
    const hops = getHopPath(0, 3);
    expect(hops).toEqual([1, 2, 3]);
  });

  it('Scenario 2: Roll 6 -> Move six squares; no extra turn', () => {
    const result = simulateRoll({
      fromPos: 10,
      roll: 6,
      currentOrder: 1,
      totalPlayers: 2,
    });

    expect(result.targetPos).toBe(16);
    expect(result.finalPos).toBe(16);
    expect(result.nextOrder).toBe(2); // Passed turn to player 2
  });

  it('Scenario 3: Land on snake head -> Move to configured tail', () => {
    // 38 + 2 = 40 (Snake head 40 -> 17)
    const result = simulateRoll({
      fromPos: 38,
      roll: 2,
      currentOrder: 1,
      totalPlayers: 2,
    });

    expect(result.targetPos).toBe(40);
    expect(result.finalPos).toBe(17);
    expect(result.eventType).toBe('SNAKE');
  });

  it('Scenario 4: Land on ladder base -> Move to configured top', () => {
    // 19 + 2 = 21 (Ladder base 21 -> 80)
    const result = simulateRoll({
      fromPos: 19,
      roll: 2,
      currentOrder: 1,
      totalPlayers: 2,
    });

    expect(result.targetPos).toBe(21);
    expect(result.finalPos).toBe(80);
    expect(result.eventType).toBe('LADDER');
  });

  it('Scenario 5: Pass a snake head -> No snake effect', () => {
    // Passing over snake head at 40 (e.g. from 38 + 4 = 42)
    const hops = getHopPath(38, 42);
    expect(hops).toEqual([39, 40, 41, 42]);

    const result = simulateRoll({
      fromPos: 38,
      roll: 4,
      currentOrder: 1,
      totalPlayers: 2,
    });

    expect(result.targetPos).toBe(42);
    expect(result.finalPos).toBe(42);
    expect(result.eventType).toBe('NORMAL'); // Not bitten!
  });

  it('Scenario 6: Land on occupied square -> Both pawns remain on that square', () => {
    const opponents = [{ playerId: 'player-2', position: 25 }];

    const result = simulateRoll({
      fromPos: 20,
      roll: 5, // lands on 25
      currentOrder: 1,
      totalPlayers: 2,
      otherPlayers: opponents,
    });

    expect(result.finalPos).toBe(25);
    // Opponent is NOT sent back to 0; remains on 25
    expect(result.updatedOtherPlayers[0].position).toBe(25);

    // Visual offset separates them
    const offset1 = getTokenOffset(0, 2);
    const offset2 = getTokenOffset(1, 2);
    expect(offset1.x).toBe(-24);
    expect(offset2.x).toBe(24);
  });

  it('Scenario 7: Position 98, roll 3 -> Remain at 98; pass turn', () => {
    const result = simulateRoll({
      fromPos: 98,
      roll: 3,
      currentOrder: 1,
      totalPlayers: 2,
    });

    expect(result.targetPos).toBe(98);
    expect(result.finalPos).toBe(98);
    expect(result.eventType).toBe('NORMAL');
    expect(result.isGameOver).toBe(false);
    expect(result.nextOrder).toBe(2);
  });

  it('Scenario 8: Position 98, roll 2 -> Reach 100 and win', () => {
    const result = simulateRoll({
      fromPos: 98,
      roll: 2,
      currentOrder: 1,
      totalPlayers: 2,
    });

    expect(result.targetPos).toBe(100);
    expect(result.finalPos).toBe(100);
    expect(result.isGameOver).toBe(true);
  });

  it('Scenario 9: Ladder ending at 100 -> Win immediately', () => {
    // If a ladder top is 100 (e.g. 80 -> 100)
    const customLadders = { 80: 100 };
    const result = simulateRoll({
      fromPos: 75,
      roll: 5,
      currentOrder: 1,
      totalPlayers: 2,
      ladders: customLadders,
    });

    expect(result.targetPos).toBe(80);
    expect(result.finalPos).toBe(100);
    expect(result.eventType).toBe('LADDER');
    expect(result.isGameOver).toBe(true);
  });

  it('Scenario 10: Four-player turn rotation', () => {
    // Player 1 -> 2
    let turn = simulateRoll({ fromPos: 0, roll: 2, currentOrder: 1, totalPlayers: 4 });
    expect(turn.nextOrder).toBe(2);

    // Player 2 -> 3
    turn = simulateRoll({ fromPos: 0, roll: 4, currentOrder: 2, totalPlayers: 4 });
    expect(turn.nextOrder).toBe(3);

    // Player 3 -> 4
    turn = simulateRoll({ fromPos: 0, roll: 1, currentOrder: 3, totalPlayers: 4 });
    expect(turn.nextOrder).toBe(4);

    // Player 4 -> 1
    turn = simulateRoll({ fromPos: 0, roll: 6, currentOrder: 4, totalPlayers: 4 });
    expect(turn.nextOrder).toBe(1);
  });

  it('Scenario 11: Authoritative board configuration validation', () => {
    const snakeVisuals = buildSnakeVisuals(canonicalSnakes);
    const ladderVisuals = buildLadderVisuals(canonicalLadders);

    // Each snake must have head > tail
    snakeVisuals.forEach((s) => {
      expect(s.head).toBeGreaterThan(s.tail);
      expect(s.head).toBeLessThanOrEqual(100);
      expect(s.tail).toBeGreaterThanOrEqual(1);
    });

    // Each ladder must have top > from (base)
    ladderVisuals.forEach((l) => {
      expect(l.to).toBeGreaterThan(l.from);
      expect(l.to).toBeLessThanOrEqual(100);
      expect(l.from).toBeGreaterThanOrEqual(1);
    });

    // Square 100 must not be a trigger
    expect(canonicalSnakes[100]).toBeUndefined();
    expect(canonicalLadders[100]).toBeUndefined();
  });
});
