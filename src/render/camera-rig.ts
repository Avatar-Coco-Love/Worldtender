// § camera rig: one perspective camera that zooms smoothly from the isometric overview (zoom 0) to a low close
// view behind the explorer with a horizon (zoom 1), per D-055. Pure math, no Three.js, so tests run it headless.
import { lerp, smoothstep } from '../world/noise';

export const CAMERA = {
  /** Default spin around the explorer (radians); the player spins from here and Reset comes back (D-038). */
  azimuth: -0.75,
  /** Overview: narrow lens, high angle (the classic ~35° isometric look), this many metres across the short side. */
  far: { fov: 20, elevation: 0.62, halfSpan: 22, lookUp: 0 },
  /** Close view: wide lens, low angle just behind and above the explorer, looking a little above their head. */
  near: { fovPortrait: 60, fovLandscape: 50, elevation: 0.22, distance: 12, lookUp: 1.6 },
  /** Haze in the close view (the overview's haze scales with its distance). */
  fog: { nearClose: 18, farClose: 130, nearFar: 0.97, farFar: 1.9 },
  /** Zoom change per key or button press, per wheel pixel, per doubling of the pinch distance. */
  step: 0.125, wheel: 0.0012, pinch: 0.55,
  /** How fast the view catches up with the zoom you asked for (per second; higher is snappier). */
  follow: 8,
  /** Spin and tilt (D-038, map.md step 3; wider in Build 42, D-107). Tilt is the overview's angle above the ground;
   * other zooms scale it around their own default angle (`elevationFor`). Degrees, degrees per second (held keys),
   * degrees per pixel (mouse drags; `touchSpin`/`touchTilt` for one finger) and the fling: its slow-down per second,
   * the speed (°/s) below which it stops, and its top speed. */
  orbit: {
    tiltMin: 15, tiltMax: 85, resetSeconds: 0.4, keySpin: 90, keyTilt: 40, dragSpin: 0.45, dragTilt: 0.25,
    touchSpin: 0.6, touchTilt: 0.25, flingDecay: 5, flingStop: 8, flingMax: 720,
  },
  /** Ground clearance (Audit 20, B-014): the camera stays `clear` metres above the ground along the outer part of its
   * sight line (from `from` of the way out to the camera itself), sampled `samples` times; it rises at once and
   * settles back down at `settle` per second. */
  ground: { clear: 0.6, from: 0.35, samples: 8, settle: 3 },
  /** Follow behind me (D-119, D-121; camera-follow.ts): while the explorer walks, the spin eases round to sit behind
   * the direction of travel. `delay`: seconds of walking before it starts; `smooth`: seconds the travel direction is
   * averaged over (a zig-zag averages short and is ignored below `steady`, 0–1); it starts once the view is more than
   * `deadzone`° off and stops within `settle`°; `rate` per second (exponential, framerate-independent) up to
   * `maxSpeed`°/s; reduced motion uses `reducedRate`/`reducedMaxSpeed`. A turn by hand pauses it for `pause` seconds
   * of walking. With the stick or keys held it follows only while walking within `steerMaxDeg`° of straight ahead. */
  behind: {
    delay: 0.6, smooth: 0.5, steady: 0.6, deadzone: 12, settle: 1.5, rate: 1.2, maxSpeed: 75,
    reducedRate: 0.4, reducedMaxSpeed: 25, pause: 2.5, steerMaxDeg: 60,
  },
  /** One-tap views (D-121, camera-presets.ts): zoom (0 overview … 1 close), tilt in degrees (null = the default) and
   * spin: 'default' (the starting spin), 'behind' (behind the explorer's facing) or 'keep'. `seconds`: the ease. */
  presets: {
    overview: { zoom: 0, tilt: null, spin: 'default' },
    close: { zoom: 1, tilt: null, spin: 'behind' },
    top: { zoom: 0.2, tilt: 85, spin: 'keep' },
  } as Record<'overview' | 'close' | 'top', { zoom: number; tilt: number | null; spin: 'default' | 'behind' | 'keep' }>,
  presetSeconds: 0.6,
  /** Auto-zoom indoors (D-119, Build 54, camera-indoor.ts): once the explorer has been inside a finished piece for
   * `enter` seconds the view eases in to at least `zoom`; once outside for `leave` seconds it goes back to the zoom
   * it had, unless the player zoomed or picked a view while inside. */
  indoor: { zoom: 0.6, enter: 0.3, leave: 0.4 },
  /** The settings panel's speed steps (camera-settings.ts): multipliers for follow's turn rate and for turning by
   * hand (drags, keys, the fling). */
  speeds: { slow: 0.5, normal: 1, fast: 1.75 },
};

const RAD = Math.PI / 180;

/** Spin and tilt: view only, never sim state, never saved (D-038). `reset` runs while easing back to the default. */
export interface OrbitState {
  azimuth: number;
  tilt: number;
  reset: { from: [number, number]; to: [number, number]; t: number; seconds?: number } | null;
}

export const createOrbit = (): OrbitState => ({ azimuth: CAMERA.azimuth, tilt: CAMERA.far.elevation, reset: null });

export const clampTilt = (t: number): number =>
  Math.min(CAMERA.orbit.tiltMax * RAD, Math.max(CAMERA.orbit.tiltMin * RAD, t));

/** An angle folded into (−π, π]. */
export function wrapAngle(a: number): number {
  const w = a - 2 * Math.PI * Math.floor((a + Math.PI) / (2 * Math.PI));
  return w === -Math.PI ? Math.PI : w;
}

/** Spin by `rad` (positive turns the picture clockwise). Any spin or tilt stops a running reset. */
export function spinBy(o: OrbitState, rad: number): void { o.reset = null; o.azimuth = wrapAngle(o.azimuth + rad); }

/** Tilt by `rad` (positive looks more steeply down), held inside the tilt range. */
export function tiltBy(o: OrbitState, rad: number): void { o.reset = null; o.tilt = clampTilt(o.tilt + rad); }

/** The camera's angle above the ground (radians) for the player's `tilt` at a zoom whose default angle is `base`.
 * At the overview `base` is the default tilt, so the angle is the tilt itself. Closer in, the same tilt keeps its
 * place in the range: halfway from the default to the top looks halfway from `base` to the top, and below the
 * default it drops toward the floor, never lower than `base` (the close view is already low, D-055). */
export function elevationFor(tilt: number, base: number): number {
  const t = clampTilt(tilt), d = CAMERA.far.elevation, min = CAMERA.orbit.tiltMin * RAD, max = CAMERA.orbit.tiltMax * RAD;
  if (t >= d) return base + ((t - d) / (max - d)) * (max - base);
  const lo = Math.min(min, base);
  return base - ((d - t) / (d - min)) * (base - lo);
}

/** Start easing to spin `azimuth` (the short way round) and `tilt` over `seconds` (a preset, D-121). */
export function startMove(o: OrbitState, azimuth: number, tilt: number, seconds = CAMERA.orbit.resetSeconds): void {
  const to = o.azimuth + wrapAngle(azimuth - o.azimuth);
  o.reset = { from: [o.azimuth, o.tilt], to: [to, clampTilt(tilt)], t: 0, seconds };
}

/** Start easing back to the default spin (the short way round) and tilt. */
export function startReset(o: OrbitState): void { startMove(o, CAMERA.azimuth, CAMERA.far.elevation); }

export function easeOrbit(o: OrbitState, dt: number): void {
  const r = o.reset;
  if (!r) return;
  r.t = Math.min(1, r.t + Math.max(0, dt) / (r.seconds ?? CAMERA.orbit.resetSeconds));
  const k = smoothstep(0, 1, r.t);
  o.azimuth = lerp(r.from[0], r.to[0], k);
  o.tilt = lerp(r.from[1], r.to[1], k);
  if (r.t >= 1) { o.azimuth = wrapAngle(r.to[0]); o.tilt = r.to[1]; o.reset = null; }
}

export interface Pose {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  near: number;
  far: number;
  fogNear: number;
  fogFar: number;
}

export const clampZoom = (z: number): number => Math.min(1, Math.max(0, z));

/** The overview distance that fits `halfSpan` metres across the screen's short side. */
export function overviewDistance(aspect: number): number {
  const t = Math.tan((CAMERA.far.fov * Math.PI) / 360);
  return CAMERA.far.halfSpan / (t * Math.min(1, aspect));
}

/** Camera pose for a zoom in [0, 1], a screen aspect (width / height), the point to look at (the explorer) and the
 * player's spin and tilt (the default when left out). */
export function poseFor(
  zoom: number, aspect: number, focus: [number, number, number],
  orbit: Pick<OrbitState, 'azimuth' | 'tilt'> = { azimuth: CAMERA.azimuth, tilt: CAMERA.far.elevation },
): Pose {
  const z = clampZoom(zoom);
  const swing = smoothstep(0, 1, z); // the angle drops mostly in the middle of the zoom, not at the ends
  const dFar = overviewDistance(aspect);
  const d = Math.exp(lerp(Math.log(dFar), Math.log(CAMERA.near.distance), z));
  const nearFov = aspect < 1 ? CAMERA.near.fovPortrait : CAMERA.near.fovLandscape;
  const fov = lerp(CAMERA.far.fov, nearFov, swing);
  const elev = elevationFor(orbit.tilt, lerp(CAMERA.far.elevation, CAMERA.near.elevation, swing));
  const lookUp = lerp(CAMERA.far.lookUp, CAMERA.near.lookUp, swing);
  const [fx, fy, fz] = focus;
  const a = orbit.azimuth;
  const position: [number, number, number] = [
    fx + Math.sin(a) * Math.cos(elev) * d, fy + Math.sin(elev) * d, fz + Math.cos(a) * Math.cos(elev) * d,
  ];
  const fog = CAMERA.fog;
  const fogNear = Math.exp(lerp(Math.log(dFar * fog.nearFar), Math.log(fog.nearClose), z));
  const fogFar = Math.exp(lerp(Math.log(dFar * fog.farFar), Math.log(fog.farClose), z));
  return { position, lookAt: [fx, fy + lookUp, fz], fov, near: Math.max(0.1, d * 0.02), far: d + 700, fogNear, fogFar };
}

/** How many metres the camera must rise (straight up, still looking at the same point) so that it and the outer
 * part of its sight line stay `ground.clear` above the terrain. 0 when the view is already clear. Without it the
 * close view dips into hills behind the explorer, mostly once the view is spun (B-014). */
export function groundLift(p: Pose, ground: (x: number, z: number) => number): number {
  const { clear, from, samples } = CAMERA.ground;
  const [cx, cy, cz] = p.position, [lx, ly, lz] = p.lookAt;
  let need = 0;
  for (let i = 0; i < samples; i++) {
    const t = from + ((1 - from) * i) / (samples - 1); // fraction of the way from the look point to the camera
    const short = ground(lx + (cx - lx) * t, lz + (cz - lz) * t) + clear - (ly + (cy - ly) * t);
    if (short > 0) need = Math.max(need, short / t); // lifting the camera by L lifts the line here by L × t
  }
  return need;
}

/** How far the top edge of the picture is above the horizon, in degrees (> 0: sky and horizon are in view). */
export function horizonMargin(p: Pose): number {
  const dx = p.lookAt[0] - p.position[0], dy = p.lookAt[1] - p.position[1], dz = p.lookAt[2] - p.position[2];
  const pitch = Math.atan2(dy, Math.hypot(dx, dz)); // negative = looking down
  return (pitch * 180) / Math.PI + p.fov / 2;
}

/** Zoom state: `target` is what the player asked for; `zoom` eases toward it every frame. */
export interface ZoomState { zoom: number; target: number }

export function easeZoom(s: ZoomState, dt: number): void {
  const k = 1 - Math.exp(-CAMERA.follow * Math.max(0, dt));
  s.zoom += (s.target - s.zoom) * k;
  if (Math.abs(s.target - s.zoom) < 1e-4) s.zoom = s.target;
}
