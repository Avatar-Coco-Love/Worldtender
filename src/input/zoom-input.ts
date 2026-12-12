// § zoom input: mouse wheel, two-finger pinch and the +/- keys all ask the scene to zoom (D-055). Spin and tilt
// (D-038) join later. One finger is left free for tap-to-move.
import { CAMERA } from '../render/camera-rig';

export interface ZoomTarget { zoomBy(delta: number): void }

/** Wires zoom gestures on `surface` and zoom keys on the window. `active()` is false on the title screen. */
export function attachZoomInput(surface: HTMLElement, target: ZoomTarget, active: () => boolean): void {
  surface.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (!active()) return;
    // deltaMode 1 = lines (Firefox), about 16 px each.
    target.zoomBy(-e.deltaY * (e.deltaMode === 1 ? 16 : 1) * CAMERA.wheel);
  }, { passive: false });

  // § pinch: two pointers; the change in their distance (as a ratio, so it feels the same on any screen) zooms.
  const points = new Map<number, { x: number; y: number }>();
  let lastSpread = 0;
  const spread = (): number => {
    const [a, b] = [...points.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  surface.addEventListener('pointerdown', (e) => {
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (points.size === 2) lastSpread = spread();
  });
  surface.addEventListener('pointermove', (e) => {
    const p = points.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (points.size !== 2 || !active()) return;
    const s = spread();
    if (lastSpread > 0 && s > 0) target.zoomBy(Math.log2(s / lastSpread) * CAMERA.pinch);
    lastSpread = s;
  });
  const lift = (e: PointerEvent): void => { points.delete(e.pointerId); lastSpread = points.size === 2 ? spread() : 0; };
  surface.addEventListener('pointerup', lift);
  surface.addEventListener('pointercancel', lift);

  window.addEventListener('keydown', (e) => {
    if (!active() || e.ctrlKey || e.metaKey || e.altKey) return; // leave the browser's own page zoom alone
    if (e.key === '+' || e.key === '=') target.zoomBy(CAMERA.step);
    else if (e.key === '-' || e.key === '_') target.zoomBy(-CAMERA.step);
  });
}
