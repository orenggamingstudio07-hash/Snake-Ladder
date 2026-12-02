/**
 * Autonomous Audio Synthesizer for Snake & Ladder
 * Generates studio-quality, mathematically synthesized 16-bit 44.1kHz PCM WAV audio
 * tailored specifically for the authentic carved jungle hardwood board game theme.
 */

const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 44100;

function createWavBuffer(samples, sampleRate = SAMPLE_RATE) {
  const numChannels = 1;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples.length * bytesPerSample;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(bytesPerSample * 8, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.floor(s < 0 ? s * 32768 : s * 32767), 44 + i * 2);
  }
  return buffer;
}

// Pseudo-random noise generator with seed for consistency
let noiseSeed = 12345;
function pseudoNoise() {
  noiseSeed = (noiseSeed * 1664525 + 1013904223) % 4294967296;
  return (noiseSeed / 4294967296) * 2 - 1;
}

/**
 * 1. DICE ROLLING: Real acoustic wooden cube die tumbling & bouncing on carved hardwood
 * 5 tumbling impacts with natural physics clatter + firm solid final table settle
 */
function generateDiceRolling() {
  const duration = 0.65;
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);

  const bounces = [
    { t: 0.00, freq: 440, dur: 0.040, vol: 0.70 },
    { t: 0.09, freq: 520, dur: 0.038, vol: 0.65 },
    { t: 0.20, freq: 410, dur: 0.035, vol: 0.55 },
    { t: 0.33, freq: 480, dur: 0.032, vol: 0.48 },
    { t: 0.48, freq: 260, dur: 0.090, vol: 0.92 }, // Solid final landing impact
  ];

  bounces.forEach(({ t, freq, dur, vol }) => {
    const start = Math.floor(t * SAMPLE_RATE);
    const end = Math.min(n, start + Math.floor(dur * SAMPLE_RATE));
    for (let i = start; i < end; i++) {
      const dt = (i - start) / SAMPLE_RATE;
      // Crisp wooden contact click
      const clickEnv = Math.exp(-dt * 600);
      const click = pseudoNoise() * clickEnv * 0.45;

      // Warm wooden body resonance (fundamental + first harmonic)
      const bodyEnv = Math.exp(-dt * 55);
      const woodTone = (Math.sin(2 * Math.PI * freq * dt) + 0.3 * Math.sin(2 * Math.PI * (freq * 1.9) * dt)) * bodyEnv * 0.55;

      // For final landing thud (freq = 260), add a deep table surface thump
      const tableThud = freq <= 300 ? Math.sin(2 * Math.PI * 130 * dt) * Math.exp(-dt * 30) * 0.6 : 0;

      out[i] += vol * (click + woodTone + tableThud);
    }
  });

  // Normalize to 0.90 peak
  let maxVal = 0;
  for (let i = 0; i < n; i++) {
    if (Math.abs(out[i]) > maxVal) maxVal = Math.abs(out[i]);
  }
  if (maxVal > 0) {
    const scale = 0.90 / maxVal;
    for (let i = 0; i < n; i++) out[i] *= scale;
  }

  return out;
}

/**
 * 2. PAWN MOVE: Turned hardwood Staunton pawn hopping & tapping into cell
 * Crisp transient contact + warm wooden body resonance
 */
function generatePawnMove() {
  const duration = 0.20;
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);

  const freq = 420; // Hardwood fundamental
  for (let i = 0; i < n; i++) {
    const dt = i / SAMPLE_RATE;
    // Rapid transient impact (0 - 5ms)
    const clickEnv = Math.exp(-dt * 500);
    const click = pseudoNoise() * clickEnv * 0.65;

    // Resonant wooden body tap (5ms - 60ms)
    const bodyEnv = Math.exp(-dt * 36);
    const tone1 = Math.sin(2 * Math.PI * freq * dt);
    const tone2 = 0.4 * Math.sin(2 * Math.PI * (freq * 2.1) * dt);
    const tone3 = 0.15 * Math.sin(2 * Math.PI * (freq * 3.2) * dt);

    out[i] = (click + bodyEnv * (tone1 + tone2 + tone3)) * 0.85;
  }
  return out;
}

/**
 * 3. SNAKE HISS & SLIDE: Dramatic strike, sibilant hiss, and descending serpentine glide
 */
function generateSnakeHiss() {
  const duration = 1.6;
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);

  // Bandpass filter state
  let b0 = 0, b1 = 0, b2 = 0;

  for (let i = 0; i < n; i++) {
    const dt = i / SAMPLE_RATE;

    // Stage 1: Sharp snake strike bite (0 to 0.15s)
    let bite = 0;
    if (dt < 0.12) {
      const bitePitch = 850 * Math.exp(-dt * 35);
      const biteEnv = Math.exp(-dt * 30);
      bite = (Math.sin(2 * Math.PI * bitePitch * dt) + pseudoNoise() * 0.6) * biteEnv * 0.85;
    }

    // Stage 2: Sibilant snake hiss (0.1s to 1.1s)
    let hiss = 0;
    if (dt >= 0.08 && dt < 1.1) {
      const hissTime = dt - 0.08;
      // Swelling envelope
      const hissEnv = Math.sin(Math.min(1, hissTime / 0.9) * Math.PI) * 0.45;
      const rawNoise = pseudoNoise();
      // Simple 2-pole bandpass around 4.5kHz
      b0 = 0.18 * rawNoise + 0.82 * b0;
      b1 = 0.22 * b0 + 0.78 * b1;
      hiss = (b0 - b1) * hissEnv;
    }

    // Stage 3: Serpentine descending pitch glide down the snake (0.3s to 1.6s)
    let slide = 0;
    if (dt >= 0.25) {
      const slideTime = dt - 0.25;
      const progress = slideTime / 1.35;
      const slideFreq = 520 * Math.pow(0.22, progress); // Smooth exponential pitch glide from 520Hz down to 114Hz
      const slideEnv = Math.sin(Math.min(1, progress) * Math.PI) * 0.48;
      // Lateral serpentine wobble modulation
      const wobble = 1 + 0.18 * Math.sin(2 * Math.PI * 6.5 * dt);
      slide = Math.sin(2 * Math.PI * slideFreq * dt) * wobble * slideEnv;
    }

    out[i] = bite + hiss + slide;
  }
  return out;
}

/**
 * 4. LADDER CLIMB: Ascending golden wooden marimba / gamelan arpeggio
 */
function generateLadderClimb() {
  const duration = 0.85;
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);

  // Pentatonic golden ascent: C5, E5, G5, B5, C6
  const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
  const stepTime = 0.12;

  notes.forEach((freq, idx) => {
    const startIdx = Math.floor(idx * stepTime * SAMPLE_RATE);
    const endIdx = Math.min(n, startIdx + Math.floor(0.4 * SAMPLE_RATE));

    for (let i = startIdx; i < endIdx; i++) {
      const dt = (i - startIdx) / SAMPLE_RATE;
      const env = Math.exp(-dt * 12);
      const tone1 = Math.sin(2 * Math.PI * freq * dt);
      const tone2 = 0.3 * Math.sin(2 * Math.PI * (freq * 2.76) * dt); // Marimba bar overtone
      const tone3 = 0.15 * Math.sin(2 * Math.PI * (freq * 4.1) * dt); // Crystal bell chime
      out[i] += env * (tone1 + tone2 + tone3) * 0.45;
    }
  });

  return out;
}

/**
 * 5. STAR SAFE TILE: Shimmering celestial reward chime
 */
function generateStarSound() {
  const duration = 0.6;
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const dt = i / SAMPLE_RATE;
    const env = Math.exp(-dt * 6.5);
    const vibrato = 1 + 0.05 * Math.sin(2 * Math.PI * 12 * dt);
    const f1 = 1174.66 * (1 + dt * 0.3); // Ascending D6
    const f2 = 1760.00; // A6
    const f3 = 2349.32; // D7
    const s1 = Math.sin(2 * Math.PI * f1 * dt * vibrato);
    const s2 = 0.45 * Math.sin(2 * Math.PI * f2 * dt);
    const s3 = 0.25 * Math.sin(2 * Math.PI * f3 * dt);
    out[i] = env * (s1 + s2 + s3) * 0.55;
  }
  return out;
}

/**
 * 6. COUNTDOWN DING: Crisp resonant wooden temple block tick
 */
function generateCountdownDing() {
  const duration = 0.22;
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const dt = i / SAMPLE_RATE;
    const click = dt < 0.005 ? pseudoNoise() * 0.6 * Math.exp(-dt * 800) : 0;
    const env = Math.exp(-dt * 32);
    const tone = Math.sin(2 * Math.PI * 784 * dt) + 0.35 * Math.sin(2 * Math.PI * 1568 * dt);
    out[i] = (click + env * tone) * 0.75;
  }
  return out;
}

/**
 * 7. MATCH START: Heavy wooden ceremonial gong & chime
 */
function generateMatchStart() {
  const duration = 1.3;
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);

  const chord = [261.63, 392.00, 523.25, 659.25]; // C major full chord
  chord.forEach((freq, idx) => {
    for (let i = 0; i < n; i++) {
      const dt = i / SAMPLE_RATE;
      const env = Math.exp(-dt * (2.8 + idx * 0.6));
      out[i] += env * Math.sin(2 * Math.PI * freq * dt) * 0.28;
    }
  });

  // Transient drum impact
  for (let i = 0; i < Math.floor(0.12 * SAMPLE_RATE); i++) {
    const dt = i / SAMPLE_RATE;
    const drumPitch = 140 * Math.exp(-dt * 40);
    out[i] += Math.sin(2 * Math.PI * drumPitch * dt) * Math.exp(-dt * 25) * 0.6;
  }

  return out;
}

/**
 * 8. WIN AUDIO: Royal triumphant fanfare
 */
function generatePlayerWin() {
  const duration = 2.4;
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);

  const melody = [
    { t: 0.0, f: 523.25, d: 0.25 }, // C5
    { t: 0.22, f: 659.25, d: 0.25 }, // E5
    { t: 0.44, f: 783.99, d: 0.25 }, // G5
    { t: 0.66, f: 1046.50, d: 1.6 }, // C6 (High sustained climax)
  ];

  melody.forEach(({ t, f, d }) => {
    const startIdx = Math.floor(t * SAMPLE_RATE);
    const endIdx = Math.min(n, startIdx + Math.floor(d * SAMPLE_RATE));
    for (let i = startIdx; i < endIdx; i++) {
      const dt = (i - startIdx) / SAMPLE_RATE;
      const env = Math.exp(-dt * (2.5 / d));
      const tone1 = Math.sin(2 * Math.PI * f * dt);
      const tone2 = 0.4 * Math.sin(2 * Math.PI * f * 2 * dt);
      const tone3 = 0.25 * Math.sin(2 * Math.PI * f * 3 * dt);
      out[i] += env * (tone1 + tone2 + tone3) * 0.45;
    }
  });

  return out;
}

/**
 * 9. PLAYER LOST: Soft gentle descending minor chime
 */
function generatePlayerLost() {
  const duration = 1.2;
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);

  const melody = [
    { t: 0.0, f: 392.00, d: 0.35 }, // G4
    { t: 0.3, f: 311.13, d: 0.35 }, // Eb4
    { t: 0.6, f: 261.63, d: 0.55 }, // C4
  ];

  melody.forEach(({ t, f, d }) => {
    const startIdx = Math.floor(t * SAMPLE_RATE);
    const endIdx = Math.min(n, startIdx + Math.floor(d * SAMPLE_RATE));
    for (let i = startIdx; i < endIdx; i++) {
      const dt = (i - startIdx) / SAMPLE_RATE;
      const env = Math.exp(-dt * 4);
      const tone = Math.sin(2 * Math.PI * f * dt) + 0.3 * Math.sin(2 * Math.PI * f * 2 * dt);
      out[i] += env * tone * 0.4;
    }
  });

  return out;
}

// Generate and write all files
const soundDir = path.resolve(__dirname, '../public/sounds');
if (!fs.existsSync(soundDir)) {
  fs.mkdirSync(soundDir, { recursive: true });
}

const sounds = {
  // Primary matching audio files
  'DiceRolling.mp3': generateDiceRolling(),
  'passingNext.mp3': generatePawnMove(),
  'fahhh_KcgAXfs.mp3': generateSnakeHiss(),
  'inside.mp3': generateLadderClimb(),
  'star sound.mp3': generateStarSound(),
  'match start.mp3': generateMatchStart(),
  'tunetank.com_scroll-ding-counting-slow.mp3': generateCountdownDing(),
  'win-audio.mp3': generatePlayerWin(),
  'mixkit-player-losing-or-failing-2042.mp3': generatePlayerLost(),

  // Clean canonical .wav versions
  'diceRolling.wav': generateDiceRolling(),
  'pawnMove.wav': generatePawnMove(),
  'snakeHiss.wav': generateSnakeHiss(),
  'ladderClimb.wav': generateLadderClimb(),
  'star.wav': generateStarSound(),
  'matchStart.wav': generateMatchStart(),
  'countdownDing.wav': generateCountdownDing(),
  'playerWin.wav': generatePlayerWin(),
  'playerLost.wav': generatePlayerLost(),
};

console.log('Generating authentic jungle wooden sound effects...');
for (const [filename, samples] of Object.entries(sounds)) {
  const filePath = path.join(soundDir, filename);
  const buf = createWavBuffer(samples);
  fs.writeFileSync(filePath, buf);
  console.log(`✓ Generated ${filename} (${buf.length} bytes, ${(samples.length / SAMPLE_RATE).toFixed(2)}s)`);
}
console.log('All sound effects successfully generated!');
