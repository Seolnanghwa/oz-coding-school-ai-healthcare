// Plays one session. The sound flows like this:
//
//   tone (binaural or isochronic) ── tone volume ──┐
//                                                  ├── master (fade in / out) ── speakers
//   noise loop ── low-pass filter ── noise volume ─┘
import { FADE, LEVEL, NOISE_FILTER, WAIT, type NoiseType, type WaveMode } from './constants';
import { beatAt, clamp, type CurvePoint } from './curve';
import { Fader, type Now } from './fade';
import { makeNoiseBuffer } from './noise';
import { openSoundOutput, type SoundOutput } from './output';
import { createTone, discard, type Tone } from './tones';

export type SessionConfig = {
  durationSec: number;
  waveMode: WaveMode;
  carrierHz: number;
  points: readonly CurvePoint[];
  noiseType: NoiseType;
  /** 0 to 1. */
  noiseVolume: number;
  /** 0 to 1. */
  toneVolume: number;
  startOffsetSec?: number;
  /** Ends the sound after this much listening. This screen, like the original, sets no limit. */
  previewLimitSec?: number;
  /** Ends with a ten-second fade instead of a short one. Not used by this screen. */
  isSleepSession?: boolean;
};

export type SessionState = 'idle' | 'playing' | 'paused' | 'completed';

type Graph = {
  output: SoundOutput;
  context: AudioContext;
  masterNode: GainNode;
  master: Fader;
  toneNode: GainNode;
  toneVolume: Fader;
  noiseFilter: BiquadFilterNode;
  noiseNode: GainNode;
  noiseVolume: Fader;
  tone: Tone;
};

type Timer = 'ending' | 'sleep' | 'closing' | 'toneSwap' | 'noiseSwap';

const volume = (value: number) => clamp(value, 0, 1);
const toneGain = (value: number) => volume(value) * LEVEL.toneAtFullVolume;
const noiseGain = (type: NoiseType, value: number) =>
  type === 'none' ? 0 : volume(value) * LEVEL.noiseAtFullVolume;
const filterHz = (type: NoiseType) => (type === 'brown' ? NOISE_FILTER.brownHz : NOISE_FILTER.pinkHz);

export class SoundSession {
  private state: SessionState = 'idle';
  private config: SessionConfig | null = null;
  private graph: Graph | null = null;

  private noiseSource: AudioBufferSourceNode | null = null;
  private playingNoise: NoiseType = 'none';
  /** Noise that is fading out and will be stopped once it is silent. */
  private fadingNoise = new Set<AudioBufferSourceNode>();
  private noiseBuffers = new Map<string, AudioBuffer>();

  private timers = new Map<Timer, ReturnType<typeof setTimeout>>();
  /** Position in the session, and time actually listened, up to the last play or pause. */
  private sessionSec = 0;
  private listenedSec = 0;
  private playingSinceMs = 0;

  constructor(private onComplete?: () => void) {}

  // ---- Play, pause, stop ----

  start(options: SessionConfig): void {
    this.closeNow();
    const durationSec = Math.max(0.05, options.durationSec);
    const config = {
      ...options,
      durationSec,
      noiseVolume: volume(options.noiseVolume),
      toneVolume: volume(options.toneVolume),
    };
    this.config = config;
    this.sessionSec = clamp(options.startOffsetSec ?? 0, 0, durationSec);
    this.listenedSec = 0;

    const output = openSoundOutput();
    const { context } = output;
    const now: Now = { audioSec: context.currentTime, wallMs: Date.now() };

    const masterNode = context.createGain();
    const master = new Fader(masterNode.gain, 0, now);
    masterNode.connect(context.destination);

    const toneNode = context.createGain();
    const toneVolume = new Fader(toneNode.gain, toneGain(config.toneVolume), now);
    toneNode.connect(masterNode);

    const noiseFilter = context.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.Q.setValueAtTime(NOISE_FILTER.q, now.audioSec);
    noiseFilter.frequency.setValueAtTime(filterHz(config.noiseType), now.audioSec);
    const noiseNode = context.createGain();
    const noiseVolume = new Fader(noiseNode.gain, noiseGain(config.noiseType, config.noiseVolume), now);
    noiseFilter.connect(noiseNode);
    noiseNode.connect(masterNode);

    const tone = this.buildTone(context, toneNode, config, this.sessionSec, now.audioSec);
    this.graph = {
      output, context, masterNode, master, toneNode, toneVolume, noiseFilter, noiseNode, noiseVolume, tone,
    };
    if (config.noiseType !== 'none') this.startNoise(this.graph, config.noiseType, now.audioSec);

    this.fadeInAndPlanEnding(this.graph, config);
    this.state = 'playing';
    this.playingSinceMs = now.wallMs;
    void output.wake();
  }

  pause(): void {
    const { graph } = this;
    if (this.state !== 'playing' || !graph) return;
    this.countElapsed();
    this.state = 'paused';
    this.clearTimers('ending', 'toneSwap', 'noiseSwap');

    const now = this.now(graph);
    graph.master.fadeTo(0, now);
    graph.toneVolume.hold(now);
    graph.tone.hold(now.audioSec);
    this.after('sleep', WAIT.afterFade, () => {
      this.stopFadingNoise();
      graph.output.sleep().catch(() => {});
    });
  }

  resume(): void {
    const { graph, config } = this;
    if (this.state !== 'paused' || !graph || !config) return;
    this.clearTimers('sleep', 'noiseSwap', 'toneSwap');
    this.stopFadingNoise();
    const { seconds } = this.remaining(config);
    if (seconds <= 0) {
      this.finish();
      return;
    }

    const now = this.now(graph);
    void graph.output.wake();

    // Pick the frequency curve up where it was left.
    if (graph.tone.mode === config.waveMode) {
      graph.tone.cancel(now.audioSec);
      graph.tone.schedule(this.sessionSec, now.audioSec);
    } else {
      graph.tone.dispose();
      graph.tone = this.buildTone(graph.context, graph.toneNode, config, this.sessionSec, now.audioSec);
    }
    const level = toneGain(config.toneVolume);
    if (graph.toneVolume.levelAt(now) !== level || graph.toneVolume.target !== level) {
      graph.toneVolume.fadeTo(level, now);
    }
    this.restoreNoise(graph, config, now);

    this.fadeInAndPlanEnding(graph, config);
    this.state = 'playing';
    this.playingSinceMs = now.wallMs;
  }

  /** Fades out, then closes everything. */
  stop(fadeSec: number = FADE.standard): void {
    if (this.state === 'idle' || this.state === 'completed') return;
    if (this.state === 'playing') this.countElapsed();
    this.state = 'idle';
    this.clearAllTimers();
    const { graph } = this;
    if (!graph) return;

    const seconds = Math.max(FADE.shortestStop, fadeSec);
    const now = this.now(graph);
    graph.master.fadeTo(0, now, seconds);
    graph.tone.hold(now.audioSec);
    this.after('closing', Math.ceil(1000 * seconds) + WAIT.afterStop, () => this.closeGraph());
  }

  // ---- Changes while it plays ----

  /** Fades the old tone out, swaps it once it is silent, and fades the new one in. */
  setWaveMode(mode: WaveMode): void {
    const { graph, config } = this;
    if (!this.isActive() || !graph || !config || config.waveMode === mode) return;
    config.waveMode = mode;
    if (this.state === 'paused') return; // resume() builds the right tone.

    this.clearTimers('toneSwap');
    const now = this.now(graph);
    if (graph.tone.mode === mode) {
      // Changed back before the swap happened.
      graph.toneVolume.fadeTo(toneGain(config.toneVolume), now);
      return;
    }
    graph.toneVolume.fadeTo(0, now);
    this.after('toneSwap', WAIT.afterFade, () => {
      const later = this.now(graph);
      const position = this.positionSec();
      graph.tone.dispose();
      graph.tone = this.buildTone(graph.context, graph.toneNode, config, position, later.audioSec);
      graph.toneVolume.fadeTo(toneGain(config.toneVolume), later);
    });
  }

  setToneVolume(value: number): void {
    const { graph, config } = this;
    if (!this.isActive() || !graph || !config) return;
    config.toneVolume = volume(value);
    const level = toneGain(config.toneVolume);
    if (this.state === 'paused') graph.toneVolume.jumpTo(level, this.now(graph));
    // During a swap the new tone fades in to the new volume by itself.
    else if (!this.timers.has('toneSwap')) graph.toneVolume.fadeTo(level, this.now(graph));
  }

  /** Changes the background noise, its volume, or both. */
  setNoise(type: NoiseType, value: number): void {
    const { graph, config } = this;
    if (!this.isActive() || !graph || !config) return;
    const typeChanged = type !== config.noiseType;
    config.noiseType = type;
    config.noiseVolume = volume(value);
    const now = this.now(graph);
    const level = noiseGain(type, config.noiseVolume);

    if (this.state === 'paused') {
      if (typeChanged) {
        this.retireNoise();
        if (!this.timers.has('sleep')) this.stopFadingNoise();
      }
      graph.noiseVolume.jumpTo(level, now);
      return;
    }
    if (!typeChanged && (type === 'none' || this.playingNoise === type)) {
      graph.noiseVolume.fadeTo(level, now);
      return;
    }

    this.clearTimers('noiseSwap');
    this.retireNoise();
    if (type === 'none') {
      graph.noiseVolume.fadeTo(0, now);
      if (this.fadingNoise.size > 0) this.after('noiseSwap', WAIT.afterFade, () => this.stopFadingNoise());
    } else if (this.fadingNoise.size > 0) {
      graph.noiseVolume.fadeTo(0, now);
      this.after('noiseSwap', WAIT.afterFade, () => {
        this.stopFadingNoise();
        this.beginNoise(graph, type, noiseGain(type, config.noiseVolume), this.now(graph));
      });
    } else {
      this.beginNoise(graph, type, level, now);
    }
  }

  /** What is playing at this moment, for anything that wants to show it. */
  snapshot(): { state: SessionState; elapsedSec: number; beatHz: number } {
    const elapsedSec = this.positionSec();
    return { state: this.state, elapsedSec, beatHz: this.config ? beatAt(this.config.points, elapsedSec) : 0 };
  }

  // ---- Fade in and ending ----

  private fadeInAndPlanEnding(graph: Graph, config: SessionConfig): void {
    const { sessionLeftSec, seconds, byLimit } = this.remaining(config);
    const now = this.now(graph);
    const start = now.audioSec;
    const sleepy = Boolean(config.isSleepSession && !byLimit);
    const fadeIn = Math.min(FADE.standard, Math.max(FADE.shortest, 0.5 * seconds));
    const level = sleepy && sessionLeftSec < FADE.sleepEnding ? volume(sessionLeftSec / FADE.sleepEnding) : 1;
    const { gain } = graph.masterNode;

    graph.master.fadeTo(level, now, fadeIn);
    if (sleepy) {
      if (sessionLeftSec > FADE.sleepEnding) gain.setValueAtTime(1, start + (sessionLeftSec - FADE.sleepEnding));
      gain.linearRampToValueAtTime(0, start + sessionLeftSec);
    } else {
      if (seconds > FADE.standard + fadeIn) gain.setValueAtTime(level, start + seconds - FADE.standard);
      gain.linearRampToValueAtTime(0, start + seconds);
    }
    this.after('ending', Math.max(0, Math.round(1000 * seconds)), () => this.finish());
  }

  private finish(): void {
    this.countElapsed();
    this.state = 'completed';
    this.clearAllTimers();
    this.closeGraph();
    this.onComplete?.();
  }

  private remaining(config: SessionConfig): { sessionLeftSec: number; seconds: number; byLimit: boolean } {
    const sessionLeftSec = Math.max(0, config.durationSec - this.sessionSec);
    const limit = config.previewLimitSec;
    if (limit === undefined || !Number.isFinite(limit) || limit <= 0) {
      return { sessionLeftSec, seconds: sessionLeftSec, byLimit: false };
    }
    const limitLeftSec = Math.max(0, limit - this.listenedSec);
    return { sessionLeftSec, seconds: Math.min(sessionLeftSec, limitLeftSec), byLimit: limitLeftSec <= sessionLeftSec };
  }

  // ---- Tone and noise ----

  private buildTone(
    context: AudioContext, destination: AudioNode, config: SessionConfig, sessionSec: number, audioSec: number,
  ): Tone {
    const { carrierHz, points } = config;
    return createTone(config.waveMode, { context, destination, carrierHz, points, sessionSec, audioSec });
  }

  private startNoise({ context, noiseFilter }: Graph, type: Exclude<NoiseType, 'none'>, audioSec: number): void {
    let buffer = this.noiseBuffers.get(type);
    if (!buffer) {
      buffer = makeNoiseBuffer(context, type);
      this.noiseBuffers.set(type, buffer);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(noiseFilter);
    source.start(audioSec);
    this.noiseSource = source;
    this.playingNoise = type;
  }

  private beginNoise(graph: Graph, type: Exclude<NoiseType, 'none'>, level: number, now: Now): void {
    graph.noiseFilter.frequency.setValueAtTime(filterHz(type), now.audioSec);
    this.startNoise(graph, type, now.audioSec);
    graph.noiseVolume.fadeTo(level, now);
  }

  private restoreNoise(graph: Graph, config: SessionConfig, now: Now): void {
    const { noiseType } = config;
    if (this.noiseSource && this.playingNoise !== noiseType) this.dropNoise();
    if (noiseType !== 'none' && !this.noiseSource) {
      graph.noiseFilter.frequency.setValueAtTime(filterHz(noiseType), now.audioSec);
      this.startNoise(graph, noiseType, now.audioSec);
    }
    graph.noiseVolume.jumpTo(noiseGain(noiseType, config.noiseVolume), now);
  }

  private retireNoise(): void {
    if (this.noiseSource) this.fadingNoise.add(this.noiseSource);
    this.noiseSource = null;
    this.playingNoise = 'none';
  }

  private dropNoise(): void {
    if (this.noiseSource) discard(this.noiseSource);
    this.noiseSource = null;
    this.playingNoise = 'none';
  }

  private stopFadingNoise(): void {
    this.fadingNoise.forEach(discard);
    this.fadingNoise.clear();
  }

  // ---- Clocks, timers and tidying up ----

  private isActive(): boolean {
    return this.state === 'playing' || this.state === 'paused';
  }

  private now({ context }: Graph): Now {
    return { audioSec: context.currentTime, wallMs: Date.now() };
  }

  private positionSec(): number {
    if (!this.config || this.state !== 'playing') return this.sessionSec;
    const since = Math.max(0, (Date.now() - this.playingSinceMs) / 1000);
    return Math.min(this.config.durationSec, this.sessionSec + since);
  }

  private countElapsed(): void {
    const wallMs = Date.now();
    this.listenedSec += Math.max(0, (wallMs - this.playingSinceMs) / 1000);
    this.sessionSec = this.positionSec();
    this.playingSinceMs = wallMs;
  }

  private after(name: Timer, ms: number, run: () => void): void {
    this.clearTimers(name);
    this.timers.set(name, setTimeout(() => {
      this.timers.delete(name);
      run();
    }, ms));
  }

  private clearTimers(...names: Timer[]): void {
    for (const name of names) {
      clearTimeout(this.timers.get(name));
      this.timers.delete(name);
    }
  }

  private clearAllTimers(): void {
    this.timers.forEach((timer) => clearTimeout(timer));
    this.timers.clear();
  }

  private closeGraph(): void {
    const { graph } = this;
    if (!graph) return;
    this.graph = null;
    graph.tone.dispose();
    this.dropNoise();
    this.stopFadingNoise();
    [graph.noiseFilter, graph.noiseNode, graph.toneNode, graph.masterNode].forEach(discard);
    graph.output.close().catch(() => {});
  }

  private closeNow(): void {
    this.clearAllTimers();
    this.closeGraph();
    this.state = 'idle';
  }
}
