// § camera input: zoom, spin, tilt and reset by touch, mouse and keyboard (D-038, D-055, systems/map.md step 3).
// Phone: pinch zooms, two-finger twist spins, two-finger drag up/down tilts (one gesture per touch, see
// camera-gesture.ts). PC: wheel zooms, right-drag spins, Shift + right-drag tilts, +/− zoom, Q/E spin, R/F tilt,
// Home resets. One finger and the left button stay free for tap-to-move.
import { CAMERA } from '../render/camera-rig';
import { GestureTracker, type Two } from './camera-gesture';

export interface CameraTarget {
  zoomBy(delta: number): void;
  /** Positive turns the picture clockwise (radians). */
  spinBy(rad: number): void;
  /** Positive looks more steeply down (radians). */
  tiltBy(rad: number): void;
  resetView(): void;
}

const RAD = Math.PI / 180;
/** Held keys: [spin, tilt] direction each. */
const HOLD: Record<string, [number, number]> = { q: [-1, 0], e: [1, 0], r: [0, 1], f: [0, -1] };

/** Wires camera gestures on `surface` and camera keys on the window. `active()` is false on the title screen.
 * Returns `update(dt)`, which the frame loop calls to turn the view while Q/E/R/F are held. */
export function attachCameraInput(surface: HTMLElement, target: CameraTarget, active: () => boolean): (dt: number) => void {
  const o = CAMERA.orbit;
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
  // § mouse: right-drag spins (grab the ground and turn it), Shift + right-drag tilts.
  let drag: { x: number; y: number } | null = null;
  surface.addEventListener('contextmenu', (e) => e.preventDefault());
  surface.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') {
      if (e.button === 2) { drag = { x: e.clientX, y: e.clientY }; surface.setPointerCapture?.(e.pointerId); }
      return;
    }
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture = points.size === 2 ? new GestureTracker(two()) : null;
  });
  surface.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag = { x: e.clientX, y: e.clientY };
      if (!active()) return;
      if (e.shiftKey) target.tiltBy(dy * o.dragTilt * RAD);
      else target.spinBy(-dx * o.dragSpin * RAD);
      return;
    }
    const p = points.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (!gesture || points.size !== 2 || !active()) return;
    const s = gesture.move(two());
    if (s.zoom) target.zoomBy(s.zoom * CAMERA.pinch);
    if (s.turn) target.spinBy(s.turn);
    if (s.dy) target.tiltBy(s.dy * o.dragTilt * RAD);
  });
  const lift = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse') { if (e.button === 2 || e.type === 'pointercancel') drag = null; return; }
    points.delete(e.pointerId);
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
    else if (k === 'home') { e.preventDefault(); target.resetView(); }
    else if (k in HOLD) held.add(k);
  });
  window.addEventListener('keyup', (e) => { held.delete(e.key.toLowerCase()); });
  window.addEventListener('blur', () => held.clear());
  document.addEventListener('visibilitychange', () => { if (document.hidden) held.clear(); });

  return (dt) => {
    if (!held.size || !active()) return;
    let spin = 0, tilt = 0;
    for (const k of held) { spin += HOLD[k][0]; tilt += HOLD[k][1]; }
    if (spin) target.spinBy(spin * o.keySpin * RAD * dt);
    if (tilt) target.tiltBy(tilt * o.keyTilt * RAD * dt);
  };
}
