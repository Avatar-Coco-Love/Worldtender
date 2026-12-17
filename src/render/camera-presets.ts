// § view presets (D-119, D-121): one tap to Overview (the default isometric look; Reset is this one, Audit 50
// finding 3), Close (the low view behind the explorer) or Top-down. Pure math, no Three.js; numbers in CAMERA.presets.
// Camera settings (follow on/off now; slice 2's panel adds speeds, invert and indoor zoom) are stored here too.
import { CAMERA, clampZoom } from './camera-rig';
import { behindAzimuth } from './camera-follow';

export type PresetId = keyof typeof CAMERA.presets;
export const PRESET_IDS: PresetId[] = ['overview', 'close', 'top'];
export const PRESET_LABELS: Record<PresetId, string> = { overview: 'Overview', close: 'Close', top: 'Top-down' };

/** Where preset `id` puts the view, from the current spin and the explorer's facing `heading`. */
export function presetView(id: PresetId, azimuth: number, heading: number): { azimuth: number; tilt: number; zoom: number } {
  const p = CAMERA.presets[id];
  const spin = p.spin === 'default' ? CAMERA.azimuth
    : p.spin === 'behind' ? behindAzimuth(Math.sin(heading), Math.cos(heading)) : azimuth;
  return { azimuth: spin, tilt: p.tilt === null ? CAMERA.far.elevation : (p.tilt * Math.PI) / 180, zoom: clampZoom(p.zoom) };
}

// § camera settings: one stored object, so slice 2's settings panel edits the same thing. Every field has a default,
// so a save from an older version (or none, or a broken one) loads as the defaults.
export interface CameraSettings {
  /** Follow behind me (default on). */
  follow: boolean;
}

export const CAMERA_KEY = 'wt.camera';
export const DEFAULT_CAMERA_SETTINGS: CameraSettings = { follow: true };

type Store = Pick<Storage, 'getItem' | 'setItem'>;
function defaultStore(): Store | null {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

export function loadCameraSettings(store: Store | null = defaultStore()): CameraSettings {
  try {
    const raw = store?.getItem(CAMERA_KEY);
    const v = raw ? (JSON.parse(raw) as Partial<CameraSettings>) : {};
    return { follow: typeof v?.follow === 'boolean' ? v.follow : DEFAULT_CAMERA_SETTINGS.follow };
  } catch { return { ...DEFAULT_CAMERA_SETTINGS }; }
}

export function saveCameraSettings(s: CameraSettings, store: Store | null = defaultStore()): void {
  try { store?.setItem(CAMERA_KEY, JSON.stringify(s)); } catch { /* private mode: this session only */ }
}
