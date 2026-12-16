// § camera gesture: which two-finger gesture is this? Pure (no DOM), so tests replay recorded touch tracks.
// The first ~12 px or 6° decide pinch (zoom), twist (spin) or drag up/down (tilt); then it locks until a finger
// lifts, so the three never jitter into each other (systems/map.md step 3, D-038).
import movement from '../data/movement.json';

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

// § one finger (Build 42, D-102, D-107): a one-finger drag on the right half of the game surface turns (sideways,
// a full 360°) and tilts (up and down) the camera. It only starts once the finger has moved further than a tap may
// (`movement.look.tapMaxPx`), so a tap still walks and a drag never also walks. Since Build 43 the left half is the
// walk stick (stick.ts; the walk options can move it to the right half or turn it off, D-108).
export const ONE_FINGER = {
  /** Travel (px) before a drag turns the camera: the same as the most a tap may move, so the two never overlap. */
  lockPx: movement.look.tapMaxPx,
  /** Does a drag that starts on the left half turn the camera too? Not since Build 43: the left half walks. */
  leftTurns: false,
  /** A fling keeps turning only when the finger moved within this long (ms) before lifting. */
  flingFreshMs: 80,
};

export type Half = 'left' | 'right';
/** Which half of a surface `width` px wide a point `x` px from its left edge is on. */
export const halfOf = (x: number, width: number): Half => (x < width / 2 ? 'left' : 'right');

/** Does a one-finger touch that starts at `x` turn the camera? Not when build mode takes it (it starts on a building
 * or the ghost: that drag moves the piece) and not on the walk stick's half. `stick` left out = the default (the left
 * half, unless `leftTurns`); null = no stick (a drag anywhere turns, as in build mode or with "Tap only"). */
export function oneFingerTurns(x: number, width: number, o: { grabbed: boolean; stick?: Half | null }): boolean {
  if (o.grabbed) return false;
  const stick = o.stick === undefined ? (ONE_FINGER.leftTurns ? null : 'left') : o.stick;
  return halfOf(x, width) !== stick;
}

/** The camera change one finger asks for: pixels moved sideways and down since the last call (0 until it locks). */
export interface DragStep { dx: number; dy: number }

/** One one-finger drag from touch-down to lift. Pure: feed it positions and event times (ms). */
export class DragTracker {
  locked = false;
  /** Sideways speed (px per second), smoothed over the last few moves, for the fling on release. */
  vx = 0;
  private last: { x: number; y: number; t: number };
  constructor(private readonly start: { x: number; y: number; t: number }) { this.last = start; }

  move(x: number, y: number, t: number): DragStep {
    if (!this.locked) {
      if (Math.hypot(x - this.start.x, y - this.start.y) <= ONE_FINGER.lockPx) return { dx: 0, dy: 0 };
      this.locked = true; // the turn starts here, from the finger's place now: no jump at the lock
      this.last = { x, y, t };
      return { dx: 0, dy: 0 };
    }
    const dx = x - this.last.x, dy = y - this.last.y, ms = t - this.last.t;
    if (ms > 0) this.vx += ((dx * 1000) / ms - this.vx) * Math.min(1, ms / 50);
    this.last = { x, y, t };
    return { dx, dy };
  }

  /** The sideways speed to fling with when the finger lifts at time `t` (0 if it was held still before lifting). */
  release(t: number): number {
    return this.locked && t - this.last.t <= ONE_FINGER.flingFreshMs ? this.vx : 0;
  }
}

/** One frame of a fling: the turn to apply and the speed left (both in the units given; speed per second). */
export function flingStep(v: number, dt: number, decay: number, stop: number): { turn: number; v: number } {
  const k = Math.exp(-decay * Math.max(0, dt));
  const turn = (v * (1 - k)) / decay; // the exact distance an exponentially slowing turn covers in dt
  const left = v * k;
  return { turn, v: Math.abs(left) < stop ? 0 : left };
}
