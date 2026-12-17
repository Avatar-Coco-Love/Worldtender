// § walk input: a short tap or click on the ground sends `moveTo`; WASD and the arrow keys send `walk` relative to
// the camera's facing (systems/map.md step 2). A drag, a long press or a second finger (pinch) is not a tap.
// A tap on a resource node sends `gather` instead (M3 step 1, D-072); a tap near the ladder, a doorway or a node
// snaps to it first (Build 49, D-118).
import { LOOK } from '../render/walker-view';

export interface WalkTarget {
  /** `level`: the floor the point is on (M3 step 5b; left out = the ground). */
  groundPoint(clientX: number, clientY: number): { x: number; z: number; level?: number } | null;
  forward(): { x: number; z: number };
  /** The resource node under a screen point, or null (none yet: every tap walks). */
  pickNode?(clientX: number, clientY: number): number | null;
  /** Forgiving taps (Build 49, D-118): the ladder, a doorway or a node within a finger's reach of the tap (the radius
   * depends on `pointerType`), nearest first; null when none is near (the tap then goes on as before). A snapped
   * target walks even with "Stick only": it is an action, like gathering. */
  snap?(clientX: number, clientY: number, pointerType: string): { node: number } | { x: number; z: number; level?: number } | null;
  /** Does a tap on the ground walk there? (The walk option "Stick only" says no, D-108; left out = yes.) */
  tapWalks?(): boolean;
}

export interface WalkSink {
  moveTo(x: number, z: number, level?: number): void;
  walk(dx: number, dz: number): void;
  gather?(node: number): void;
}

const KEYS: Record<string, [number, number]> = {
  w: [0, 1], arrowup: [0, 1], s: [0, -1], arrowdown: [0, -1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0],
};

/** Held keys → a walking direction on the ground: (right, forward) turned by the camera's facing. */
export function keyDirection(held: Iterable<string>, fwd: { x: number; z: number }): { dx: number; dz: number } {
  let r = 0, f = 0;
  for (const k of held) { const v = KEYS[k]; if (v) { r += v[0]; f += v[1]; } }
  // right = forward × up = (−fwd.z, fwd.x)
  return { dx: fwd.x * f - fwd.z * r, dz: fwd.z * f + fwd.x * r };
}

/** Wires taps on `surface` and walking keys on the window. `active()` is false on the title screen and in build
 * mode. Returns `refresh()`, which the frame loop calls so a held key keeps walking camera-relative while the view
 * spins. When `active()` turns false with keys held (build mode opens), `refresh()` lets them go and sends one stop:
 * only a held direction stops; a tap route, a gathering errand or a walk to a building site goes on (Audit 40). */
export function attachWalkInput(
  surface: HTMLElement, view: WalkTarget, sink: WalkSink, active: () => boolean,
): () => void {
  // § tap: one pointer down and up again soon, barely moved, with no second pointer in between.
  const down = new Map<number, { x: number; y: number; t: number }>();
  let spoiled = false;
  surface.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    down.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp });
    spoiled = down.size > 1;
  });
  surface.addEventListener('pointermove', (e) => {
    const d = down.get(e.pointerId);
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > LOOK.tapMaxPx) spoiled = true;
  });
  surface.addEventListener('pointerup', (e) => {
    const d = down.get(e.pointerId);
    down.delete(e.pointerId);
    if (!d || spoiled || !active()) return;
    if (e.timeStamp - d.t > LOOK.tapMaxMs || Math.hypot(e.clientX - d.x, e.clientY - d.y) > LOOK.tapMaxPx) return;
    const near = view.snap?.(e.clientX, e.clientY, e.pointerType) ?? null;
    if (near && 'node' in near) { if (sink.gather) { sink.gather(near.node); return; } }
    else if (near) { sink.moveTo(near.x, near.z, near.level); return; }
    const node = view.pickNode?.(e.clientX, e.clientY) ?? null;
    if (node !== null && sink.gather) { sink.gather(node); return; }
    if (view.tapWalks && !view.tapWalks()) return;
    const p = view.groundPoint(e.clientX, e.clientY);
    if (p) sink.moveTo(p.x, p.z, p.level);
  });
  surface.addEventListener('pointercancel', (e) => { down.delete(e.pointerId); spoiled = true; });

  // § keys: send `walk` only when the direction changes; let go of everything when the page loses focus.
  const held = new Set<string>();
  let last = '0,0';
  const send = (): void => {
    const { dx, dz } = keyDirection(held, view.forward());
    const key = `${dx.toFixed(4)},${dz.toFixed(4)}`;
    if (key === last) return;
    last = key;
    sink.walk(dx, dz);
  };
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (!(k in KEYS) || !active() || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target as HTMLElement | null;
    if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
    e.preventDefault(); // arrows would scroll
    held.add(k);
    send();
  });
  window.addEventListener('keyup', (e) => {
    if (!held.delete(e.key.toLowerCase())) return;
    send();
  });
  const release = (): void => { if (held.size) { held.clear(); send(); } };
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
  return () => { if (!held.size) return; if (active()) send(); else release(); };
}
