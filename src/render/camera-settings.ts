// § camera settings (D-119, D-121; panel in Build 54): one stored object (`wt.camera`) that the View card's Follow
// switch and the camera settings panel (ui/camera-panel.ts) both edit. Every field has a default, so a save from an
// older version (only `follow`), none or a broken one loads as the defaults for what it lacks. No DOM: storage comes
// in as an argument so tests run it headless.
import { CAMERA } from './camera-rig';

export type Speed = keyof typeof CAMERA.speeds;
export const SPEEDS: Speed[] = ['slow', 'normal', 'fast'];
export const SPEED_LABELS: Record<Speed, string> = { slow: 'Slow', normal: 'Normal', fast: 'Fast' };

export interface CameraSettings {
  /** Follow behind me (default on). */
  follow: boolean;
  /** How fast follow turns the view round behind the walk. */
  followSpeed: Speed;
  /** How fast a drag, Q/E/R/F and the fling turn and tilt the view. */
  turnSpeed: Speed;
  /** A sideways drag turns the view the other way. */
  invertTurn: boolean;
  /** An up-down drag tilts the other way. */
  invertTilt: boolean;
  /** Zoom in on going indoors, back out on leaving (default on). */
  indoorZoom: boolean;
}

export const CAMERA_KEY = 'wt.camera';
export const DEFAULT_CAMERA_SETTINGS: Readonly<CameraSettings> = {
  follow: true, followSpeed: 'normal', turnSpeed: 'normal', invertTurn: false, invertTilt: false, indoorZoom: true,
};

type Store = Pick<Storage, 'getItem' | 'setItem'>;
function defaultStore(): Store | null {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

const isSpeed = (v: unknown): v is Speed => typeof v === 'string' && (SPEEDS as string[]).includes(v);

/** Any stored value, held to the shape: unknown or broken fields take the default. */
export function cleanCameraSettings(v: unknown): CameraSettings {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const d = DEFAULT_CAMERA_SETTINGS;
  const bool = (k: 'follow' | 'invertTurn' | 'invertTilt' | 'indoorZoom'): boolean => (typeof o[k] === 'boolean' ? o[k] as boolean : d[k]);
  return {
    follow: bool('follow'), followSpeed: isSpeed(o.followSpeed) ? o.followSpeed : d.followSpeed,
    turnSpeed: isSpeed(o.turnSpeed) ? o.turnSpeed : d.turnSpeed,
    invertTurn: bool('invertTurn'), invertTilt: bool('invertTilt'), indoorZoom: bool('indoorZoom'),
  };
}

export function loadCameraSettings(store: Store | null = defaultStore()): CameraSettings {
  try {
    const raw = store?.getItem(CAMERA_KEY);
    return cleanCameraSettings(raw ? JSON.parse(raw) : {});
  } catch { return { ...DEFAULT_CAMERA_SETTINGS }; }
}

export function saveCameraSettings(s: CameraSettings, store: Store | null = defaultStore()): void {
  try { store?.setItem(CAMERA_KEY, JSON.stringify(s)); } catch { /* private mode: this session only */ }
}

/** Multipliers for a turn by hand: `spin` and `tilt` for drags and the fling (negative = inverted), `keys` for
 * Q/E/R/F (speed only: a key names its direction). A two-finger twist is not scaled (it follows the fingers). */
export function handFeel(s: Pick<CameraSettings, 'turnSpeed' | 'invertTurn' | 'invertTilt'>): { spin: number; tilt: number; keys: number } {
  const k = CAMERA.speeds[s.turnSpeed] ?? 1;
  return { spin: s.invertTurn ? -k : k, tilt: s.invertTilt ? -k : k, keys: k };
}
