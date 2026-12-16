// § stick input (Build 43, D-102, D-108): wires the walk stick on the game surface. A lone touch that lands on the
// walk half (outside build mode) is the stick's: it never turns the camera, and walk-input still treats a quick tap
// as a tap. A second finger before it walks makes it a two-finger camera gesture (a pinch across the middle); once
// it walks, the camera lets go of it, so the other thumb turns the view while walking. Lifting the finger, a system
// cancel, the page hiding or build mode opening stops it with one `walk(0, 0)`. Attach it before the camera input:
// the camera asks `owns` and `walking` about the same events.
import { halfOf, type Half } from './camera-gesture';
import { StickTracker, stickDirection, turnedEnough, type StickStep } from './stick';

export interface StickSink { walk(dx: number, dz: number): void }
/** Where the stick is drawn: `show` at its centre, `knob` at an offset from it, `hide` when the finger lifts. */
export interface StickDraw { show(x: number, y: number): void; knob(ox: number, oy: number): void; hide(): void }

export interface StickInput {
  /** Would a lone touch landing at (clientX, clientY) be the stick's right now? */
  claims(clientX: number, clientY: number, pointerType: string): boolean;
  /** Is this pointer the stick's (still a tap, or walking)? */
  owns(pointerId: number): boolean;
  /** Is this pointer the stick's and walking? The camera then lets go of it. */
  walking(pointerId: number): boolean;
  /** Called every frame: a held stick follows the turning camera; build mode opening lets go. */
  refresh(): void;
}

/** `side()` is the half that walks (null: no stick); `active()` is false on the title screen and in build mode. */
export function attachStickInput(
  surface: HTMLElement, forward: () => { x: number; z: number }, sink: StickSink, draw: StickDraw,
  side: () => Half | null, active: () => boolean,
): StickInput {
  let stick: { id: number; t: StickTracker; at: StickStep | null } | null = null;
  let sent: { dx: number; dz: number } | null = null;
  const send = (d: { dx: number; dz: number }): void => {
    if (!turnedEnough(sent, d)) return;
    sent = d;
    sink.walk(d.dx, d.dz);
  };
  const box = (): { left: number; width: number } => surface.getBoundingClientRect?.() ?? { left: 0, width: window.innerWidth };
  const claims = (x: number, _y: number, type: string): boolean => {
    const s = side();
    if (!s || type === 'mouse' || !active()) return false;
    const b = box();
    return halfOf(x - b.left, b.width) === s;
  };
  const end = (): void => {
    if (stick?.at) { send({ dx: 0, dz: 0 }); draw.hide(); }
    stick = null; sent = null;
  };
  const touches = new Set<number>();
  surface.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    touches.add(e.pointerId);
    if (stick && !stick.at) stick = null; // a second finger before walking: a two-finger gesture, not the stick
    if (stick || touches.size !== 1 || !claims(e.clientX, e.clientY, e.pointerType)) return;
    stick = { id: e.pointerId, t: new StickTracker({ x: e.clientX, y: e.clientY }), at: null };
  });
  surface.addEventListener('pointermove', (e) => {
    if (!stick || stick.id !== e.pointerId) return;
    const at = stick.t.move(e.clientX, e.clientY);
    if (!at) return;
    if (!stick.at) draw.show(stick.t.start.x, stick.t.start.y);
    stick.at = at;
    draw.knob(at.ox, at.oy);
    if (active()) send(stickDirection(at, forward()));
  });
  const lift = (e: PointerEvent): void => { touches.delete(e.pointerId); if (stick && stick.id === e.pointerId) end(); };
  surface.addEventListener('pointerup', lift);
  surface.addEventListener('pointercancel', lift);
  document.addEventListener('visibilitychange', () => { if (document.hidden && stick) end(); });
  return {
    claims,
    owns: (id) => stick?.id === id,
    walking: (id) => stick?.id === id && stick.at !== null,
    refresh: () => {
      if (!stick?.at) return;
      if (!active()) { end(); return; } // build mode opened: one stop, as for held keys (Audit 40)
      send(stickDirection(stick.at, forward()));
    },
  };
}
