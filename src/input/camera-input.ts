// § camera input: zoom, spin, tilt and reset by touch, mouse and keyboard (D-038, D-055, D-107, systems/map.md step 3).
// Phone: a one-finger drag (off the walk stick's half, Build 43) turns (sideways) and tilts (up/down), with a small
// fling; pinch zooms, two-finger twist spins, two-finger drag up/down tilts (one gesture per touch, see
// camera-gesture.ts). PC: wheel zooms, right-drag spins and tilts, Shift + right-drag only tilts, +/− zoom, Q/E spin,
// R/F tilt, Home resets. A one-finger tap and the left button stay free for tap-to-move; in build mode a drag that
// starts on a building is the building's.
import { CAMERA } from '../render/camera-rig';
import { DragTracker, GestureTracker, flingStep, oneFingerTurns, type Two } from './camera-gesture';

export interface CameraTarget {
  zoomBy(delta: number): void;
  /** Positive turns the picture clockwise (radians). */
  spinBy(rad: number): void;
  /** Positive looks more steeply down (radians). */
  tiltBy(rad: number): void;
  resetView(): void;
  /** Set while Reset eases back: a fling stops then. */
  readonly orbit?: { reset: unknown };
}

/** Optional hooks: `grabs(x, y)` is true when build mode takes a drag that starts there (a building or the ghost);
 * `stick` is the walk stick (Build 43, stick-input.ts, attached first): a finger it owns never turns the view alone,
 * and one it walks with is let go of, so the other thumb turns the view while walking. */
export interface CameraInputOptions {
  grabs?(clientX: number, clientY: number): boolean;
  /** True while build mode turns a held piece with a two-finger twist (Build 44): the twist is not the camera's. */
  twisting?(): boolean;
  stick?: { owns(pointerId: number): boolean; walking(pointerId: number): boolean };
  /** The settings panel's turn speed and invert (Build 54, camera-settings.ts `handFeel`): multipliers for drags and
   * the fling (`spin`, `tilt`; negative = inverted) and for Q/E/R/F (`keys`). A twist follows the fingers as is. */
  feel?(): { spin: number; tilt: number; keys: number };
}

const RAD = Math.PI / 180;
/** Held keys: [spin, tilt] direction each. */
const HOLD: Record<string, [number, number]> = { q: [-1, 0], e: [1, 0], r: [0, 1], f: [0, -1] };

/** Wires camera gestures on `surface` and camera keys on the window. `active()` is false on the title screen.
 * Returns `update(dt)`, which the frame loop calls to turn the view while Q/E/R/F are held. */
export function attachCameraInput(
  surface: HTMLElement, target: CameraTarget, active: () => boolean, opts: CameraInputOptions = {},
): (dt: number) => void {
  const o = CAMERA.orbit;
  const feel = (): { spin: number; tilt: number; keys: number } => opts.feel?.() ?? { spin: 1, tilt: 1, keys: 1 };
  const reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  surface.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (!active()) return;
    // deltaMode 1 = lines (Firefox), about 16 px each.
    target.zoomBy(-e.deltaY * (e.deltaMode === 1 ? 16 : 1) * CAMERA.wheel);
  }, { passive: false });

  // § touch: two fingers make one gesture (pinch, twist or tilt), decided once and locked until a finger lifts.
  const points = new Map<number, { x: number; y: number }>();
  let gesture: GestureTracker | null = null;
  const two = (): Two => { const [a, b] = [...points.values()]; return { ax: a.x, ay: a.y, bx: b.x, by: b.y }; };
  // § one finger: a drag turns and tilts (D-107); only a drag that started with no other finger down, so lifting one
  // of two fingers never jumps the view. `fling` is the spin speed left after a quick release (degrees per second).
  let one: { id: number; drag: DragTracker } | null = null;
  let fling = 0;
  // § mouse: right-drag spins (grab the ground and turn it) and tilts; Shift + right-drag only tilts.
  let drag: { x: number; y: number } | null = null;
  surface.addEventListener('contextmenu', (e) => e.preventDefault());
  surface.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') {
      if (e.button === 2) { drag = { x: e.clientX, y: e.clientY }; surface.setPointerCapture?.(e.pointerId); }
      return;
    }
    for (const id of points.keys()) if (opts.stick?.walking(id)) points.delete(id); // the walking thumb is not ours
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture = points.size === 2 ? new GestureTracker(two()) : null;
    fling = 0;
    const box = surface.getBoundingClientRect?.() ?? { left: 0, width: window.innerWidth };
    one = points.size === 1 && !opts.stick?.owns(e.pointerId)
      && oneFingerTurns(e.clientX - box.left, box.width, { grabbed: !!opts.grabs?.(e.clientX, e.clientY), stick: null })
      ? { id: e.pointerId, drag: new DragTracker({ x: e.clientX, y: e.clientY, t: e.timeStamp }) } : null;
  });
  surface.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag = { x: e.clientX, y: e.clientY };
      if (!active()) return;
      const h = feel();
      if (!e.shiftKey && dx) target.spinBy(-dx * o.dragSpin * h.spin * RAD);
      if (dy) target.tiltBy(dy * o.dragTilt * h.tilt * RAD);
      return;
    }
    const p = points.get(e.pointerId);
    if (!p) return;
    if (opts.stick?.walking(e.pointerId)) { points.delete(e.pointerId); gesture = null; return; } // it started walking
    p.x = e.clientX; p.y = e.clientY;
    if (one && one.id === e.pointerId && points.size === 1) {
      const s = one.drag.move(e.clientX, e.clientY, e.timeStamp);
      if (!active()) return;
      const h = feel();
      if (s.dx) target.spinBy(-s.dx * o.touchSpin * h.spin * RAD);
      if (s.dy) target.tiltBy(s.dy * o.touchTilt * h.tilt * RAD);
      return;
    }
    if (!gesture || points.size !== 2 || !active()) return;
    const s = gesture.move(two());
    if (opts.twisting?.()) return; // build mode's twist turns the piece, not the view
    if (s.zoom) target.zoomBy(s.zoom * CAMERA.pinch);
    if (s.turn) target.spinBy(s.turn);
    if (s.dy) target.tiltBy(s.dy * o.dragTilt * feel().tilt * RAD);
  });
  const lift = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse') { if (e.button === 2 || e.type === 'pointercancel') drag = null; return; }
    if (!points.delete(e.pointerId)) return; // not ours (the walking thumb): the other finger keeps turning
    if (one && one.id === e.pointerId && e.type === 'pointerup' && active() && !reduce?.matches) {
      const v = -one.drag.release(e.timeStamp) * o.touchSpin * feel().spin; // px/s → degrees per second, as the drag
      fling = Math.max(-o.flingMax, Math.min(o.flingMax, v));
    }
    one = null; // a finger lifted: no one-finger turn until every finger is up and one goes down again
    gesture = null; // a new gesture starts when two fingers are down again
    if (points.size === 2) gesture = new GestureTracker(two());
  };
  surface.addEventListener('pointerup', lift);
  surface.addEventListener('pointercancel', lift);

  // § keys: +/− zoom per press; Q/E/R/F turn while held; Home resets.
  const held = new Set<string>();
  window.addEventListener('keydown', (e) => {
    if (!active() || e.ctrlKey || e.metaKey || e.altKey) return; // leave the browser's own page zoom alone
    const el = e.target as HTMLElement | null;
    if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === '+' || k === '=') target.zoomBy(CAMERA.step);
    else if (k === '-' || k === '_') target.zoomBy(-CAMERA.step);
    else if (k === 'home') { e.preventDefault(); fling = 0; target.resetView(); }
    else if (k in HOLD) held.add(k);
  });
  window.addEventListener('keyup', (e) => { held.delete(e.key.toLowerCase()); });
  window.addEventListener('blur', () => held.clear());
  document.addEventListener('visibilitychange', () => { if (document.hidden) held.clear(); });

  return (dt) => {
    if (fling && (target.orbit?.reset || !active())) fling = 0; // Reset or the title screen stops a fling
    if (fling) { const f = flingStep(fling, dt, o.flingDecay, o.flingStop); fling = f.v; target.spinBy(f.turn * RAD); }
    if (!held.size || !active()) return;
    let spin = 0, tilt = 0;
    for (const k of held) { spin += HOLD[k][0]; tilt += HOLD[k][1]; }
    const k = feel().keys;
    if (spin) target.spinBy(spin * o.keySpin * k * RAD * dt);
    if (tilt) target.tiltBy(tilt * o.keyTilt * k * RAD * dt);
  };
}
