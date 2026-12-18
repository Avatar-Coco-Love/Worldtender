// § camera settings panel and auto-zoom indoors (D-119, Build 54): the stored settings (an older save loads with
// defaults for what it lacks), the hand feel (turn speed and invert), follow speed, and the indoor zoom (in after a
// short wait, back out on leaving, a doorway shuffle does not pump it, a zoom by hand inside is kept) — headless.
import { describe, expect, it } from 'vitest';
import { CAMERA, wrapAngle } from '../src/render/camera-rig';
import { behindAzimuth } from '../src/render/camera-follow';
import { createCameraControl, type CameraControl, type CameraFrame } from '../src/render/camera-control';
import {
  DEFAULT_CAMERA_SETTINGS, cleanCameraSettings, handFeel, loadCameraSettings, saveCameraSettings, type CameraSettings,
} from '../src/render/camera-settings';

const store = (v: string | null) => { let s = v; return { getItem: () => s, setItem: (_k: string, x: string) => { s = x; } }; };
const control = (patch: Partial<CameraSettings> = {}, reduced = false): CameraControl =>
  createCameraControl(() => reduced, () => ({ ...DEFAULT_CAMERA_SETTINGS, ...patch }), () => undefined);
function run(c: CameraControl, seconds: number, frame: Partial<CameraFrame>, fps = 60): void {
  for (let i = 0, n = Math.round(seconds * fps); i < n; i++) {
    c.step(1 / fps, { moving: false, heading: 0, steering: false, hold: false, ...frame });
  }
}

describe('stored camera settings', () => {
  it('an older save (follow only) keeps follow and takes the defaults for the rest', () => {
    const s = loadCameraSettings(store('{"follow":false}'));
    expect(s).toEqual({ ...DEFAULT_CAMERA_SETTINGS, follow: false });
  });
  it('broken fields fall back to their defaults; a full save round-trips', () => {
    expect(cleanCameraSettings({ followSpeed: 'warp', turnSpeed: 3, invertTilt: 'yes', indoorZoom: null })).toEqual(DEFAULT_CAMERA_SETTINGS);
    expect(cleanCameraSettings(null)).toEqual(DEFAULT_CAMERA_SETTINGS);
    const s = store(null), all: CameraSettings = { follow: false, followSpeed: 'fast', turnSpeed: 'slow', invertTurn: true, invertTilt: true, indoorZoom: false };
    saveCameraSettings(all, s);
    expect(loadCameraSettings(s)).toEqual(all);
  });
  it('setSettings changes, cleans and stores', () => {
    let saved = '';
    const c = createCameraControl(() => false, () => ({ ...DEFAULT_CAMERA_SETTINGS }), (s) => { saved = JSON.stringify(s); });
    c.setSettings({ turnSpeed: 'fast', invertTurn: true });
    expect(c.settings.turnSpeed).toBe('fast');
    expect(JSON.parse(saved).invertTurn).toBe(true);
    c.setSettings({ followSpeed: 'bogus' as never });
    expect(c.settings.followSpeed).toBe('normal');
  });
});

describe('turn speed and invert (hand feel)', () => {
  it('scales drags and keys by the speed step; invert flips only drags', () => {
    expect(handFeel(DEFAULT_CAMERA_SETTINGS)).toEqual({ spin: 1, tilt: 1, keys: 1 });
    const f = handFeel({ turnSpeed: 'fast', invertTurn: true, invertTilt: false });
    expect(f).toEqual({ spin: -CAMERA.speeds.fast, tilt: CAMERA.speeds.fast, keys: CAMERA.speeds.fast });
    expect(handFeel({ turnSpeed: 'slow', invertTurn: false, invertTilt: true }).tilt).toBe(-CAMERA.speeds.slow);
  });
});

describe('follow speed', () => {
  it('fast follow gets behind sooner than slow', () => {
    const off = (speed: 'slow' | 'fast'): number => {
      const c = control({ followSpeed: speed });
      const f = c.forward(), heading = Math.atan2(-f.z, f.x); // 90° to the right of the view
      run(c, 1.5, { moving: true, heading });
      return Math.abs(wrapAngle(behindAzimuth(Math.sin(heading), Math.cos(heading)) - c.orbit.azimuth));
    };
    expect(off('fast')).toBeLessThan(off('slow') - 0.2);
  });
});

describe('auto-zoom indoors', () => {
  const I = CAMERA.indoor;
  it('zooms in after the wait, and back to the old zoom after leaving', () => {
    const c = control();
    c.zoomBy(0.25);
    run(c, I.enter * 0.5, { indoors: true });
    expect(c.zoom.target).toBe(0.25); // not yet
    run(c, I.enter, { indoors: true });
    expect(c.zoom.target).toBe(I.zoom);
    run(c, 2, { indoors: true });
    expect(c.zoom.zoom).toBeCloseTo(I.zoom, 3);
    run(c, I.leave + 0.1, { indoors: false });
    expect(c.zoom.target).toBe(0.25);
  });
  it('a quick step back and forth over a doorway does not pump the zoom', () => {
    const c = control();
    for (let i = 0; i < 10; i++) { run(c, I.enter * 0.6, { indoors: true }); run(c, I.enter * 0.6, { indoors: false }); }
    expect(c.zoom.target).toBe(0);
    expect(c.indoor.inside).toBe(false);
  });
  it('never zooms out: a closer view stays as it is, and is not changed on leaving', () => {
    const c = control();
    c.zoomBy(0.9);
    run(c, 1, { indoors: true });
    expect(c.zoom.target).toBe(0.9);
    run(c, 1, { indoors: false });
    expect(c.zoom.target).toBe(0.9);
  });
  it('a zoom or a view picked inside is the player\'s: nothing is given back on leaving', () => {
    const c = control();
    run(c, 1, { indoors: true });
    c.zoomBy(-0.125);
    run(c, 1, { indoors: false });
    expect(c.zoom.target).toBe(I.zoom - 0.125);
    const d = control();
    run(d, 1, { indoors: true });
    d.preset('top', 0);
    run(d, 1, { indoors: false });
    expect(d.zoom.target).toBe(CAMERA.presets.top.zoom);
  });
  it('off in the settings, or in build mode: no zoom change', () => {
    const c = control({ indoorZoom: false });
    run(c, 1, { indoors: true });
    expect(c.zoom.target).toBe(0);
    const d = control();
    run(d, 1, { indoors: true, hold: true });
    expect(d.zoom.target).toBe(0);
    run(d, 1, { indoors: false, hold: false });
    expect(d.zoom.target).toBe(0);
  });
  it('reduced motion cuts straight to the indoor zoom', () => {
    const c = control({}, true);
    run(c, I.enter + 0.05, { indoors: true });
    expect(c.zoom.zoom).toBe(I.zoom);
  });
});
