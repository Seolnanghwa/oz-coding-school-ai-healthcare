// The two ways of turning a brainwave frequency into something you can hear.
import { PULSE, type WaveMode } from './constants';
import { rampsFrom, type CurvePoint } from './curve';

export type Tone = {
  mode: WaveMode;
  /** Plans the frequency from a moment in the session on: a straight glide to each point. */
  schedule: (sessionSec: number, audioSec: number) => void;
  /** Freezes the frequency where it is. */
  hold: (audioSec: number) => void;
  /** Drops the planned glides. */
  cancel: (audioSec: number) => void;
  dispose: () => void;
};

type ToneOptions = {
  context: AudioContext;
  destination: AudioNode;
  carrierHz: number;
  points: readonly CurvePoint[];
  sessionSec: number;
  audioSec: number;
};

/** Stops a node if it can be stopped, and unplugs it. */
export function discard(node: AudioNode): void {
  try {
    (node as Partial<AudioScheduledSourceNode>).stop?.(0);
  } catch {
    // It had already stopped.
  }
  node.disconnect();
}

function holdAt(param: AudioParam, audioSec: number): void {
  if (typeof param.cancelAndHoldAtTime === 'function') {
    param.cancelAndHoldAtTime(audioSec);
    return;
  }
  // Firefox has no cancelAndHoldAtTime.
  param.cancelScheduledValues(audioSec);
  param.setValueAtTime(param.value, audioSec);
}

/** An oscillator's pitch, and how the beat frequency decides it. */
type Voice = { pitch: AudioParam; toHz: (beatHz: number) => number };

/** Plans the pitch of every voice along the curve, one stretch at a time. */
function followCurve(
  voices: Voice[], points: readonly CurvePoint[], sessionSec: number, audioSec: number,
): void {
  const { startBeatHz, ramps } = rampsFrom(points, sessionSec);
  for (const { pitch, toHz } of voices) pitch.setValueAtTime(toHz(startBeatHz), audioSec);
  for (const { targetBeatHz, offsetSec } of ramps) {
    for (const { pitch, toHz } of voices) pitch.linearRampToValueAtTime(toHz(targetBeatHz), audioSec + offsetSec);
  }
}

/**
 * 바이노럴: 두 귀에 높이가 조금 다른 음을 따로 들려주면, 뇌가 그 차이를 출렁임(뇌파)으로 듣는다.
 */
function binauralTone({ context, destination, carrierHz, points, sessionSec, audioSec }: ToneOptions): Tone {
  const merger = context.createChannelMerger(2);
  const left = context.createOscillator();
  const right = context.createOscillator();
  left.type = 'sine';
  right.type = 'sine';
  left.connect(merger, 0, 0);
  right.connect(merger, 0, 1);
  merger.connect(destination);

  // 헤미싱크 방식: 오른쪽 귀는 기준음 그대로, 왼쪽 귀는 기준음 + 뇌파(예: 오른쪽 100Hz · 왼쪽 104Hz → 4Hz).
  // (gyeol 원본은 기준음을 가운데 두고 뇌파의 절반씩 위아래로 나눴다)
  const voices: Voice[] = [
    { pitch: left.frequency, toHz: (beat) => Math.max(0, carrierHz + beat) },
    { pitch: right.frequency, toHz: () => Math.max(0, carrierHz) },
  ];
  const schedule: Tone['schedule'] = (fromSec, atSec) => followCurve(voices, points, fromSec, atSec);
  schedule(sessionSec, audioSec);
  left.start(audioSec);
  right.start(audioSec);

  return {
    mode: 'binaural',
    schedule,
    hold: (at) => [left, right].forEach((o) => holdAt(o.frequency, at)),
    cancel: (at) => [left, right].forEach((o) => o.frequency.cancelScheduledValues(at)),
    dispose: () => [left, right, merger].forEach(discard),
  };
}

/**
 * Isochronic: one carrier tone in both ears, turned up and down at the beat frequency.
 * A slow sine wave moves its gain between 0 and 1, so each pulse swells and fades.
 */
function isochronicTone({ context, destination, carrierHz, points, sessionSec, audioSec }: ToneOptions): Tone {
  const carrier = context.createOscillator();
  const pulse = context.createOscillator();
  const pulseDepth = context.createGain();
  const pulsedGain = context.createGain();
  carrier.type = 'sine';
  carrier.frequency.setValueAtTime(carrierHz, audioSec);
  pulse.type = 'sine';
  pulsedGain.gain.value = PULSE.centre;
  pulseDepth.gain.value = PULSE.depth;
  pulse.connect(pulseDepth);
  pulseDepth.connect(pulsedGain.gain);
  carrier.connect(pulsedGain);
  pulsedGain.connect(destination);

  const schedule: Tone['schedule'] = (fromSec, atSec) =>
    followCurve([{ pitch: pulse.frequency, toHz: (beat) => beat }], points, fromSec, atSec);
  schedule(sessionSec, audioSec);
  carrier.start(audioSec);
  pulse.start(audioSec);

  return {
    mode: 'isochronic',
    schedule,
    hold: (at) => holdAt(pulse.frequency, at),
    cancel: (at) => pulse.frequency.cancelScheduledValues(at),
    dispose: () => [carrier, pulse, pulseDepth, pulsedGain].forEach(discard),
  };
}

export function createTone(mode: WaveMode, options: ToneOptions): Tone {
  return mode === 'binaural' ? binauralTone(options) : isochronicTone(options);
}
