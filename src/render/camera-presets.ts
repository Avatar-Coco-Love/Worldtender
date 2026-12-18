// § view presets (D-119, D-121): one tap to Overview (the default isometric look; Reset is this one, Audit 50
// finding 3), Close (the low view behind the explorer) or Top-down. Pure math, no Three.js; numbers in CAMERA.presets.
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
