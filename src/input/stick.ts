// § stick (Build 43, D-102, D-108): a one-finger drag on the walk half of the screen walks like a joystick. The
// stick appears where the finger lands; once the finger has moved further than a tap may (12 px), the explorer walks
// that way at full speed, screen-up = the camera's facing, until the finger lifts. Pure (no DOM), so tests replay
// touch tracks. The walk options (which half walks, whether a tap walks) are stored in localStorage `wt.walk`.
import movement from '../data/movement.json';
import type { Half } from './camera-gesture';

export const STICK = {
  /** Travel (px) before the stick walks: the most a tap may move, so a tap still walks to the spot. */
  lockPx: movement.look.tapMaxPx,
  /** How far (px) the knob may move from the stick's centre; the finger may go further, the knob stays on the rim. */
  radius: 56,
  /** A new direction is sent only once it turns more than this (degrees): fewer commands, no visible steps. */
  resendDeg: 2,
};

/** The walk options (D-108). `stick`: the half that walks (null: no stick, a drag anywhere turns the view).
 * `tap`: does a quick tap on the ground walk there? (A tap on a resource gathers either way.) */
export interface WalkOption { id: WalkOptionId; label: string; hint: string; stick: Half | null; tap: boolean }
export type WalkOptionId = 'stick-left' | 'stick-right' | 'tap' | 'stick-only';

export const WALK_OPTIONS: readonly WalkOption[] = [
  { id: 'stick-left', label: 'Stick left + tap', hint: 'Drag left side to walk, right side to look. Tap to walk there.', stick: 'left', tap: true },
  { id: 'stick-right', label: 'Stick right + tap', hint: 'Left-handed: drag right side to walk, left side to look.', stick: 'right', tap: true },
  { id: 'tap', label: 'Tap only', hint: 'Tap to walk there. Drag anywhere to look.', stick: null, tap: true },
  { id: 'stick-only', label: 'Stick only', hint: 'Drag left side to walk. A tap never walks (it still gathers).', stick: 'left', tap: false },
];

export const WALK_KEY = 'wt.walk';
export const DEFAULT_WALK: WalkOptionId = 'stick-left';
export const walkOption = (id: WalkOptionId): WalkOption => WALK_OPTIONS.find((o) => o.id === id) ?? WALK_OPTIONS[0];

type Store = Pick<Storage, 'getItem' | 'setItem'>;
function defaultStore(): Store | null {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

export function loadWalkOption(store: Store | null = defaultStore()): WalkOptionId {
  try {
    const v = store?.getItem(WALK_KEY);
    return WALK_OPTIONS.some((o) => o.id === v) ? (v as WalkOptionId) : DEFAULT_WALK;
  } catch { return DEFAULT_WALK; }
}

export function saveWalkOption(id: WalkOptionId, store: Store | null = defaultStore()): void {
  try { store?.setItem(WALK_KEY, id); } catch { /* not stored; the option still applies this session */ }
}

/** The knob's offset from the stick's centre (px, screen axes, y down), or null while it is still a tap. */
export interface StickStep { ox: number; oy: number }

/** One stick touch from touch-down to lift. The centre is where the finger landed. */
export class StickTracker {
  locked = false;
  constructor(readonly start: { x: number; y: number }) {}

  move(x: number, y: number): StickStep | null {
    const ox = x - this.start.x, oy = y - this.start.y, d = Math.hypot(ox, oy);
    if (!this.locked && d <= STICK.lockPx) return null;
    this.locked = true;
    const k = d > STICK.radius ? STICK.radius / d : 1;
    return { ox: ox * k, oy: oy * k };
  }
}

/** A knob offset → a walking direction on the ground: screen-up walks the way the camera faces, screen-right to its
 * right (the same turn as the WASD keys: right = (−fwd.z, fwd.x)). Unit length; (0, 0) for no offset. */
export function stickDirection(o: StickStep, fwd: { x: number; z: number }): { dx: number; dz: number } {
  const len = Math.hypot(o.ox, o.oy);
  if (len < 1e-9) return { dx: 0, dz: 0 };
  const f = -o.oy / len, r = o.ox / len;
  return { dx: fwd.x * f - fwd.z * r, dz: fwd.z * f + fwd.x * r };
}

/** Has the direction turned enough since the last one sent to send again? Stops and starts always count. */
export function turnedEnough(last: { dx: number; dz: number } | null, next: { dx: number; dz: number }): boolean {
  if (!last) return true;
  const a = Math.hypot(last.dx, last.dz) > 1e-9, b = Math.hypot(next.dx, next.dz) > 1e-9;
  if (a !== b) return true;
  if (!a) return false;
  const cos = (last.dx * next.dx + last.dz * next.dz) / (Math.hypot(last.dx, last.dz) * Math.hypot(next.dx, next.dz));
  return Math.acos(Math.max(-1, Math.min(1, cos))) * (180 / Math.PI) > STICK.resendDeg;
}
