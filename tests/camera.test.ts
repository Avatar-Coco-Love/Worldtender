// § camera: spin, tilt and reset (D-038, systems/map.md step 3): the two-finger gesture classifier on recorded touch
// tracks, the tilt clamp, the reset ease and the spin direction, headless.
import { describe, expect, it } from 'vitest';
import {
  CAMERA, clampTilt, createOrbit, easeOrbit, elevationFor, groundLift, poseFor, spinBy, startReset, tiltBy, wrapAngle, type Pose,
} from '../src/render/camera-rig';
import { GestureTracker, classify, type Two } from '../src/input/camera-gesture';
import { loadMap } from '../src/world/maps';
import { groundAt } from '../src/sim/grid';
import { standable } from '../src/sim/path';
import movement from '../src/data/movement.json';

const RAD = Math.PI / 180;
const PHONE = 390 / 844;
/** The camera's angle above the ground seen from the focus (all these poses focus on the origin). */
const elev = (p: Pose): number => Math.atan2(p.position[1], Math.hypot(p.position[0], p.position[2])) / RAD;
const lerpBase = (z: number): number => {
  const k = z * z * (3 - 2 * z); // the rig's smoothstep swing
  return CAMERA.far.elevation + (CAMERA.near.elevation - CAMERA.far.elevation) * k;
};

// § recorded tracks: two fingers, 30 frames each, with a little hand jitter like a real phone's touch stream.
const jitter = (i: number, k: number): number => Math.sin(i * 1.7 + k) * 1.2;
function track(fn: (t: number) => Two, frames = 30): Two[] {
  return Array.from({ length: frames + 1 }, (_, i) => {
    const p = fn(i / frames);
    return { ax: p.ax + jitter(i, 0), ay: p.ay + jitter(i, 1), bx: p.bx + jitter(i, 2), by: p.by + jitter(i, 3) };
  });
}
/** Fingers 160 px apart around (195, 420), turned by `deg`, spread by `grow` px, both moved down by `down` px. */
const hands = (deg: number, grow: number, down: number): Two => {
  const a = deg * RAD, r = 80 + grow / 2;
  const c = { x: 195, y: 420 + down };
  return { ax: c.x - Math.cos(a) * r, ay: c.y - Math.sin(a) * r, bx: c.x + Math.cos(a) * r, by: c.y + Math.sin(a) * r };
};
const TWIST = track((t) => hands(70 * t, 8 * t, 3 * t)); // a twist with a little accidental spread and drift
const PINCH = track((t) => hands(3 * t, 140 * t, 0));
const TILT = track((t) => hands(2 * t, 4 * t, -120 * t)); // both fingers drag up
const play = (frames: Two[]) => {
  const g = new GestureTracker(frames[0]);
  const kinds = new Set<string>();
  let zoom = 0, turn = 0, dy = 0;
  for (const f of frames.slice(1)) {
    const s = g.move(f);
    if (s.kind) kinds.add(s.kind);
    zoom += s.zoom; turn += s.turn; dy += s.dy;
  }
  return { kinds: [...kinds], zoom, turn, dy };
};

describe('two-finger gesture classifier', () => {
  it('waits until the motion passes ~12 px or 6° before deciding', () => {
    expect(classify(hands(0, 0, 0), hands(4, 5, 0))).toBeNull();
    expect(classify(hands(0, 0, 0), hands(0, 0, -8))).toBeNull();
    expect(classify(hands(0, 0, 0), hands(7, 0, 0))).toBe('twist');
    expect(classify(hands(0, 0, 0), hands(0, 14, 0))).toBe('pinch');
    expect(classify(hands(0, 0, 0), hands(0, 0, -14))).toBe('tilt');
  });

  it('a recorded twist spins only, and keeps all of its turn', () => {
    const r = play(TWIST);
    expect(r.kinds).toEqual(['twist']);
    expect(r.zoom).toBe(0);
    expect(r.dy).toBe(0);
    expect(r.turn / RAD).toBeGreaterThan(65);
    expect(r.turn / RAD).toBeLessThan(75);
  });

  it('a recorded pinch zooms only; a recorded drag up tilts only', () => {
    const p = play(PINCH);
    expect(p.kinds).toEqual(['pinch']);
    expect(p.turn).toBe(0);
    expect(p.zoom).toBeGreaterThan(0.85); // 160 → 300 px is almost a doubling (log2 0.91)
    const t = play(TILT);
    expect(t.kinds).toEqual(['tilt']);
    expect(t.zoom).toBe(0);
    expect(t.dy).toBeLessThan(-110);
  });

  it('fingers moving apart vertically is a pinch, not a tilt (they do not move together)', () => {
    const apart = track((t) => ({ ax: 195, ay: 340 - 40 * t, bx: 195, by: 500 + 40 * t }));
    expect(play(apart).kinds).toEqual(['pinch']);
  });
});

describe('spin, tilt and reset', () => {
  it('tilt reaches from 15° (near the horizon) to 85° (nearly straight down) at the overview', () => {
    expect(clampTilt(0) / RAD).toBeCloseTo(15, 6);
    expect(clampTilt(2) / RAD).toBeCloseTo(85, 6);
    const o = createOrbit();
    tiltBy(o, 1);
    expect(o.tilt / RAD).toBeCloseTo(85, 6);
    tiltBy(o, -3);
    expect(o.tilt / RAD).toBeCloseTo(15, 6);
    expect(elev(poseFor(0, PHONE, [0, 0, 0], { azimuth: 0, tilt: 99 }))).toBeCloseTo(85, 4);
    expect(elev(poseFor(0, PHONE, [0, 0, 0], { azimuth: 0, tilt: 15 * RAD }))).toBeCloseTo(15, 4);
  });

  // Build 42 (D-107): before it the close view ignored tilt (always ~13°); this failed on the old code.
  it('tilt works in the close view too: up to nearly straight down, never below its own low angle', () => {
    const close = elev(poseFor(1, PHONE, [0, 0, 0]));
    expect(close).toBeCloseTo(CAMERA.near.elevation / RAD, 4); // the default tilt keeps the default close view
    expect(elev(poseFor(1, PHONE, [0, 0, 0], { azimuth: 0, tilt: 85 * RAD }))).toBeCloseTo(85, 4);
    expect(elev(poseFor(1, PHONE, [0, 0, 0], { azimuth: 0, tilt: 60 * RAD }))).toBeGreaterThan(close + 20);
    expect(elev(poseFor(1, PHONE, [0, 0, 0], { azimuth: 0, tilt: 15 * RAD }))).toBeCloseTo(close, 4);
    // Between the ends a steeper tilt always looks more steeply down, at every zoom.
    for (const z of [0, 0.3, 0.6, 1]) {
      let prev = -1;
      for (let d = 15; d <= 85; d += 5) {
        const e = elevationFor(d * RAD, lerpBase(z)) / RAD;
        expect(e).toBeGreaterThanOrEqual(prev);
        prev = e;
      }
    }
  });

  it('spin goes all the way round and stays a tidy angle', () => {
    const o = createOrbit();
    for (let i = 0; i < 36; i++) spinBy(o, 20 * RAD);
    expect(wrapAngle(o.azimuth - CAMERA.azimuth)).toBeCloseTo(0, 6);
    expect(Math.abs(o.azimuth)).toBeLessThanOrEqual(Math.PI);
  });

  it('a positive spin turns the picture clockwise (with the fingers)', () => {
    // Screen position of a ground point: camera right and up axes from the pose.
    const screen = (p: Pose, x: number, z: number): [number, number] => {
      const f = [p.lookAt[0] - p.position[0], p.lookAt[1] - p.position[1], p.lookAt[2] - p.position[2]];
      const r = [-f[2], 0, f[0]]; // forward × up
      const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      const d = [x - p.position[0], -p.position[1], z - p.position[2]];
      const dot = (a: number[]): number => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
      return [dot(r), -dot(u)]; // y down, like the screen
    };
    const o = createOrbit();
    const before = screen(poseFor(0, PHONE, [0, 0, 0], o), 6, 0);
    spinBy(o, 10 * RAD);
    const after = screen(poseFor(0, PHONE, [0, 0, 0], o), 6, 0);
    const cross = before[0] * after[1] - before[1] * after[0]; // > 0: clockwise on a y-down screen
    expect(cross).toBeGreaterThan(0);
  });

  it('reset eases back the short way round in 0.4 s', () => {
    const o = createOrbit();
    spinBy(o, 170 * RAD);
    tiltBy(o, 15 * RAD);
    startReset(o);
    easeOrbit(o, 0.2);
    expect(o.reset).not.toBeNull();
    const mid = wrapAngle(o.azimuth - CAMERA.azimuth) / RAD;
    expect(mid).toBeGreaterThan(0); // came back through +170° → 0, not the long way round
    expect(mid).toBeLessThan(170);
    easeOrbit(o, 0.21);
    expect(o.reset).toBeNull();
    expect(o.azimuth).toBeCloseTo(CAMERA.azimuth, 9);
    expect(o.tilt).toBeCloseTo(CAMERA.far.elevation, 9);
    startReset(o);
    spinBy(o, RAD); // a new spin cancels a running reset
    expect(o.reset).toBeNull();
  });
});

// § ground clearance (Audit 20, B-014): spun to any side and zoomed in, the camera never sits in a hill. Before the
// fix 18 % of these poses had the camera within 0.3 m of or under the ground (worst 19 m under).
describe('camera ground clearance', () => {
  const m = loadMap('test'), g = m.grid;
  const ground = (x: number, z: number): number => groundAt(g, x, z);
  it('keeps the close view above the ground at every spin on the test map', () => {
    let poses = 0, under = 0, unclear = 0;
    for (let tz = 4; tz < g.h - 4; tz += 6) for (let tx = 4; tx < g.w - 4; tx += 6) {
      if (!standable(g, movement.walk, m.recipe.waterLevel, tx, tz)) continue;
      const x = g.x0 + (tx + 0.5) * g.tile, z = g.z0 + (tz + 0.5) * g.tile;
      for (let a = 0; a < 12; a++) for (const zoom of [1, 0.85, 0.7]) {
        const p = poseFor(zoom, PHONE, [x, ground(x, z) + 1, z], { azimuth: (a / 12) * 2 * Math.PI, tilt: CAMERA.far.elevation });
        poses++;
        if (p.position[1] < ground(p.position[0], p.position[2]) + 0.3) unclear++;
        const y = p.position[1] + groundLift(p, ground);
        if (y < ground(p.position[0], p.position[2]) + CAMERA.ground.clear - 1e-6) under++;
      }
    }
    expect(poses).toBeGreaterThan(1000);
    expect(unclear).toBeGreaterThan(0); // the map does have hills that catch an unlifted camera
    expect(under).toBe(0);
  });
  it('does not lift the overview or a view over flat ground', () => {
    const flat = (): number => 0;
    expect(groundLift(poseFor(1, PHONE, [0, 1, 0]), flat)).toBe(0);
    const x = m.spawn.x, z = m.spawn.z;
    expect(groundLift(poseFor(0, PHONE, [x, ground(x, z) + 1, z]), ground)).toBe(0);
  });
});
