// § camera rig: one perspective camera that zooms smoothly from the isometric overview (zoom 0) to a low close
// view behind the explorer with a horizon (zoom 1), per D-055. Pure math, no Three.js, so tests run it headless.
import { lerp, smoothstep } from '../world/noise';

export const CAMERA = {
  /** Spin around the explorer (radians). Spin controls arrive later (D-038). */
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
};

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

/** Camera pose for a zoom in [0, 1], a screen aspect (width / height) and the point to look at (the explorer). */
export function poseFor(zoom: number, aspect: number, focus: [number, number, number]): Pose {
  const z = clampZoom(zoom);
  const swing = smoothstep(0, 1, z); // the angle drops mostly in the middle of the zoom, not at the ends
  const dFar = overviewDistance(aspect);
  const d = Math.exp(lerp(Math.log(dFar), Math.log(CAMERA.near.distance), z));
  const nearFov = aspect < 1 ? CAMERA.near.fovPortrait : CAMERA.near.fovLandscape;
  const fov = lerp(CAMERA.far.fov, nearFov, swing);
  const elev = lerp(CAMERA.far.elevation, CAMERA.near.elevation, swing);
  const lookUp = lerp(CAMERA.far.lookUp, CAMERA.near.lookUp, swing);
  const [fx, fy, fz] = focus;
  const a = CAMERA.azimuth;
  const position: [number, number, number] = [
    fx + Math.sin(a) * Math.cos(elev) * d, fy + Math.sin(elev) * d, fz + Math.cos(a) * Math.cos(elev) * d,
  ];
  const fog = CAMERA.fog;
  const fogNear = Math.exp(lerp(Math.log(dFar * fog.nearFar), Math.log(fog.nearClose), z));
  const fogFar = Math.exp(lerp(Math.log(dFar * fog.farFar), Math.log(fog.farClose), z));
  return { position, lookAt: [fx, fy + lookUp, fz], fov, near: Math.max(0.1, d * 0.02), far: d + 700, fogNear, fogFar };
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
