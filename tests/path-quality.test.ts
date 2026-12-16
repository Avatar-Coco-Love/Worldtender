// § path quality (Build 41, B-031, D-106): a tap ahead never sends the explorer backwards on a whim. A straight line
// is walked whenever it can be; a tap just over a ledge's edge stops below it instead of a long way round; a tap in a
// pond stops on the near bank, not the far one; a new tap mid-walk carries on forward. Plus the 2× walk speed and the
// dev speed slider (D-105).
import { describe, expect, it } from 'vitest';
import { createGrid, type Grid } from '../src/sim/grid';
import { findPath, lineWalkable, walkSpeedOf, type MoveConfig, type PathPoint } from '../src/sim/path';
import { command, createState, step, TICK_SECONDS } from '../src/sim/state';
import { WALK_BOOST } from '../src/sim/dev';
import { loadMap } from '../src/world/maps';
import movement from '../src/data/movement.json';

const MOVE = movement.walk as MoveConfig;

/** Metres walked along a route from (x, z). */
function routeLength(x: number, z: number, pts: PathPoint[]): number {
  let d = 0;
  for (const q of pts) { d += Math.hypot(q.x - x, q.z - z); x = q.x; z = q.z; }
  return d;
}

/** How far the first leg goes along a heading (radians, 0 = +z): below zero is a step backwards. */
const along = (x: number, z: number, h: number, p: PathPoint): number => (p.x - x) * Math.sin(h) + (p.z - z) * Math.cos(h);

/** A 30 × 30 grid of 2 m tiles (x0 = z0 = -30), flat at 0, with a 3 m shelf for corners cx ≥ 10: tile column 9 is
 * the cliff (too steep from either side). Rows from corner 22 on have a ramp up to the shelf from x = -22 (corner 4),
 * the only way up, behind an explorer at x ≈ -13 walking +x. */
function shelf(): Grid {
  const g = createGrid(30, 30, 2);
  for (let cz = 0; cz <= 30; cz++) for (let cx = 0; cx <= 30; cx++) {
    const ramp = cz >= 22 ? Math.max(0, Math.min(3, (cx - 4) * 0.5)) : 0;
    g.heights[cz * 31 + cx] = cx >= 10 ? 3 : ramp;
  }
  return g;
}

describe('taps ahead go ahead (B-031)', () => {
  it('a tap just over a ledge on the test map stops below it, straight ahead, not back round the long way', () => {
    // Found by sampling mid-walk taps: walking west, the tap lands 0.1 m into a tile up a 2.5 m step; the old route
    // went back east to climb round to that exact tile.
    const map = loadMap('test'), g = map.grid, lvl = map.recipe.waterLevel;
    const x = -24.01, z = -17, h = -Math.PI / 2, to = { x: -29.5, z: -18.1 };
    const r = findPath(g, MOVE, lvl, x, z, to.x, to.z);
    expect(along(x, z, h, r.points[0])).toBeGreaterThan(0);
    expect(routeLength(x, z, r.points)).toBeLessThan(Math.hypot(to.x - x, to.z - z) + 1);
    const end = r.points[r.points.length - 1];
    expect(Math.hypot(end.x - to.x, end.z - to.z)).toBeLessThan(1);
  });

  it('a tap 0.3 m over a cliff edge stops at the foot; a tap well up on the shelf still walks there by the ramp', () => {
    const g = shelf(), x = -13, z = -20, h = Math.PI / 2;
    const r = findPath(g, MOVE, -100, x, z, -11.7, -20); // tile 9 starts at x = -12
    expect(r.points.length).toBe(1);
    expect(along(x, z, h, r.points[0])).toBeGreaterThan(0);
    expect(Math.hypot(r.points[0].x + 11.7, r.points[0].z + 20)).toBeLessThan(1);
    const up = findPath(g, MOVE, -100, x, z, -6, -20); // the shelf top, 6 m in
    expect(up.reached).toBe(true);
    expect(up.points.some((p) => p.z > 11)).toBe(true); // by the ramp rows (z from 12 m)
  });

  it('a tap in a pond stops on the near bank, not round on the far one', () => {
    // Water 3 m deep over corners cx 10–16 in rows up to corner 30 (tile columns 9–16 too deep); the way round is
    // past row 30. The tap is 1 m from the far bank and 13 m from the near one.
    const g = createGrid(30, 40, 2);
    for (let cz = 0; cz <= 30; cz++) for (let cx = 10; cx <= 16; cx++) g.heights[cz * 31 + cx] = -3;
    const x = -20, z = -20, r = findPath(g, MOVE, 0, x, z, -3.1, -20);
    expect(r.reached).toBe(false);
    const end = r.points[r.points.length - 1];
    expect(end.x).toBeLessThan(-12); // the near bank (tile 8 ends at x = -12)
    expect(routeLength(x, z, r.points)).toBeLessThan(10);
  });

  it('on the test map, every tap a straight line can walk is one straight leg', () => {
    const map = loadMap('test'), g = map.grid, lvl = map.recipe.waterLevel;
    let seed = 7, checked = 0;
    const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 2000; i++) {
      const x = map.spawn.x + (rnd() - 0.5) * 60, z = map.spawn.z + (rnd() - 0.5) * 60, a = rnd() * 2 * Math.PI, d = 1 + rnd() * 10;
      const tx = x + Math.sin(a) * d, tz = z + Math.cos(a) * d;
      if (!lineWalkable(g, MOVE, lvl, x, z, tx, tz)) continue;
      checked++;
      const r = findPath(g, MOVE, lvl, x, z, tx, tz);
      expect(r.points).toEqual([{ x: tx, z: tz }]);
    }
    expect(checked).toBeGreaterThan(500);
  });

  it('a new tap ahead mid-walk carries straight on: no backwards step, no turn', () => {
    const g = createGrid(40, 40, 2), s = createState(-100, { x: -30, z: -10.3 }), w = { grid: g, move: MOVE };
    s.running = true;
    const p = s.players[0];
    command(s, w, { type: 'moveTo', player: 'p1', x: 30, z: -10.3 });
    for (let i = 0; i < 7; i++) step(s, w); // mid-tile, past a tile centre
    for (const ahead of [0.6, 2.5, 9]) {
      const x0 = p.x;
      command(s, w, { type: 'moveTo', player: 'p1', x: p.x + ahead, z: p.z + 0.4 });
      expect(p.path).toHaveLength(1);
      step(s, w);
      expect(p.x).toBeGreaterThan(x0);
      expect(Math.abs(p.heading - Math.PI / 2)).toBeLessThan(0.7);
    }
  });

  it('a build site reached only the long way round is still walked to (no stopping short of a site)', () => {
    const g = shelf();
    const r = findPath(g, { ...MOVE, stopShort: 1e6 }, -100, -13, -20, -6, -20);
    expect(r.points.some((p) => p.z > 11)).toBe(true);
  });
});

describe('walking speed (D-105)', () => {
  it('walks at 2× the design speed while in development', () => {
    expect(MOVE.speedBoost).toBe(2);
    expect(walkSpeedOf(MOVE)).toBeCloseTo(MOVE.walkSpeed * 2, 9);
  });

  it('the dev slider command sets this player\'s multiplier, held in range; bad numbers change nothing', () => {
    const g = createGrid(40, 40, 2), s = createState(-100, { x: -30, z: 0 }), w = { grid: g, move: MOVE };
    s.running = true;
    const p = s.players[0];
    command(s, w, { type: 'setWalkBoost', player: 'p1', boost: 3 });
    expect(p.boost).toBe(3);
    expect(s.devUsed).toBe(true);
    command(s, w, { type: 'walk', player: 'p1', dx: 1, dz: 0 });
    step(s, w);
    expect(p.x + 30).toBeCloseTo(MOVE.walkSpeed * 3 * TICK_SECONDS, 9);
    command(s, w, { type: 'setWalkBoost', player: 'p1', boost: 99 });
    expect(p.boost).toBe(WALK_BOOST.max);
    command(s, w, { type: 'setWalkBoost', player: 'p1', boost: Number.NaN });
    expect(p.boost).toBe(WALK_BOOST.max);
  });
});
