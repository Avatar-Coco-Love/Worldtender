// § stick (Build 43, D-102, D-108): the left-half walk stick. A tap stays a tap; past 12 px it walks camera-relative
// at full speed and stops once on lift; the camera ignores the stick's finger; the walk options pick the half.
// The DOM is faked with plain EventTargets (Vitest runs in Node).
import { afterEach, describe, expect, it } from 'vitest';
import { STICK, StickTracker, loadWalkOption, saveWalkOption, stickDirection, turnedEnough, walkOption, DEFAULT_WALK,
  WALK_OPTIONS, type WalkOptionId } from '../src/input/stick';
import { attachStickInput } from '../src/input/stick-input';
import { attachWalkInput } from '../src/input/walk-input';
import { attachCameraInput } from '../src/input/camera-input';
import { createOrbit, spinBy, tiltBy } from '../src/render/camera-rig';

const g = globalThis as unknown as Record<string, unknown>;
const saved = { window: g.window, document: g.document };
afterEach(() => { g.window = saved.window; g.document = saved.document; });

const W = 390;
function rig(pick: WalkOptionId = 'stick-left') {
  g.window = Object.assign(new EventTarget(), { innerWidth: W });
  g.document = Object.assign(new EventTarget(), { hidden: false });
  const surface = new EventTarget() as unknown as HTMLElement;
  let on = true, fwd = { x: 0, z: 1 };
  const walks: [number, number][] = [], moves: [number, number][] = [], drawn: string[] = [];
  const stick = attachStickInput(surface, () => fwd, { walk: (dx, dz) => walks.push([dx, dz]) },
    { show: () => drawn.push('show'), knob: () => undefined, hide: () => drawn.push('hide') },
    () => walkOption(pick).stick, () => on);
  attachWalkInput(surface, { groundPoint: (x, y) => ({ x, z: y }), forward: () => fwd, tapWalks: () => walkOption(pick).tap },
    { moveTo: (x, z) => moves.push([x, z]), walk: () => undefined }, () => on);
  let t = 0;
  const ev = (type: string, x: number, y: number, id = 1): void => {
    t += 16; // the real timeStamp getter can't be set: define it on the event
    const e = Object.assign(new Event(type), { clientX: x, clientY: y, pointerId: id, pointerType: 'touch', button: 0 });
    Object.defineProperty(e, 'timeStamp', { value: t });
    surface.dispatchEvent(e);
  };
  return { stick, walks, moves, drawn, ev, setActive: (v: boolean) => { on = v; }, setFwd: (f: { x: number; z: number }) => { fwd = f; } };
}

describe('stick tracker', () => {
  it('stays a tap within 12 px, then follows the finger with the knob held on the rim', () => {
    const s = new StickTracker({ x: 100, y: 600 });
    expect(s.move(100 + STICK.lockPx, 600)).toBeNull();
    expect(s.move(100, 600 - 30)).toEqual({ ox: 0, oy: -30 });
    const far = s.move(100 + 300, 600)!;
    expect(far.ox).toBeCloseTo(STICK.radius);
    expect(s.move(102, 600)).toEqual({ ox: 2, oy: 0 }); // once walking, a small offset still steers
  });

  it('screen-up walks the camera way, screen-right to its right (as D walks)', () => {
    const fwd = { x: 1, z: 0 };
    const up = stickDirection({ ox: 0, oy: -40 }, fwd), right = stickDirection({ ox: 40, oy: 0 }, fwd);
    expect(up.dx).toBeCloseTo(1); expect(up.dz).toBeCloseTo(0);
    expect(right.dx).toBeCloseTo(0); expect(right.dz).toBeCloseTo(1); // the same turn as keyDirection's D key
  });

  it('resends only when the direction turns more than a couple of degrees, or starts or stops', () => {
    expect(turnedEnough(null, { dx: 0, dz: 1 })).toBe(true);
    expect(turnedEnough({ dx: 0, dz: 1 }, { dx: Math.sin(0.01), dz: Math.cos(0.01) })).toBe(false);
    expect(turnedEnough({ dx: 0, dz: 1 }, { dx: Math.sin(0.1), dz: Math.cos(0.1) })).toBe(true);
    expect(turnedEnough({ dx: 0, dz: 1 }, { dx: 0, dz: 0 })).toBe(true);
  });
});

describe('walk options', () => {
  it('default to the left stick with tap; a stored pick comes back; junk and throwing stores fall back', () => {
    const m = new Map<string, string>();
    const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
    expect(loadWalkOption(store)).toBe(DEFAULT_WALK);
    expect(walkOption(DEFAULT_WALK)).toMatchObject({ stick: 'left', tap: true });
    saveWalkOption('stick-right', store);
    expect(loadWalkOption(store)).toBe('stick-right');
    m.set('wt.walk', 'sideways');
    expect(loadWalkOption(store)).toBe(DEFAULT_WALK);
    const bad = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
    expect(loadWalkOption(bad)).toBe(DEFAULT_WALK);
    expect(() => saveWalkOption('tap', bad)).not.toThrow();
    expect(WALK_OPTIONS.every((o) => o.stick !== null || o.tap)).toBe(true); // every option can walk on a phone
  });
});

describe('stick input', () => {
  it('a quick tap on the left half walks to the spot and never touches the stick', () => {
    const r = rig();
    r.ev('pointerdown', 80, 600); r.ev('pointermove', 84, 603); r.ev('pointerup', 84, 603);
    expect(r.moves).toEqual([[84, 603]]);
    expect(r.walks).toEqual([]);
    expect(r.drawn).toEqual([]);
  });

  it('a drag on the left half walks, follows the camera, and stops once on lift (no tap walk)', () => {
    const r = rig();
    expect(r.stick.claims(80, 600, 'touch')).toBe(true);
    expect(r.stick.claims(300, 600, 'touch')).toBe(false); // the right half is the camera's
    expect(r.stick.claims(80, 600, 'mouse')).toBe(false); // PC walks by click and WASD
    r.ev('pointerdown', 80, 600); r.ev('pointermove', 80, 560);
    expect(r.walks.length).toBe(1);
    expect(r.walks[0][0]).toBeCloseTo(0); expect(r.walks[0][1]).toBeCloseTo(1); // up = forward (+z)
    r.ev('pointermove', 80, 559); // same way: nothing new
    expect(r.walks.length).toBe(1);
    r.setFwd({ x: 1, z: 0 }); r.stick.refresh(); // the view turned: the held stick follows it
    expect(r.walks.length).toBe(2);
    expect(r.walks[1][0]).toBeCloseTo(1);
    r.ev('pointerup', 80, 559);
    expect(r.walks[2]).toEqual([0, 0]);
    expect(r.walks.length).toBe(3);
    expect(r.moves).toEqual([]);
    expect(r.drawn).toEqual(['show', 'hide']);
  });

  it('build mode opening lets go with one stop; the stick is off in build mode', () => {
    const r = rig();
    r.ev('pointerdown', 80, 600); r.ev('pointermove', 120, 600);
    r.setActive(false); r.stick.refresh();
    const right = stickDirection({ ox: 40, oy: 0 }, { x: 0, z: 1 });
    expect(r.walks).toEqual([[right.dx, right.dz], [0, 0]]);
    r.ev('pointerup', 120, 600);
    expect(r.walks.length).toBe(2);
    expect(r.stick.claims(80, 600, 'touch')).toBe(false);
  });

  it('the options move the stick to the right, turn it off, or keep taps from walking', () => {
    expect(rig('stick-right').stick.claims(300, 600, 'touch')).toBe(true);
    expect(rig('tap').stick.claims(80, 600, 'touch')).toBe(false);
    const r = rig('stick-only');
    r.ev('pointerdown', 80, 600); r.ev('pointerup', 80, 600);
    expect(r.moves).toEqual([]);
  });
});

// § with the camera (stick attached first, as in main.ts): a lone left drag walks and never turns; a pinch across the
// middle still zooms; while walking, the right thumb turns the view, and lifting the walking thumb doesn't stop it.
function both() {
  g.window = Object.assign(new EventTarget(), { innerWidth: W });
  g.document = Object.assign(new EventTarget(), { hidden: false });
  const surface = Object.assign(new EventTarget(), {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: 844 }), setPointerCapture: () => undefined,
  }) as unknown as HTMLElement;
  const orbit = createOrbit();
  let spun = 0, zoomed = 0;
  const walks: [number, number][] = [];
  const stick = attachStickInput(surface, () => ({ x: 0, z: 1 }), { walk: (dx, dz) => walks.push([dx, dz]) },
    { show: () => undefined, knob: () => undefined, hide: () => undefined }, () => 'left', () => true);
  attachCameraInput(surface, { orbit, zoomBy: (z) => { zoomed += z; }, resetView: () => undefined,
    spinBy: (r) => { spun += r; spinBy(orbit, r); }, tiltBy: (r) => tiltBy(orbit, r) }, () => true, { stick });
  let t = 0;
  const fire = (type: string, id: number, x: number, y: number): void => {
    t += 16;
    const e = new Event(type);
    for (const [k, v] of Object.entries({ pointerId: id, pointerType: 'touch', button: 0, clientX: x, clientY: y, timeStamp: t, shiftKey: false })) {
      Object.defineProperty(e, k, { value: v });
    }
    surface.dispatchEvent(e);
  };
  return { walks, fire, spun: () => spun, zoomed: () => zoomed };
}

describe('stick and camera together', () => {
  it('a lone left-half drag walks and never turns the view', () => {
    const r = both();
    r.fire('pointerdown', 1, 100, 600);
    for (let i = 1; i <= 10; i++) r.fire('pointermove', 1, 100 + 8 * i, 600 - 4 * i);
    r.fire('pointerup', 1, 180, 560);
    expect(r.spun()).toBe(0);
    expect(r.walks.length).toBeGreaterThan(1);
    expect(r.walks[r.walks.length - 1]).toEqual([0, 0]);
  });

  it('a pinch with one finger on each half zooms and does not walk', () => {
    const r = both();
    r.fire('pointerdown', 1, 150, 450); r.fire('pointerdown', 2, 240, 450);
    for (let i = 1; i <= 10; i++) { r.fire('pointermove', 1, 150 - 6 * i, 450); r.fire('pointermove', 2, 240 + 6 * i, 450); }
    r.fire('pointerup', 1, 90, 450); r.fire('pointerup', 2, 300, 450);
    expect(r.zoomed()).toBeGreaterThan(0);
    expect(r.walks).toEqual([]);
  });

  it('walking with the left thumb, the right thumb turns the view, also after the left lifts', () => {
    const r = both();
    r.fire('pointerdown', 1, 100, 600);
    for (let i = 1; i <= 4; i++) r.fire('pointermove', 1, 100, 600 - 10 * i); // walking now
    r.fire('pointerdown', 2, 300, 400);
    for (let i = 1; i <= 6; i++) r.fire('pointermove', 2, 300 - 10 * i, 400);
    const turned = r.spun();
    expect(Math.abs(turned)).toBeGreaterThan(0);
    r.fire('pointerup', 1, 100, 560);
    expect(r.walks[r.walks.length - 1]).toEqual([0, 0]);
    for (let i = 7; i <= 12; i++) r.fire('pointermove', 2, 300 - 10 * i, 400);
    expect(Math.abs(r.spun())).toBeGreaterThan(Math.abs(turned));
    expect(r.zoomed()).toBe(0);
  });
});
