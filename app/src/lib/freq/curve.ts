// The curve that says which brainwave frequency plays at which moment.
import { BEAT, NODES } from './constants';

export type CurvePoint = { timeSec: number; beatHz: number };
export type Ramp = { offsetSec: number; targetBeatHz: number };

const FALLBACK_DURATION_SEC = 60;

/** Keeps a number inside a range; anything that isn't a number becomes the minimum. */
export function clamp(value: number, min: number, max: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
}

const byTime = (a: CurvePoint, b: CurvePoint) => a.timeSec - b.timeSec;
const safeBeat = (hz: number) => (Number.isFinite(hz) ? clamp(hz, BEAT.min, BEAT.max) : BEAT.fallback);

/** A beat frequency inside the allowed range, rounded to 0.1 Hz. */
function tidyBeat(hz: number, fallback: number): number {
  const value = Number.isFinite(hz) ? hz : fallback;
  return Math.round(10 * clamp(value, BEAT.min, BEAT.max)) / 10;
}

/** Too many points: keep the first and last, and pick evenly from the rest. */
function thinOut(points: CurvePoint[], limit: number): CurvePoint[] {
  if (points.length <= limit) return points;
  const stride = (points.length - 1) / (limit - 1);
  const inner = Array.from({ length: limit - 2 }, (_, i) => points[Math.round((i + 1) * stride)]);
  return [points[0], ...inner, points[points.length - 1]];
}

/** Sorts the points, limits their values and keeps them from sharing a moment. */
export function validateCurve(points: readonly CurvePoint[] | null, durationSec: number): CurvePoint[] {
  const end = Number.isFinite(durationSec) && durationSec > 0 ? Math.max(1, durationSec) : FALLBACK_DURATION_SEC;
  if (!points || points.length < 2) {
    const beatHz = points?.length ? safeBeat(points[0].beatHz) : BEAT.fallback;
    return [{ timeSec: 0, beatHz }, { timeSec: end, beatHz }];
  }

  const sorted = thinOut(
    points.map((p) => ({ timeSec: clamp(p.timeSec, 0, end), beatHz: safeBeat(p.beatHz) })).sort(byTime),
    NODES.max,
  );
  const gap = Math.min(1, end / (2 * sorted.length));
  const result: CurvePoint[] = [];
  sorted.forEach((point, i) => {
    const earliest = i === 0 ? 0 : result[i - 1].timeSec + gap;
    const latest = end - (sorted.length - 1 - i) * gap;
    result.push({ timeSec: Math.min(latest, Math.max(earliest, point.timeSec)), beatHz: point.beatHz });
  });
  return result;
}

/** The frequency at one moment: a straight line between the two points around it. */
export function beatAt(points: readonly CurvePoint[], timeSec: number): number {
  if (points.length === 0) return BEAT.fallback;
  const sorted = [...points].sort(byTime);
  const time = Number.isFinite(timeSec) ? timeSec : 0;
  const last = sorted[sorted.length - 1];
  if (time <= sorted[0].timeSec) return sorted[0].beatHz;
  if (time >= last.timeSec) return last.beatHz;

  const next = sorted.findIndex((p) => time <= p.timeSec);
  const from = sorted[next - 1];
  const to = sorted[next];
  const progress = (time - from.timeSec) / (to.timeSec - from.timeSec);
  return from.beatHz + (to.beatHz - from.beatHz) * progress;
}

/** What is left to play from a moment on: where to start, then one glide per later point. */
export function rampsFrom(points: readonly CurvePoint[], timeSec: number): { startBeatHz: number; ramps: Ramp[] } {
  const start = Number.isFinite(timeSec) ? Math.max(0, timeSec) : 0;
  return {
    startBeatHz: beatAt(points, start),
    ramps: [...points]
      .sort(byTime)
      .filter((p) => p.timeSec > start)
      .map((p) => ({ offsetSec: p.timeSec - start, targetBeatHz: p.beatHz })),
  };
}

/** Moves one point; the ends stay at the ends, the others keep 15 s from their neighbours. */
export function moveNode(
  points: CurvePoint[], index: number, timeSec: number, beatHz: number, durationSec: number,
): CurvePoint[] {
  const current = points[index];
  if (!current) return points;

  let time: number;
  if (index === 0) time = 0;
  else if (index === points.length - 1) time = Math.round(durationSec);
  else {
    const before = points[index - 1].timeSec;
    const after = points[index + 1].timeSec;
    const earliest = before + NODES.minGapSec;
    const latest = after - NODES.minGapSec;
    time = earliest <= latest
      ? clamp(Number.isFinite(timeSec) ? Math.round(timeSec) : current.timeSec, earliest, latest)
      : Math.round((before + after) / 2);
  }
  const moved = { timeSec: time, beatHz: tidyBeat(beatHz, current.beatHz) };
  return points.map((p, i) => (i === index ? moved : p));
}

/** Adds a point in the middle of the longest stretch. */
export function addNode(points: CurvePoint[]): CurvePoint[] {
  if (points.length >= NODES.max) return points;
  const sorted = [...points].sort(byTime);
  let widest = 0;
  let width = -1;
  for (let i = 0; i < sorted.length - 1; i += 1) {
    const gap = sorted[i + 1].timeSec - sorted[i].timeSec;
    if (gap > width) {
      width = gap;
      widest = i;
    }
  }
  if (width <= 0) return sorted;
  const a = sorted[widest];
  const b = sorted[widest + 1];
  const middle = (a.timeSec + b.timeSec) / 2;
  sorted.splice(widest + 1, 0, {
    timeSec: width >= 2 ? Math.round(middle) : middle,
    beatHz: tidyBeat((a.beatHz + b.beatHz) / 2, a.beatHz),
  });
  return sorted;
}

/** Removes a point; the first and last always stay. */
export function removeNode(points: CurvePoint[], index: number): CurvePoint[] {
  if (points.length <= NODES.min || index <= 0 || index >= points.length - 1) return points;
  return points.filter((_, i) => i !== index);
}

/** Adds points, or removes the ones just before the end, until there are `count`. */
export function setNodeCount(points: CurvePoint[], count: number): CurvePoint[] {
  const target = clamp(Math.round(count), NODES.min, NODES.max);
  let result = points;
  while (result.length !== target) {
    const next = result.length < target ? addNode(result) : removeNode(result, result.length - 2);
    if (next.length === result.length) break;
    result = next;
  }
  return result;
}

/** Stretches or squeezes the whole curve to a new length. */
export function scaleCurve(points: CurvePoint[], durationSec: number): CurvePoint[] {
  const end = Math.round(durationSec);
  const sorted = [...points].sort(byTime);
  const last = sorted.length - 1;
  const oldEnd = Math.max(1, sorted[last].timeSec);
  const scaled = validateCurve(
    sorted.map((p, i) => ({
      timeSec: i === 0 ? 0 : i === last ? end : Math.round((p.timeSec / oldEnd) * end),
      beatHz: tidyBeat(p.beatHz, BEAT.fallback),
    })),
    end,
  );
  scaled[0] = { ...scaled[0], timeSec: 0 };
  scaled[last] = { ...scaled[last], timeSec: end };
  return scaled;
}

/** The name of the brainwave band a frequency belongs to. */
export function bandOf(beatHz: number): { band: string; label: string } {
  if (!Number.isFinite(beatHz) || beatHz < 4) return { band: 'DELTA', label: '델타파' };
  if (beatHz < 8) return { band: 'THETA', label: '세타파' };
  if (beatHz < 13) return { band: 'ALPHA', label: '알파파' };
  if (beatHz < 30) return { band: 'BETA', label: '베타파' };
  return { band: 'GAMMA', label: '감마파' };
}
