// § one-finger camera drag (Build 42, D-102, D-107): which half of the screen turns, drag vs tap, the fling, and the
// camera and walk inputs wired together on a fake surface (Vitest runs in Node: plain EventTargets, no DOM).
import { afterEach, describe, expect, it } from 'vitest';
import { DragTracker, ONE_FINGER, flingStep, halfOf, oneFingerTurns } from '../src/input/camera-gesture';
import { attachCameraInput } from '../src/input/camera-input';
import { attachWalkInput } from '../src/input/walk-input';
import { CAMERA, createOrbit, spinBy, tiltBy, wrapAngle } from '../src/render/camera-rig';

const RAD = Math.PI / 180;
const W = 390;

describe('one-finger split', () => {
  it('tells the left half from the right half', () => {
    expect(halfOf(10, W)).toBe('left');
    expect(halfOf(194, W)).toBe('left');
    expect(halfOf(195, W)).toBe('right');
    expect(halfOf(380, W)).toBe('right');
  });

  it('the right half turns; build mode keeps a drag on a building; the left half is the walk stick (Build 43)', () => {
    expect(ONE_FINGER.leftTurns).toBe(false);
    expect(oneFingerTurns(300, W, { grabbed: false })).toBe(true);
    expect(oneFingerTurns(300, W, { grabbed: true })).toBe(false);
    expect(oneFingerTurns(100, W, { grabbed: false })).toBe(false);
    expect(oneFingerTurns(100, W, { grabbed: false, stick: null })).toBe(true); // "Tap only", or build mode
    expect(oneFingerTurns(300, W, { grabbed: false, stick: 'right' })).toBe(false); // left-handed: the right half walks
    expect(oneFingerTurns(100, W, { grabbed: false, stick: 'right' })).toBe(true);
  });

  it('a finger that moves no further than a tap may never turns; past it, the turn starts without a jump', () => {
    const d = new DragTracker({ x: 300, y: 400, t: 0 });
    expect(d.move(305, 404, 16)).toEqual({ dx: 0, dy: 0 });
    expect(d.move(300 - ONE_FINGER.lockPx, 400, 32)).toEqual({ dx: 0, dy: 0 }); // exactly a tap's limit: still a tap
    expect(d.locked).toBe(false);
    expect(d.move(300 - ONE_FINGER.lockPx - 2, 400, 48)).toEqual({ dx: 0, dy: 0 }); // locks here, no jump
    expect(d.locked).toBe(true);
    expect(d.move(250, 410, 64)).toEqual({ dx: 250 - (300 - ONE_FINGER.lockPx - 2), dy: 10 });
  });

  it('flings only after a quick release, and a fling slows to a stop', () => {
    const d = new DragTracker({ x: 300, y: 400, t: 0 });
    for (let i = 1; i <= 10; i++) d.move(300 - 20 * i, 400, i * 16);
    expect(d.release(160 + 30)).toBeLessThan(-800); // ~1,250 px/s leftwards
    expect(d.release(160 + 300)).toBe(0); // held still before lifting: no fling
    let v = 300, total = 0, frames = 0;
    while (v && frames < 1000) { const f = flingStep(v, 1 / 60, 5, 8); total += f.turn; v = f.v; frames++; }
    expect(v).toBe(0);
    expect(total).toBeLessThan(300 / 5 + 1e-9); // never more than speed / decay
    expect(total).toBeGreaterThan(50);
  });
});

// § the inputs together: a tap walks and does not turn; a long right-half drag turns past 180° and tilts, and walks
// nowhere; a drag that starts on a building in build mode is the building's.
const g = globalThis as unknown as Record<string, unknown>;
const saved = { window: g.window, document: g.document };
afterEach(() => { g.window = saved.window; g.document = saved.document; });

function rig(grabs = (): boolean => false) {
  g.window = Object.assign(new EventTarget(), { innerWidth: W });
  g.document = Object.assign(new EventTarget(), { hidden: false });
  const surface = Object.assign(new EventTarget(), {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: 844 }), setPointerCapture: () => undefined,
  }) as unknown as HTMLElement;
  const orbit = createOrbit();
  const target = {
    orbit, zoomBy: () => undefined, resetView: () => undefined,
    spinBy: (r: number) => spinBy(orbit, r), tiltBy: (r: number) => tiltBy(orbit, r),
  };
  let spun = 0;
  const update = attachCameraInput(surface, { ...target, spinBy: (r) => { spun += r; target.spinBy(r); } }, () => true, { grabs });
  const walks: [number, number][] = [];
  attachWalkInput(surface, { groundPoint: (x, y) => ({ x, z: y }), forward: () => ({ x: 0, z: 1 }) },
    { moveTo: (x, z) => walks.push([x, z]), walk: () => undefined }, () => true);
  let t = 0;
  const fire = (type: string, id: number, x: number, y: number): void => {
    const e = new Event(type);
    for (const [k, v] of Object.entries({ pointerId: id, pointerType: 'touch', button: 0, clientX: x, clientY: y, timeStamp: t, shiftKey: false })) {
      Object.defineProperty(e, k, { value: v });
    }
    surface.dispatchEvent(e);
  };
  /** One finger from (x0, y0) to (x1, y1) in `steps` moves, 16 ms apart; `hold` ms still before lifting. */
  const drag = (x0: number, y0: number, x1: number, y1: number, steps = 30, hold = 0): void => {
    fire('pointerdown', 1, x0, y0);
    for (let i = 1; i <= steps; i++) { t += 16; fire('pointermove', 1, x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps); }
    t += hold;
    fire('pointerup', 1, x1, y1);
  };
  return { orbit, walks, drag, fire, update, spun: () => spun, tick: (ms: number) => { t += ms; } };
}

describe('camera and walk inputs together', () => {
  it('a quick tap walks there and does not turn the camera', () => {
    const r = rig();
    r.drag(300, 500, 304, 503, 2);
    expect(r.walks).toEqual([[304, 503]]);
    expect(r.orbit.azimuth).toBe(CAMERA.azimuth);
    expect(r.orbit.tilt).toBe(CAMERA.far.elevation);
  });

  it('a long right-half drag turns more than 180° and tilts, and does not walk', () => {
    const r = rig();
    r.drag(380, 300, 10, 620, 40, 200); // held still at the end: no fling
    expect(r.walks).toEqual([]);
    expect(Math.abs(r.spun()) / RAD).toBeGreaterThan(180);
    expect(r.orbit.tilt / RAD).toBeGreaterThan(CAMERA.far.elevation / RAD + 30);
  });

  it('a drag that starts on a building in build mode does not turn the camera', () => {
    const r = rig(() => true);
    r.drag(300, 400, 100, 400);
    expect(r.spun()).toBe(0);
    expect(r.walks).toEqual([]);
  });

  it('a quick release flings a little further, then stops', () => {
    const r = rig();
    r.drag(380, 400, 200, 400, 10); // released while moving
    const atLift = r.orbit.azimuth;
    for (let i = 0; i < 120; i++) r.update(1 / 60);
    const extra = wrapAngle(r.orbit.azimuth - atLift) / RAD;
    expect(Math.abs(extra)).toBeGreaterThan(5);
    const stopped = r.orbit.azimuth;
    r.update(1 / 60);
    expect(r.orbit.azimuth).toBe(stopped);
  });

  it('lifting one of two fingers does not start a one-finger turn', () => {
    const r = rig();
    r.fire('pointerdown', 1, 150, 400);
    r.fire('pointerdown', 2, 300, 400);
    r.fire('pointerup', 2, 300, 400);
    const before = r.spun();
    for (let i = 1; i <= 10; i++) { r.tick(16); r.fire('pointermove', 1, 150 + 20 * i, 400); }
    expect(r.spun()).toBe(before);
  });
});
