// § camera follow and presets (D-119, D-121): follow behind me eases the spin behind the travel direction (after a
// delay, past a dead zone, framerate-independent), pauses after a turn by hand, never turns a held stick's walk
// (the stick-frame rule), and the presets (Reset = Overview, zoom included) — all headless on camera-control.
import { describe, expect, it } from 'vitest';
import { CAMERA, wrapAngle } from '../src/render/camera-rig';
import { behindAzimuth, createFollow, followStep } from '../src/render/camera-follow';
import { createCameraControl, type CameraControl, type CameraFrame } from '../src/render/camera-control';
import { presetView } from '../src/render/camera-presets';
import { CAMERA_KEY, DEFAULT_CAMERA_SETTINGS, loadCameraSettings, saveCameraSettings, type CameraSettings } from '../src/render/camera-settings';
import { keyDirection } from '../src/input/walk-input';

const RAD = Math.PI / 180;
const mem = (): CameraSettings => ({ ...DEFAULT_CAMERA_SETTINGS });
const control = (reduced = false): CameraControl => createCameraControl(() => reduced, mem, () => undefined);
/** Run `seconds` of frames at `fps` with the explorer facing `heading()`. */
function run(c: CameraControl, seconds: number, frame: Partial<CameraFrame> & { heading?: number }, fps = 60,
  each?: () => void): void {
  const n = Math.round(seconds * fps);
  for (let i = 0; i < n; i++) {
    each?.();
    c.step(1 / fps, { moving: true, heading: 0, steering: false, hold: false, ...frame });
  }
}
/** How far (degrees) the view is from sitting behind a walk facing `heading`. */
const off = (c: CameraControl, heading: number): number =>
  Math.abs(wrapAngle(behindAzimuth(Math.sin(heading), Math.cos(heading)) - c.orbit.azimuth)) / RAD;
/** A heading 90° to the right of the camera's facing now. */
const sideways = (c: CameraControl): number => { const f = c.forward(); return Math.atan2(-f.z, f.x); };

describe('follow behind me', () => {
  it('eases the spin round behind a tap walk, gently, and settles there', () => {
    const c = control(), h = sideways(c);
    expect(off(c, h)).toBeCloseTo(90, 3);
    run(c, 0.5, { heading: h });
    expect(off(c, h)).toBeCloseTo(90, 3); // the delay: a short walk does not swing the view
    run(c, 1, { heading: h });
    const mid = off(c, h);
    expect(mid).toBeLessThan(80);
    expect(mid).toBeGreaterThan(20); // not a jump
    run(c, 6, { heading: h });
    expect(off(c, h)).toBeLessThan(CAMERA.behind.settle + 0.5);
  });

  it('is framerate-independent (30 and 144 frames a second end within 2°)', () => {
    const a = control(), b = control(), h = sideways(a);
    run(a, 2, { heading: h }, 30);
    run(b, 2, { heading: h }, 144);
    expect(Math.abs(wrapAngle(a.orbit.azimuth - b.orbit.azimuth)) / RAD).toBeLessThan(2);
  });

  it('ignores a zig-zag and a small drift inside the dead zone', () => {
    const az = CAMERA.azimuth;
    const zig = control(), base = sideways(zig) + Math.PI / 2; // straight ahead
    for (let i = 0; i < 240; i++) {
      const left = Math.floor(i / 15) % 2 === 0; // swap every 0.25 s: ±80° around ahead
      zig.step(1 / 60, { moving: true, heading: base + (left ? 80 : -80) * RAD, steering: false, hold: false });
    }
    expect(Math.abs(wrapAngle(zig.orbit.azimuth - az)) / RAD).toBeLessThan(CAMERA.behind.deadzone);
    const drift = control(), d = sideways(drift) + Math.PI / 2 + 8 * RAD; // 8° off ahead: inside the dead zone
    run(drift, 4, { heading: d });
    expect(Math.abs(wrapAngle(drift.orbit.azimuth - az)) / RAD).toBeLessThan(1e-9);
  });

  it('pauses the moment the view is turned by hand and resumes after a while of walking', () => {
    const c = control(), h = sideways(c);
    run(c, 1, { heading: h });
    c.spinBy(5 * RAD); // a drag
    const after = c.orbit.azimuth;
    run(c, CAMERA.behind.pause - 0.2, { heading: h });
    expect(c.orbit.azimuth).toBe(after);
    run(c, 3, { heading: h });
    expect(off(c, h)).toBeLessThan(20);
  });

  it('stays off when switched off, in build mode, standing still and while a preset eases', () => {
    const h = sideways(control());
    const off1 = control(); off1.setFollow(false); run(off1, 4, { heading: h });
    const build = control(); run(build, 4, { heading: h, hold: true });
    const still = control(); run(still, 4, { heading: h, moving: false });
    for (const c of [off1, build, still]) expect(c.orbit.azimuth).toBe(CAMERA.azimuth);
    const f = createFollow();
    expect(followStep(f, 0, { on: true, moving: true, heading: 2, steering: false, manual: false, easing: true, reduced: false }, 1)).toBe(0);
  });

  it('with reduced motion follows more slowly', () => {
    const a = control(), b = control(true), h = sideways(a);
    run(a, 1.5, { heading: h });
    run(b, 1.5, { heading: h });
    expect(off(b, h)).toBeGreaterThan(off(a, h) + 15);
  });
});

describe('the stick-frame rule (Audit 50 finding 2)', () => {
  /** Hold keys `held` (a stick pushed the same way) for `seconds`: the explorer walks where the keys say, relative
   * to `walkForward`, re-sent every frame like the real stick; returns the world directions walked. */
  function hold(c: CameraControl, held: string[], seconds: number): { x: number; z: number }[] {
    const out: { x: number; z: number }[] = [];
    const n = Math.round(seconds * 60);
    for (let i = 0; i < n; i++) {
      const d = keyDirection(held, c.walkForward()), len = Math.hypot(d.dx, d.dz);
      out.push({ x: d.dx / len, z: d.dz / len });
      c.step(1 / 60, { moving: true, heading: Math.atan2(d.dx, d.dz), steering: true, hold: false });
    }
    return out;
  }
  const spread = (dirs: { x: number; z: number }[]): number =>
    Math.abs(wrapAngle(Math.atan2(dirs[0].x, dirs[0].z) - Math.atan2(dirs.at(-1)!.x, dirs.at(-1)!.z))) / RAD;

  it('a stick held diagonally forward: the view follows, the walk keeps its line on the ground', () => {
    const c = createCameraControl(() => false, mem, () => undefined);
    const az = c.orbit.azimuth;
    const dirs = hold(c, ['w', 'd'], 5);
    expect(Math.abs(wrapAngle(c.orbit.azimuth - az)) / RAD).toBeGreaterThan(30); // it followed
    expect(spread(dirs)).toBeLessThan(1e-6); // no circles
  });

  it('a stick held sideways or back does not swing the view (strafing, backing up)', () => {
    for (const keys of [['d'], ['a'], ['s']]) {
      const c = createCameraControl(() => false, mem, () => undefined);
      hold(c, keys, 5);
      expect(c.orbit.azimuth).toBe(CAMERA.azimuth);
    }
  });

  it('letting go hands the walk back the camera\'s own frame; a turn by hand still steers', () => {
    const c = createCameraControl(() => false, mem, () => undefined);
    hold(c, ['w', 'd'], 3);
    c.step(1 / 60, { moving: false, heading: 0, steering: false, hold: false });
    expect(c.walkForward().x).toBeCloseTo(c.forward().x, 9);
    const before = c.walkForward();
    c.spinBy(30 * RAD);
    expect(Math.abs(c.walkForward().x - before.x) + Math.abs(c.walkForward().z - before.z)).toBeGreaterThan(0.3);
  });
});

describe('view presets', () => {
  it('Overview is the default view; Close sits behind the explorer; Top-down keeps the spin', () => {
    const o = presetView('overview', 2, 1);
    expect([o.azimuth, o.tilt, o.zoom]).toEqual([CAMERA.azimuth, CAMERA.far.elevation, 0]);
    const h = 1.1, cl = presetView('close', 2, h);
    expect(cl.zoom).toBe(1);
    expect(-Math.sin(cl.azimuth)).toBeCloseTo(Math.sin(h), 9); // the camera faces the way the explorer faces
    expect(-Math.cos(cl.azimuth)).toBeCloseTo(Math.cos(h), 9);
    const t = presetView('top', 2, h);
    expect(t.azimuth).toBe(2);
    expect(t.tilt / RAD).toBeCloseTo(CAMERA.presets.top.tilt!, 9);
    expect(t.tilt / RAD).toBeLessThanOrEqual(CAMERA.orbit.tiltMax);
  });

  it('a preset eases (not a jump) and arrives; with reduced motion it is instant', () => {
    const c = control();
    c.preset('top', 0);
    c.step(1 / 60, { moving: false, heading: 0, steering: false, hold: false });
    expect(c.orbit.tilt / RAD).toBeLessThan(80);
    run(c, CAMERA.presetSeconds + 0.1, { moving: false });
    expect(c.orbit.tilt / RAD).toBeCloseTo(85, 6);
    expect(c.zoom.target).toBe(CAMERA.presets.top.zoom);
    const r = control(true);
    r.preset('close', 0.5);
    expect(r.zoom.zoom).toBe(1);
    expect(r.orbit.reset).toBeNull();
  });

  it('Reset is the Overview preset and resets the zoom too (Audit 50 finding 3)', () => {
    const c = control();
    c.zoomBy(0.75); c.spinBy(1); c.tiltBy(0.3);
    c.resetView();
    run(c, 2, { moving: false });
    expect(c.zoom.zoom).toBe(0);
    expect(c.orbit.azimuth).toBeCloseTo(CAMERA.azimuth, 9);
    expect(c.orbit.tilt).toBeCloseTo(CAMERA.far.elevation, 9);
  });
});

describe('camera settings (stored)', () => {
  const store = (v: string | null) => { let s = v; return { getItem: () => s, setItem: (_k: string, x: string) => { s = x; } }; };
  it('follow is on by default, for no save, an older or broken save; a saved off is kept', () => {
    expect(loadCameraSettings(store(null)).follow).toBe(true);
    expect(loadCameraSettings(store('{}')).follow).toBe(true);
    expect(loadCameraSettings(store('not json')).follow).toBe(true);
    const s = store(null);
    saveCameraSettings({ ...DEFAULT_CAMERA_SETTINGS, follow: false }, s);
    expect(s.getItem()).toContain('"follow":false');
    expect(loadCameraSettings(s).follow).toBe(false);
    expect(loadCameraSettings({ getItem: () => { throw new Error('private'); }, setItem: () => undefined }).follow).toBe(true);
    expect(CAMERA_KEY).toBe('wt.camera');
  });
});
