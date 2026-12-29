// Makes the pink and brown background noise as loops without an audible seam.
import { NOISE_LOOP, type NoiseType } from './constants';

type Colour = Exclude<NoiseType, 'none'>;
type Random = () => number;

/** Seeded random numbers from 0 to 1 (mulberry32), so a seed always gives the same noise. */
function seededRandom(seed: number): Random {
  let state = seed >>> 0 || NOISE_LOOP.fallbackSeed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const white = (random: Random) => 2 * random() - 1;

// Pink noise (Paul Kellet's filter): each stage is value = keep * value + add * white.
const PINK_STAGES = [
  { keep: 0.99886, add: 0.0555179 },
  { keep: 0.99332, add: 0.0750759 },
  { keep: 0.969, add: 0.153852 },
  { keep: 0.8665, add: 0.3104856 },
  { keep: 0.55, add: 0.5329522 },
  { keep: -0.7616, add: -0.016898 },
];
const PINK_DIRECT = 0.5362;
const PINK_DELAYED = 0.115926;

function pinkSource(random: Random): () => number {
  const stages = PINK_STAGES.map(() => 0);
  let delayed = 0;
  return () => {
    const input = white(random);
    let sum = 0;
    for (let i = 0; i < stages.length; i += 1) {
      stages[i] = PINK_STAGES[i].keep * stages[i] + PINK_STAGES[i].add * input;
      sum += stages[i];
    }
    const output = sum + delayed + PINK_DIRECT * input;
    delayed = PINK_DELAYED * input;
    return output;
  };
}

// Brown noise: a slowly leaking running total of white noise.
const BROWN_STEP = 0.02;
const BROWN_LEAK = 1.02;

function brownSource(random: Random): () => number {
  let level = 0;
  return () => {
    level = (level + BROWN_STEP * white(random)) / BROWN_LEAK;
    return level;
  };
}

/** Centres the loop on zero and sets its loudest sample to the peak level. */
function normalise(samples: Float32Array): void {
  let sum = 0;
  for (const s of samples) sum += s;
  const average = sum / samples.length;

  let loudest = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const centred = samples[i] - average;
    samples[i] = centred;
    loudest = Math.max(loudest, Math.abs(centred));
  }
  if (loudest === 0) return;

  const scale = NOISE_LOOP.peak / loudest;
  for (let i = 0; i < samples.length; i += 1) {
    samples[i] = Math.max(-NOISE_LOOP.peak, Math.min(NOISE_LOOP.peak, samples[i] * scale));
  }
}

/** One channel of looping noise. */
export function makeNoiseChannel(colour: Colour, length: number, seed: number): Float32Array {
  const random = seededRandom(seed);
  const next = colour === 'pink' ? pinkSource(random) : brownSource(random);
  for (let i = 0; i < NOISE_LOOP.warmupSamples; i += 1) next();

  const overlap = Math.min(NOISE_LOOP.crossfadeSamples, Math.floor(length / 2));
  const raw = new Float32Array(length + overlap);
  for (let i = 0; i < raw.length; i += 1) raw[i] = next();

  // The samples past the end fade out over the start, so the loop point can't be heard.
  const loop = raw.slice(0, length);
  for (let i = 0; i < overlap; i += 1) {
    const angle = (i / overlap) * Math.PI * 0.5;
    loop[i] = raw[length + i] * Math.cos(angle) + raw[i] * Math.sin(angle);
  }
  normalise(loop);
  return loop;
}

/** Ten seconds of stereo noise; left and right differ, which makes it sound wide. */
export function makeNoiseBuffer(context: BaseAudioContext, colour: Colour): AudioBuffer {
  const length = Math.max(NOISE_LOOP.minSamples, Math.round(NOISE_LOOP.seconds * context.sampleRate));
  const buffer = context.createBuffer(2, length, context.sampleRate);
  NOISE_LOOP.seeds[colour].forEach((seed, channel) => {
    buffer.copyToChannel(makeNoiseChannel(colour, length, seed) as Float32Array<ArrayBuffer>, channel);
  });
  return buffer;
}
