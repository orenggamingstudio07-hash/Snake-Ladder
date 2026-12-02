/**
 * Helpers for pawn movement / out / home SFX during cell-by-cell animation.
 * Wire these into your hop loop (same pattern as Ludo King OnlineGame).
 */
import { playSound } from "./sounds";
import { playProceduralSound } from "./proceduralAudio";

let pawnStepCounter = 0;

/** Call once per board cell hop with micro-pitch acoustic variations. */
export function playPawnHop(options?: { isStar?: boolean; isHome?: boolean; stepIndex?: number }) {
  if (options?.isHome) {
    playSound("pawnHome");
    return;
  }
  if (options?.isStar) {
    playSound("star");
    return;
  }
  pawnStepCounter++;
  const step = options?.stepIndex ?? pawnStepCounter;
  const synthSuccess = playProceduralSound("pawnMove", 0.55, step);
  if (!synthSuccess) {
    playSound("pawnMove");
  }
}

/** Capture / snake bite & downward slide SFX. */
export function playPawnOut() {
  const synthSuccess = playProceduralSound("pawnOut", 0.78);
  if (!synthSuccess) {
    playSound("pawnOut");
  }
}

/** Ladder climb / victory finish SFX. */
export function playPawnInside() {
  const synthSuccess = playProceduralSound("inside", 0.65);
  if (!synthSuccess) {
    playSound("pawnHome");
  }
}

/**
 * Example hop loop (copy into your game):
 *
 * ```ts
 * import { playPawnHop, playPawnOut } from "./pawnSounds";
 * import { playSound } from "./sounds";
 *
 * async function animateMove(path: Cell[], hopMs = 200) {
 *   for (let i = 0; i < path.length; i++) {
 *     const cell = path[i];
 *     playPawnHop({ isStar: cell.isStar, isHome: cell.isHome });
 *     // update pawn position in state...
 *     await sleep(hopMs);
 *   }
 * }
 *
 * async function animateCapture(victims) {
 *   playPawnOut();
 *   // walk victims back to jail...
 * }
 *
 * // Dice click:
 * playSound("diceRolling");
 * ```
 */
export function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}
