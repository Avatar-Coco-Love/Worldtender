// § camera gesture: which two-finger gesture is this? Pure (no DOM), so tests replay recorded touch tracks.
// The first ~12 px or 6° decide pinch (zoom), twist (spin) or drag up/down (tilt); then it locks until a finger
// lifts, so the three never jitter into each other (systems/map.md step 3, D-038).

export const GESTURE = {
  /** Spread change or midpoint travel (px) that decides a pinch or a tilt drag. */
  lockPx: 12,
  /** Turn of the line between the fingers (degrees) that decides a twist. */
  lockDeg: 6,
};

export type GestureKind = 'pinch' | 'twist' | 'tilt';

/** Two fingers at one moment, in CSS pixels. */
export interface Two { ax: number; ay: number; bx: number; by: number }

/** The camera change one gesture step asks for. Only the locked kind's field is non-zero. */
export interface GestureStep { kind: GestureKind | null; zoom: number; turn: number; dy: number }

const spread = (t: Two): number => Math.hypot(t.ax - t.bx, t.ay - t.by);
const angle = (t: Two): number => Math.atan2(t.by - t.ay, t.bx - t.ax);
const midY = (t: Two): number => (t.ay + t.by) / 2;
const turnBetween = (from: Two, to: Two): number => {
  let d = angle(to) - angle(from);
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
};

/** Which gesture the motion from `start` to `now` is, or null while it is still too small to tell. */
export function classify(start: Two, now: Two): GestureKind | null {
  const pinch = Math.abs(spread(now) - spread(start)) / GESTURE.lockPx;
  const twist = Math.abs(turnBetween(start, now)) * (180 / Math.PI) / GESTURE.lockDeg;
  // A tilt drag moves both fingers the same way: count only the part of the travel they share.
  const dya = now.ay - start.ay, dyb = now.by - start.by;
  const tilt = Math.sign(dya) === Math.sign(dyb) ? Math.min(Math.abs(dya), Math.abs(dyb)) / GESTURE.lockPx : 0;
  const best = Math.max(pinch, twist, tilt);
  if (best < 1) return null;
  return best === twist ? 'twist' : best === pinch ? 'pinch' : 'tilt';
}

/** One two-finger gesture from touch-down to lift. `move` gives the change since the last call. */
export class GestureTracker {
  kind: GestureKind | null = null;
  private last: Two;
  constructor(private readonly start: Two) { this.last = start; }

  move(now: Two): GestureStep {
    if (!this.kind) {
      this.kind = classify(this.start, now);
      if (!this.kind) return { kind: null, zoom: 0, turn: 0, dy: 0 };
      this.last = this.start; // the motion that decided it counts too, so nothing is lost at the lock
    }
    const from = this.last;
    this.last = now;
    const k = this.kind;
    const s0 = spread(from), s1 = spread(now);
    return {
      kind: k,
      zoom: k === 'pinch' && s0 > 0 && s1 > 0 ? Math.log2(s1 / s0) : 0,
      turn: k === 'twist' ? turnBetween(from, now) : 0,
      dy: k === 'tilt' ? midY(now) - midY(from) : 0,
    };
  }
}
