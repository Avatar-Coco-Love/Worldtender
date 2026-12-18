// § camera control: the view's zoom, spin and tilt, follow behind me, the presets, the stored settings and
// auto-zoom indoors in one place (D-119, D-121, Build 54), so the scene only reads a pose from it. No Three.js and no DOM (reduced motion and storage come in as functions),
// so tests drive it headless frame by frame.
import {
  CAMERA, clampZoom, createOrbit, easeOrbit, easeZoom, spinBy, startMove, tiltBy, type OrbitState, type ZoomState,
} from './camera-rig';
import { createFollow, followStep, walkAzimuth, type FollowState } from './camera-follow';
import { presetView, type PresetId } from './camera-presets';
import { cleanCameraSettings, loadCameraSettings, saveCameraSettings, type CameraSettings } from './camera-settings';
import { createIndoor, indoorHands, indoorStep, type IndoorState } from './camera-indoor';

/** What the frame tells the camera about the explorer. `hold`: no follow or indoor zoom now (build mode).
 * `indoors`: standing inside a finished piece (left out: outside). */
export interface CameraFrame { moving: boolean; heading: number; steering: boolean; hold: boolean; indoors?: boolean }

export interface CameraControl {
  zoom: ZoomState;
  orbit: OrbitState;
  follow: FollowState;
  /** Stored camera settings (the View card's Follow switch and the settings panel edit this same object). */
  settings: CameraSettings;
  /** Auto-zoom indoors (tests read it). */
  indoor: IndoorState;
  zoomBy(delta: number): void;
  setZoom(z: number, instant?: boolean): void;
  /** By hand: also pauses follow. */
  spinBy(rad: number): void;
  tiltBy(rad: number): void;
  /** Reset = the Overview preset: spin, tilt and zoom (Audit 50 finding 3). */
  resetView(): void;
  /** Ease to a preset (instant with reduced motion); `heading`: the explorer's facing. */
  preset(id: PresetId, heading: number): void;
  setFollow(on: boolean): void;
  /** Change some settings and store them (the settings panel). */
  setSettings(patch: Partial<CameraSettings>): void;
  /** The camera's facing on the ground, and the one the stick and WASD walk by (D-121). */
  forward(): { x: number; z: number };
  walkForward(): { x: number; z: number };
  /** Ease zoom, presets and follow by `dt` seconds. */
  step(dt: number, f: CameraFrame): void;
}

const facing = (a: number): { x: number; z: number } => ({ x: -Math.sin(a), z: -Math.cos(a) });

export function createCameraControl(
  reduced: () => boolean = () => false,
  load: () => CameraSettings = loadCameraSettings, save: (s: CameraSettings) => void = saveCameraSettings,
): CameraControl {
  const zoom: ZoomState = { zoom: 0, target: 0 };
  const orbit = createOrbit();
  const follow = createFollow();
  const indoor = createIndoor();
  const settings = load();
  let manual = false;
  let heading = 0;
  const c: CameraControl = {
    zoom, orbit, follow, settings, indoor,
    zoomBy(delta) { indoorHands(indoor); zoom.target = clampZoom(zoom.target + delta); },
    setZoom(z, instant = false) { zoom.target = clampZoom(z); if (instant) zoom.zoom = zoom.target; },
    spinBy(rad) { manual = true; spinBy(orbit, rad); },
    tiltBy: (rad) => tiltBy(orbit, rad),
    resetView: () => c.preset('overview', heading),
    preset(id, h) {
      const v = presetView(id, orbit.azimuth, h);
      manual = true; // a picked view is the player's: follow waits as after a turn by hand
      indoorHands(indoor);
      if (reduced()) {
        orbit.reset = null; orbit.azimuth = v.azimuth; orbit.tilt = v.tilt; c.setZoom(v.zoom, true);
        return;
      }
      startMove(orbit, v.azimuth, v.tilt, CAMERA.presetSeconds);
      c.setZoom(v.zoom);
    },
    setFollow(on) { c.setSettings({ follow: on }); },
    setSettings(patch) { Object.assign(settings, cleanCameraSettings({ ...settings, ...patch })); save(settings); },
    forward: () => facing(orbit.azimuth),
    walkForward: () => facing(walkAzimuth(orbit.azimuth, follow)),
    step(dt, f) {
      heading = f.heading;
      easeZoom(zoom, dt);
      easeOrbit(orbit, dt);
      const turn = followStep(follow, orbit.azimuth, {
        on: settings.follow && !f.hold, moving: f.moving, heading: f.heading, steering: f.steering,
        manual, easing: orbit.reset !== null, reduced: reduced(), speed: CAMERA.speeds[settings.followSpeed],
      }, dt);
      manual = false;
      if (turn) spinBy(orbit, turn);
      const z = indoorStep(indoor, { on: settings.indoorZoom && !f.hold, indoors: !!f.indoors }, zoom.target, dt);
      if (z !== null) c.setZoom(z, reduced()); // reduced motion: a cut, as the presets do
    },
  };
  return c;
}
