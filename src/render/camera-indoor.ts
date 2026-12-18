// § auto-zoom indoors (D-119, Build 54): once the explorer has stood inside a finished piece for `indoor.enter`
// seconds, the view eases in to at least `indoor.zoom` (never out: a closer view stays); once outside for
// `indoor.leave` seconds it goes back to the zoom it had before. A zoom or a view picked by hand while inside is the
// player's: nothing is given back then. The short waits keep a step back and forth over a doorway from pumping the
// zoom. Off in build mode (build mode sets its own zoom) and when the setting is off. Pure: tests run it headless.
import { CAMERA } from './camera-rig';

export interface IndoorState {
  /** Inside as the camera has taken it (after the wait). */
  inside: boolean;
  /** Seconds the explorer has been on the other side of `inside`. */
  wait: number;
  /** The zoom to go back to on leaving, or null (none taken, or the player changed it inside). */
  back: number | null;
}

export const createIndoor = (): IndoorState => ({ inside: false, wait: 0, back: null });

export interface IndoorInput {
  /** The setting is on and allowed now (not build mode). */
  on: boolean;
  /** The explorer stands inside a finished piece this frame. */
  indoors: boolean;
}

/** One frame: the zoom target to set now, or null to leave it. `target`: the zoom asked for now. */
export function indoorStep(s: IndoorState, inp: IndoorInput, target: number, dt: number): number | null {
  const c = CAMERA.indoor;
  if (inp.indoors === s.inside) { s.wait = 0; return null; }
  s.wait += Math.max(0, dt);
  if (s.wait < (inp.indoors ? c.enter : c.leave)) return null;
  s.inside = inp.indoors; s.wait = 0;
  if (inp.indoors) {
    s.back = inp.on && target < c.zoom ? target : null;
    return s.back === null ? null : c.zoom;
  }
  const back = inp.on ? s.back : null;
  s.back = null;
  return back;
}

/** The player zoomed or picked a view by hand: the zoom is theirs, nothing to give back on leaving. */
export function indoorHands(s: IndoorState): void { s.back = null; }
