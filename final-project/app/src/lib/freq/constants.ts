// 소리에 쓰이는 숫자: gyeol 원본에서 잰 값 그대로. 숨 한모금은 뇌파 상한만 감마 40Hz까지 넓혔다.

export type WaveMode = 'binaural' | 'isochronic';
export type NoiseType = 'pink' | 'brown' | 'none';

/** Reference tone (carrier), in Hz. */
export const CARRIER = { min: 0, max: 400, default: 200 } as const;

/** Brainwave frequency (beat), in Hz. */
export const BEAT = { min: 1, max: 40, fallback: 10, step: 0.5 } as const;

/** Session length, in minutes. */
export const DURATION_MIN = { min: 5, max: 60, default: 30 } as const;

/** Points on the frequency curve. */
export const NODES = { min: 2, max: 8, minGapSec: 15 } as const;

export const DEFAULT_CURVE = [
  { timeSec: 0, beatHz: 14 },
  { timeSec: 450, beatHz: 10 },
  { timeSec: 1200, beatHz: 7.5 },
  { timeSec: 1800, beatHz: 10 },
] as const;

/** Loudness. The two gains are what a volume of 1 (100%) means. */
export const LEVEL = {
  toneAtFullVolume: 0.11,
  noiseAtFullVolume: 0.08,
  defaultToneVolume: 1,
  defaultNoiseVolume: 0.35,
} as const;

/** Isochronic pulsing: the carrier's gain swings 0.5 ± 0.5, from silent to full. */
export const PULSE = { centre: 0.5, depth: 0.5 } as const;

/** Fades, in seconds. */
export const FADE = {
  /** Fade in, fade out at the end, pause, and every change of volume. */
  standard: 0.05,
  shortest: 0.001,
  shortestStop: 0.01,
  /** Fade when the stop button is pressed or a setting restarts the sound. */
  stopButton: 0.03,
  /** Fade when the screen goes away. */
  leaveScreen: 0.02,
  /** Long fade-out at the end of a sleep session (not used by this screen). */
  sleepEnding: 10,
} as const;

/** Waits, in milliseconds. */
export const WAIT = {
  /** Lets a 50 ms fade finish before a source is swapped or the audio sleeps. */
  afterFade: 60,
  /** Extra wait after the stop fade before everything is closed. */
  afterStop: 10,
} as const;

/** Low-pass filter that softens the background noise. */
export const NOISE_FILTER = { pinkHz: 1400, brownHz: 650, q: 0.5 } as const;

/** Background noise loop. */
export const NOISE_LOOP = {
  seconds: 10,
  minSamples: 2048,
  crossfadeSamples: 1024,
  warmupSamples: 256,
  peak: 0.85,
  /** Random seeds, [left, right]: the noise is the same on every play. */
  seeds: { pink: [101, 202], brown: [303, 404] },
  fallbackSeed: 0x9e3779b9,
} as const;
