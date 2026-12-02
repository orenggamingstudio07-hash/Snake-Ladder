/**
 * Ultra-Low Latency Procedural Web Audio Engine
 * High-definition real-time sound synthesis for the Jungle Wood Snake & Ladder experience.
 *
 * Provides:
 * - 0ms instant playback (zero network latency, zero MP3 decoding delay)
 * - Authentic hardwood acoustics (Staunton lathe-turned piece taps, bone die clatters)
 * - Micro-pitch variations on pawn steps so multi-cell hops sound completely natural
 * - Sibilant snake hissing + serpentine descent glides
 * - Ascending golden marimba/gamelan ladder chimes
 */

export type TProceduralSound =
  | 'diceRolling'
  | 'pawnMove'
  | 'pawnHome'
  | 'inside'
  | 'pawnOut'
  | 'star'
  | 'matchStart'
  | 'countdownDing'
  | 'playerLost'
  | 'playerWin';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;

  if (!audioCtx) {
    try {
      audioCtx = new AudioContextClass();
    } catch {
      return null;
    }
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => undefined);
  }

  return audioCtx;
}

/** Pre-generates pink/white noise buffer for snappy transient clicks and snake hisses */
let noiseBuffer: AudioBuffer | null = null;
function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (!noiseBuffer) {
    const bufferSize = ctx.sampleRate * 2; // 2 seconds of noise
    noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Pink-ish noise filter
      b0 = 0.997 * b0 + white * 0.05;
      b1 = 0.985 * b1 + white * 0.1;
      b2 = 0.95 * b2 + white * 0.2;
      output[i] = (b0 + b1 + b2 + white * 0.3) * 0.4;
    }
  }
  return noiseBuffer;
}

/**
 * Triggers a single physical wood-on-wood impact using filtered dry noise transients
 * and ultra-short inharmonic wooden body modes (never sustained musical beeps).
 */
function triggerWoodDiceImpact(
  ctx: AudioContext,
  dest: AudioNode,
  noiseBuf: AudioBuffer,
  time: number,
  energy: number,
  woodPitch: number,
  isFinalSettle = false
): void {
  const jitter = 0.94 + Math.random() * 0.12;
  const f1 = woodPitch * jitter;
  const f2 = f1 * (1.64 + Math.random() * 0.14);

  // 1. Crisp Wood-Contact Noise Snap (bandpass filtered pink/white noise burst)
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = noiseBuf;
  // Pick a random slice inside the 2s noise buffer so bursts don't repeat identically
  const noiseOffset = Math.random() * 1.4;

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.setValueAtTime(
    isFinalSettle ? 1350 * jitter : (1900 + Math.random() * 1500),
    time
  );
  bandpass.Q.setValueAtTime(isFinalSettle ? 2.2 : 3.4, time);

  const noiseGain = ctx.createGain();
  const snapDur = isFinalSettle ? 0.024 : 0.013;
  noiseGain.gain.setValueAtTime(Math.max(0.001, energy * 0.95), time);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, time + snapDur);

  noiseSrc.connect(bandpass);
  bandpass.connect(noiseGain);
  noiseGain.connect(dest);
  noiseSrc.start(time, noiseOffset, snapDur + 0.01);

  // 2. Two Short Inharmonic Hardwood Modal Resonances (fast downward pitch + 10-18ms decay)
  const mode1 = ctx.createOscillator();
  const mode1Gain = ctx.createGain();
  const mode1Dur = isFinalSettle ? 0.026 : 0.015;
  mode1.type = 'sine';
  mode1.frequency.setValueAtTime(f1, time);
  mode1.frequency.exponentialRampToValueAtTime(Math.max(120, f1 * 0.42), time + mode1Dur);
  mode1Gain.gain.setValueAtTime(energy * 0.42, time);
  mode1Gain.gain.exponentialRampToValueAtTime(0.001, time + mode1Dur);
  mode1.connect(mode1Gain);
  mode1Gain.connect(dest);
  mode1.start(time);
  mode1.stop(time + mode1Dur + 0.004);

  const mode2 = ctx.createOscillator();
  const mode2Gain = ctx.createGain();
  const mode2Dur = 0.011;
  mode2.type = 'sine';
  mode2.frequency.setValueAtTime(f2, time);
  mode2.frequency.exponentialRampToValueAtTime(Math.max(200, f2 * 0.52), time + mode2Dur);
  mode2Gain.gain.setValueAtTime(energy * 0.25, time);
  mode2Gain.gain.exponentialRampToValueAtTime(0.001, time + mode2Dur);
  mode2.connect(mode2Gain);
  mode2Gain.connect(dest);
  mode2.start(time);
  mode2.stop(time + mode2Dur + 0.004);

  // 3. Heavy Solid Hardwood Tabletop Resonance Thud (weighted on primary & final landings)
  if (isFinalSettle || energy >= 0.65) {
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    const thudDur = isFinalSettle ? 0.055 : 0.028;
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(isFinalSettle ? 170 : 210, time);
    thudOsc.frequency.exponentialRampToValueAtTime(isFinalSettle ? 56 : 82, time + thudDur);
    thudGain.gain.setValueAtTime(
      isFinalSettle ? energy * 0.68 : energy * 0.28,
      time
    );
    thudGain.gain.exponentialRampToValueAtTime(0.001, time + thudDur);
    thudOsc.connect(thudGain);
    thudGain.connect(dest);
    thudOsc.start(time);
    thudOsc.stop(time + thudDur + 0.005);
  }
}

/**
 * 1. REALISTIC ACOUSTIC WOODEN DICE TUMBLE
 * Simulates physical die toss, double-tap corner/edge clatters, and heavy board settle.
 */
export function synthDiceRoll(masterVolume = 0.78): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  const startDelay = ctx.state === 'suspended' ? 0.02 : 0.003;
  const now = ctx.currentTime + startDelay;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(masterVolume, now);
  masterGain.connect(ctx.destination);

  const noiseBuf = getNoiseBuffer(ctx);

  // Realistic tumbling bounce clusters matching the 0.55s 3D cube settle
  const impacts = [
    { delay: 0.0, energy: 0.36, pitch: 840, settle: false },   // Release flick
    { delay: 0.032, energy: 0.32, pitch: 920, settle: false }, // Airy secondary tap
    { delay: 0.094, energy: 0.78, pitch: 690, settle: false }, // Bounce 1 (corner hit)
    { delay: 0.114, energy: 0.52, pitch: 790, settle: false }, // Immediate edge clack
    { delay: 0.194, energy: 0.68, pitch: 640, settle: false }, // Bounce 2
    { delay: 0.217, energy: 0.45, pitch: 760, settle: false }, // Edge follow-through
    { delay: 0.304, energy: 0.55, pitch: 610, settle: false }, // Bounce 3
    { delay: 0.331, energy: 0.34, pitch: 730, settle: false }, // Corner graze
    { delay: 0.404, energy: 0.41, pitch: 580, settle: false }, // Low hop
    { delay: 0.478, energy: 0.96, pitch: 440, settle: true },  // Solid flat-face settle on wood
    { delay: 0.52, energy: 0.24, pitch: 660, settle: false },  // Micro settle rock
  ];

  impacts.forEach(({ delay, energy, pitch, settle }, idx) => {
    // Organic ±4ms jitter on middle tumble taps so consecutive rolls feel alive
    const timeJitter = idx === 0 || settle ? 0 : (Math.random() - 0.5) * 0.008;
    const t = Math.max(now, now + delay + timeJitter);
    triggerWoodDiceImpact(ctx, masterGain, noiseBuf, t, energy, pitch, settle);
  });

  return true;
}

/**
 * 2. HARDWOOD PAWN HOP
 * Solid turned lathe wood pawn tapping onto the board square
 * Accepts optional step counter to apply natural micro-pitch variation
 */
export function synthPawnHop(stepIndex = 0, masterVolume = 0.55): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  const now = ctx.currentTime;
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(masterVolume, now);
  masterGain.connect(ctx.destination);

  // Slight micro-pitch variations (+-15Hz) so consecutive hops sound authentic
  const microPitch = ((stepIndex % 3) - 1) * 16;
  const baseFreq = 415 + microPitch;

  // 1. Transient click (sharp wood contact)
  const clickOsc = ctx.createOscillator();
  const clickGain = ctx.createGain();
  clickOsc.type = 'triangle';
  clickOsc.frequency.setValueAtTime(1400, now);
  clickOsc.frequency.exponentialRampToValueAtTime(120, now + 0.006);
  clickGain.gain.setValueAtTime(0.75, now);
  clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.006);
  clickOsc.connect(clickGain);
  clickGain.connect(masterGain);
  clickOsc.start(now);
  clickOsc.stop(now + 0.007);

  // 2. Resonant hardwood body (warm Staunton pedestal ring)
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(baseFreq, now);
  gain.gain.setValueAtTime(0.65, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + 0.06);

  // 3. Second harmonic for rich acoustic timbre
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(baseFreq * 2.08, now);
  gain2.gain.setValueAtTime(0.22, now);
  gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
  osc2.connect(gain2);
  gain2.connect(masterGain);
  osc2.start(now);
  osc2.stop(now + 0.045);

  return true;
}

/**
 * 3. SNAKE BITE & SERPENTINE DESCENT GLIDE
 * Venomous snap strike + sibilant snake hiss (ssss) + descending pitch sweep
 */
export function synthSnakeBiteAndSlide(masterVolume = 0.78): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  const now = ctx.currentTime;
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(masterVolume, now);
  masterGain.connect(ctx.destination);

  // 1. Menacing strike bite snap (0 to 0.12s)
  const snapOsc = ctx.createOscillator();
  const snapGain = ctx.createGain();
  snapOsc.type = 'sawtooth';
  snapOsc.frequency.setValueAtTime(750, now);
  snapOsc.frequency.exponentialRampToValueAtTime(90, now + 0.08);
  snapGain.gain.setValueAtTime(0.75, now);
  snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
  snapOsc.connect(snapGain);
  snapGain.connect(masterGain);
  snapOsc.start(now);
  snapOsc.stop(now + 0.11);

  // 2. Sibilant snake hiss (sssssh) using bandpassed noise (0.05 to 1.1s)
  const noise = getNoiseBuffer(ctx);
  const noiseSource = ctx.createBufferSource();
  noiseSource.buffer = noise;

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.setValueAtTime(4200, now + 0.05);
  bandpass.frequency.linearRampToValueAtTime(2600, now + 1.1);
  bandpass.Q.setValueAtTime(3.2, now);

  const hissGain = ctx.createGain();
  hissGain.gain.setValueAtTime(0.001, now + 0.05);
  hissGain.gain.linearRampToValueAtTime(0.55, now + 0.25);
  hissGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

  noiseSource.connect(bandpass);
  bandpass.connect(hissGain);
  hissGain.connect(masterGain);
  noiseSource.start(now + 0.05);
  noiseSource.stop(now + 1.2);

  // 3. Serpentine descending pitch glide down the snake's curves (0.2s to 1.55s)
  const glideOsc = ctx.createOscillator();
  const glideGain = ctx.createGain();
  glideOsc.type = 'sine';
  glideOsc.frequency.setValueAtTime(480, now + 0.2);
  glideOsc.frequency.exponentialRampToValueAtTime(110, now + 1.5);
  glideGain.gain.setValueAtTime(0.001, now + 0.2);
  glideGain.gain.linearRampToValueAtTime(0.42, now + 0.5);
  glideGain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
  glideOsc.connect(glideGain);
  glideGain.connect(masterGain);
  glideOsc.start(now + 0.2);
  glideOsc.stop(now + 1.6);

  return true;
}

/**
 * 4. LADDER CLIMB
 * Ascending golden wooden marimba / gamelan arpeggio (C5 -> E5 -> G5 -> B5 -> C6)
 */
export function synthLadderClimb(masterVolume = 0.65): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  const now = ctx.currentTime;
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(masterVolume, now);
  masterGain.connect(ctx.destination);

  const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
  const stepTime = 0.11;

  notes.forEach((freq, idx) => {
    const t = now + idx * stepTime;

    // Wooden bar fundamental
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.55, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.38);

    // Bright golden chime harmonic (2.75x)
    const bellOsc = ctx.createOscillator();
    const bellGain = ctx.createGain();
    bellOsc.type = 'sine';
    bellOsc.frequency.setValueAtTime(freq * 2.76, t);
    bellGain.gain.setValueAtTime(0.18, t);
    bellGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    bellOsc.connect(bellGain);
    bellGain.connect(masterGain);
    bellOsc.start(t);
    bellOsc.stop(t + 0.25);
  });

  return true;
}

/**
 * 5. CELESTIAL STAR CHIME
 */
export function synthStarSound(masterVolume = 0.65): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  const now = ctx.currentTime;
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(masterVolume, now);
  masterGain.connect(ctx.destination);

  const freqs = [1174.66, 1760.0, 2349.32]; // D6, A6, D7
  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.linearRampToValueAtTime(f * 1.15, now + 0.45);
    gain.gain.setValueAtTime(0.4 / (idx + 1), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.6);
  });

  return true;
}

/**
 * 6. COUNTDOWN TIMER TICK
 */
export function synthCountdownDing(masterVolume = 0.55): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  const now = ctx.currentTime;
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(masterVolume, now);
  masterGain.connect(ctx.destination);

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(784, now);
  gain.gain.setValueAtTime(0.65, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + 0.09);

  return true;
}

/**
 * 7. MATCH START CEREMONIAL GONG
 */
export function synthMatchStart(masterVolume = 0.72): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  const now = ctx.currentTime;
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(masterVolume, now);
  masterGain.connect(ctx.destination);

  const chord = [261.63, 392.0, 523.25, 659.25];
  chord.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.4 / (idx + 1), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 1.25);
  });

  return true;
}

/**
 * 8. ROYAL VICTORY FANFARE & GOLDEN SPARKLE ARPEGGIO
 */
export function synthPlayerWin(masterVolume = 0.88): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  const now = ctx.currentTime;
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(masterVolume, now);
  masterGain.connect(ctx.destination);

  // Brass-like celebratory fanfare cadence (C major -> F major -> G major -> High C triumph)
  const fanfare = [
    { t: 0.0, freqs: [523.25, 659.25], d: 0.16, amp: 0.38 },
    { t: 0.14, freqs: [659.25, 783.99], d: 0.16, amp: 0.42 },
    { t: 0.28, freqs: [783.99, 987.77], d: 0.2, amp: 0.45 },
    { t: 0.46, freqs: [523.25, 659.25, 783.99, 1046.5], d: 1.35, amp: 0.34 },
  ];

  fanfare.forEach(({ t, freqs, d, amp }) => {
    const start = now + t;
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === freqs.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(amp / Math.sqrt(freqs.length), start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, start + d);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(start);
      osc.stop(start + d + 0.05);
    });
  });

  // Shimmering coin/bell sparkles trailing the fanfare chord
  const sparkles = [1046.5, 1318.51, 1567.98, 2093.0];
  sparkles.forEach((f, idx) => {
    const start = now + 0.56 + idx * 0.075;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.18, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(start);
    osc.stop(start + 0.48);
  });

  return true;
}

/**
 * 9. GENTLE MELANCHOLIC LOSS
 */
export function synthPlayerLost(masterVolume = 0.68): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  const now = ctx.currentTime;
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(masterVolume, now);
  masterGain.connect(ctx.destination);

  const melody = [
    { t: 0.0, f: 392.0, d: 0.32 }, // G4
    { t: 0.3, f: 311.13, d: 0.32 }, // Eb4
    { t: 0.6, f: 261.63, d: 0.55 }, // C4
  ];

  melody.forEach(({ t, f, d }) => {
    const start = now + t;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, start);
    gain.gain.setValueAtTime(0.45, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + d);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(start);
    osc.stop(start + d + 0.05);
  });

  return true;
}

/**
 * Master dispatcher for procedural Web Audio sound synthesis
 */
export function playProceduralSound(
  name: TProceduralSound,
  volume?: number,
  stepIndex?: number
): boolean {
  try {
    switch (name) {
      case 'diceRolling':
        return synthDiceRoll(volume);
      case 'pawnMove':
        return synthPawnHop(stepIndex ?? 0, volume);
      case 'pawnOut':
        return synthSnakeBiteAndSlide(volume);
      case 'inside':
      case 'pawnHome':
        return synthLadderClimb(volume);
      case 'star':
        return synthStarSound(volume);
      case 'countdownDing':
        return synthCountdownDing(volume);
      case 'matchStart':
        return synthMatchStart(volume);
      case 'playerWin':
        return synthPlayerWin(volume);
      case 'playerLost':
        return synthPlayerLost(volume);
      default:
        return false;
    }
  } catch {
    return false;
  }
}
