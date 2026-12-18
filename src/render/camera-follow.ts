// § follow behind me (D-119, D-121): while the explorer walks, the view's spin eases round to sit behind the
// direction of travel. Pure math, no Three.js, so tests run it headless; the scene calls `followStep` every frame.
// The walk stick and WASD are relative to the camera and re-sent each frame (Audit 50 finding 2): if the view turned
// under a held stick, the explorer would walk in circles. So while the stick or keys walk, the turns this follow
// makes are summed in `steerTurn` and taken back out of the walk's frame (`walkAzimuth`): the held direction keeps
// its place on the ground. A turn by hand still turns the walk's frame, as before (steer by turning the view).
import { CAMERA, wrapAngle } from './camera-rig';

const RAD = Math.PI / 180;

export interface FollowState {
  /** The travel direction averaged over `behind.smooth` seconds; its length (0–1) says how steady it is. */
  travel: { x: number; z: number };
  /** Seconds walked since the explorer last stood still. */
  walked: number;
  /** Seconds of walking left before following resumes after a turn by hand. */
  pause: number;
  /** True while turning toward the travel direction (starts past the dead zone, stops within `settle`). */
  chasing: boolean;
  /** The follow's own turns since the stick or keys began this walk (radians), taken out of the walk's frame. */
  steerTurn: number;
}

export const createFollow = (): FollowState => ({ travel: { x: 0, z: 0 }, walked: 0, pause: 0, chasing: false, steerTurn: 0 });

export interface FollowInput {
  /** Follow is switched on and allowed now (off in build mode and on the title screen). */
  on: boolean;
  moving: boolean;
  /** The explorer's facing: travel is (sin h, cos h) on the ground. */
  heading: number;
  /** The stick or keys are walking (the sim's held direction), not a tap's path. */
  steering: boolean;
  /** The player turned the view by hand since the last step. */
  manual: boolean;
  /** A preset or Reset is easing the view: hands off. */
  easing: boolean;
  /** prefers-reduced-motion: follow slower. */
  reduced: boolean;
  /** The settings panel's follow speed: multiplies the turn rate and its cap (1 when left out). */
  speed?: number;
}

/** The spin that puts the camera behind ground direction (x, z): the camera's facing is (−sin a, −cos a). */
export const behindAzimuth = (x: number, z: number): number => Math.atan2(-x, -z);

/** The spin the walk stick and WASD walk relative to (D-121): the view's, less the follow's turns while steering. */
export const walkAzimuth = (azimuth: number, f: FollowState): number => wrapAngle(azimuth - f.steerTurn);

/** One frame of follow: updates `f` and returns the turn to add to the spin (radians, 0 when hands off). */
export function followStep(f: FollowState, azimuth: number, inp: FollowInput, dt: number): number {
  const b = CAMERA.behind;
  dt = Math.max(0, dt);
  if (inp.manual) { f.pause = b.pause; f.chasing = false; }
  if (!inp.steering) f.steerTurn = 0;
  if (!inp.on || !inp.moving || inp.easing) {
    f.walked = 0; f.travel = { x: 0, z: 0 }; f.chasing = false;
    return 0;
  }
  const k = 1 - Math.exp(-dt / b.smooth);
  f.travel = { x: f.travel.x + (Math.sin(inp.heading) - f.travel.x) * k, z: f.travel.z + (Math.cos(inp.heading) - f.travel.z) * k };
  f.walked += dt;
  f.pause = Math.max(0, f.pause - dt);
  if (f.walked < b.delay || f.pause > 0 || Math.hypot(f.travel.x, f.travel.z) < b.steady) { f.chasing = false; return 0; }
  const want = behindAzimuth(f.travel.x, f.travel.z);
  // Steering: only while walking roughly ahead in the stick's own frame (strafing or backing up keeps the view).
  if (inp.steering && Math.abs(wrapAngle(want - walkAzimuth(azimuth, f))) > b.steerMaxDeg * RAD) { f.chasing = false; return 0; }
  const diff = wrapAngle(want - azimuth);
  if (!f.chasing && Math.abs(diff) > b.deadzone * RAD) f.chasing = true;
  if (f.chasing && Math.abs(diff) < b.settle * RAD) f.chasing = false;
  if (!f.chasing) return 0;
  const sp = inp.speed ?? 1;
  const rate = (inp.reduced ? b.reducedRate : b.rate) * sp, cap = (inp.reduced ? b.reducedMaxSpeed : b.maxSpeed) * sp * RAD * dt;
  const turn = Math.max(-cap, Math.min(cap, diff * (1 - Math.exp(-rate * dt))));
  if (inp.steering) f.steerTurn += turn;
  return turn;
}
