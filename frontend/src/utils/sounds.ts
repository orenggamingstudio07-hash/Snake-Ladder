import { playProceduralSound } from "./proceduralAudio";

/**
 * Portable game SFX helper — copy into any React / Vite / CRA project.
 *
 * Put MP3s under `public/sounds/` (CRA) or `public/sounds/` (Vite).
 * Paths below match the filenames in this package's `sounds/` folder.
 */

const SOUND_FILES = {
  /** Dice tumble / roll click */
  diceRolling: "/sounds/DiceRolling.mp3",
  /** One hop while a pawn moves cell-by-cell */
  pawnMove: "/sounds/passingNext.mp3",
  /** Pawn reaches home / inside finish */
  pawnHome: "/sounds/inside.mp3",
  /** Capture / kill / sent out of board */
  pawnOut: "/sounds/fahhh_KcgAXfs.mp3",
  /** Landed on star / safe special tile */
  star: "/sounds/star%20sound.mp3",
  matchStart: "/sounds/match%20start.mp3",
  countdownDing: "/sounds/tunetank.com_scroll-ding-counting-slow.mp3",
  playerLost: "/sounds/mixkit-player-losing-or-failing-2042.mp3",
  playerWin: "/sounds/win-audio.mp3",
} as const;

export type TGameSound = keyof typeof SOUND_FILES;

const MUSIC_PREF_KEY = "game-music-enabled";

const DEFAULT_VOLUME: Record<TGameSound, number> = {
  diceRolling: 0.72,
  pawnMove: 0.38,
  pawnHome: 0.62,
  pawnOut: 0.85,
  star: 0.72,
  matchStart: 0.78,
  countdownDing: 0.62,
  playerLost: 0.8,
  playerWin: 0.85,
};

/** Sounds that may overlap (clone node so hops don't cut each other). */
const CLONE_ON_PLAY: ReadonlySet<TGameSound> = new Set([
  "pawnMove",
  "pawnOut",
  "star",
  "matchStart",
  "countdownDing",
  "playerLost",
  "playerWin",
  "pawnHome",
]);

const cache = new Map<TGameSound, HTMLAudioElement>();
let bgMusic: HTMLAudioElement | null = null;
let musicEnabled = readMusicPref();

function readMusicPref(): boolean {
  try {
    const raw = localStorage.getItem(MUSIC_PREF_KEY);
    if (raw === null) return true;
    return raw !== "0" && raw !== "false";
  } catch {
    return true;
  }
}

function writeMusicPref(enabled: boolean) {
  try {
    localStorage.setItem(MUSIC_PREF_KEY, enabled ? "1" : "0");
  } catch {
    // ignore
  }
}

export const isMusicEnabled = () => musicEnabled;

export const setMusicEnabled = (enabled: boolean) => {
  musicEnabled = enabled;
  writeMusicPref(enabled);
  if (!enabled) stopBackgroundMusic();
};

export const toggleMusicEnabled = () => {
  setMusicEnabled(!musicEnabled);
  return musicEnabled;
};

const getAudio = (name: TGameSound) => {
  let audio = cache.get(name);
  if (!audio) {
    audio = new Audio(SOUND_FILES[name]);
    audio.preload = "auto";
    cache.set(name, audio);
  }
  return audio;
};

/** Studio audio clips played directly via preloaded HTMLAudio first (rich fanfare / outcome SFX). */
const PREFER_STUDIO_AUDIO: ReadonlySet<TGameSound> = new Set([
  "playerWin",
  "playerLost",
]);

const playAudioElement = (name: TGameSound, targetVol: number): boolean => {
  if (typeof Audio === "undefined") return false;
  try {
    const base = getAudio(name);
    if (!base || typeof base.play !== "function") return false;
    const audio = CLONE_ON_PLAY.has(name)
      ? (base.cloneNode(true) as HTMLAudioElement)
      : base;
    audio.volume = Math.min(1, targetVol);
    audio.currentTime = 0;
    const p = audio.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        playProceduralSound(name as any, targetVol);
      });
    }
    return true;
  } catch {
    return false;
  }
};

/**
 * Play a short SFX.
 * Call from a user gesture first (click) so browsers allow audio.
 */
export const playSound = (name: TGameSound, volume?: number) => {
  if (!musicEnabled || typeof window === 'undefined') return;

  const targetVol = volume ?? DEFAULT_VOLUME[name] ?? 0.55;

  // Prefer full studio MP3 fanfare/outcome clips for win & loss events
  if (PREFER_STUDIO_AUDIO.has(name)) {
    if (playAudioElement(name, targetVol)) return;
  }

  // 1. Instant zero-latency procedural Web Audio synthesis
  const synthSuccess = playProceduralSound(name as any, targetVol);
  if (synthSuccess) return;

  // 2. Fallback to generated studio WAV / MP3 Audio Element
  playAudioElement(name, targetVol);
};

export const startBackgroundMusic = (_volume?: number) => {
  // Background music has been completely removed per user request
  stopBackgroundMusic();
};

export const stopBackgroundMusic = () => {
  try {
    if (!bgMusic || typeof bgMusic.pause !== 'function') return;
    bgMusic.pause();
    bgMusic.currentTime = 0;
    bgMusic = null;
  } catch {
    // ignore
  }
};

/** Warm the HTMLAudio cache (call after first click / match start). */
export const preloadGameSounds = () => {
  (Object.keys(SOUND_FILES) as TGameSound[]).forEach((name) => {
    getAudio(name);
  });
};
