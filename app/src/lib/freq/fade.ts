// Smooth volume changes. A fade always starts from the level that is playing right now,
// even when it interrupts another fade, so there is never a click or a jump.
import { FADE } from './constants';

/** The audio clock (seconds) and the wall clock (milliseconds) at the same moment. */
export type Now = { audioSec: number; wallMs: number };

type Fade = { from: number; to: number; begun: Now; endSec: number };

export class Fader {
  private fade: Fade;

  constructor(readonly gain: AudioParam, level: number, now: Now) {
    gain.value = level;
    this.fade = { from: level, to: level, begun: now, endSec: now.audioSec };
  }

  get target(): number {
    return this.fade.to;
  }

  /** The level right now. The later of the two clocks counts, as either can lag behind. */
  levelAt(now: Now): number {
    const { from, to, begun, endSec } = this.fade;
    const seconds = endSec - begun.audioSec;
    if (seconds <= 0) return to;
    const byAudio = Math.max(0, now.audioSec - begun.audioSec);
    const byWall = Math.max(0, (now.wallMs - begun.wallMs) / 1000);
    const elapsed = Math.max(byAudio, byWall);
    if (elapsed <= 0) return from;
    if (elapsed >= seconds) return to;
    return from + (to - from) * (elapsed / seconds);
  }

  fadeTo(level: number, now: Now, seconds: number = FADE.standard): void {
    const from = this.levelAt(now);
    const endSec = now.audioSec + Math.max(FADE.shortest, seconds);
    this.gain.cancelScheduledValues(now.audioSec);
    this.gain.setValueAtTime(from, now.audioSec);
    this.gain.linearRampToValueAtTime(level, endSec);
    this.fade = { from, to: level, begun: now, endSec };
  }

  jumpTo(level: number, now: Now): void {
    this.gain.cancelScheduledValues(now.audioSec);
    this.gain.setValueAtTime(level, now.audioSec);
    this.fade = { from: level, to: level, begun: now, endSec: now.audioSec };
  }

  /** Freezes the level where it is. */
  hold(now: Now): void {
    this.jumpTo(this.levelAt(now), now);
  }
}
