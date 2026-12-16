// § walk: A* pathing, held-direction walking and determinism (systems/map.md step 2, D-060).
import { describe, expect, it } from 'vitest';
import { createGrid, tileOf, type Grid } from '../src/sim/grid';
import { canStep, findPath, lineWalkable, searchTiles, stepCost, walkSpeedOf, type MoveConfig } from '../src/sim/path';
import { command, createState, step, TICK_SECONDS, type Command } from '../src/sim/state';
import { loadMap } from '../src/world/maps';
import { keyDirection } from '../src/input/walk-input';
import movement from '../src/data/movement.json';

const MOVE = movement.walk as MoveConfig;
const SPEED = walkSpeedOf(MOVE); // m/s with the development boost (D-105)
const LEVEL = -100; // dry: no water anywhere on the test grids

/** A flat 2 m-tile grid; `raise` lifts corners (cx, cz) by 50 m, which blocks every tile touching them. */
function flat(w: number, h: number, raise: [number, number][] = []): Grid {
  const g = createGrid(w, h, 2);
  for (const [cx, cz] of raise) g.heights[cz * (w + 1) + cx] = 50;
  return g;
}

const routeCost = (g: Grid, tiles: number[]): number => tiles.slice(1).reduce((sum, t, i) => {
  const a = tiles[i];
  return sum + stepCost(g, MOVE, a % g.w, Math.floor(a / g.w), t % g.w, Math.floor(t / g.w));
}, 0);

const legal = (g: Grid, tiles: number[]): boolean => tiles.slice(1).every((t, i) => {
  const a = tiles[i];
  return canStep(g, MOVE, LEVEL, a % g.w, Math.floor(a / g.w), t % g.w, Math.floor(t / g.w));
});

describe('A* on the tile grid', () => {
  it('never routes off the map: a goal outside ends on the edge tile (Audit 20, B-016)', () => {
    const g = flat(10, 10);
    for (const [x, z] of [[40, 3], [-30, -30], [5, 99]]) {
      const p = findPath(g, MOVE, LEVEL, 1, 1, x, z);
      const end = p.points[p.points.length - 1];
      expect(end.x).toBeGreaterThan(g.x0); expect(end.x).toBeLessThan(g.x0 + g.w * g.tile);
      expect(end.z).toBeGreaterThan(g.z0); expect(end.z).toBeLessThan(g.z0 + g.h * g.tile);
    }
  });

  it('finds the known shortest route on flat ground, and smooths it to one straight line', () => {
    const g = flat(10, 10);
    const r = searchTiles(g, MOVE, LEVEL, 0, 0, 6, 2);
    expect(r.reached).toBe(true);
    expect(r.tiles.length).toBe(7);
    expect(routeCost(g, r.tiles)).toBeCloseTo((4 + 2 * Math.SQRT2) * 2, 6);
    const p = findPath(g, MOVE, LEVEL, -9, -9, 4.3, -4.1);
    expect(p.points).toEqual([{ x: 4.3, z: -4.1 }]);
  });

  it('goes around a wall', () => {
    const wall: [number, number][] = [];
    for (let cz = 0; cz <= 7; cz++) wall.push([5, cz]); // blocks tiles x 4–5, rows 0–7; rows 8–9 stay open
    const g = flat(10, 10, wall);
    const r = searchTiles(g, MOVE, LEVEL, 1, 1, 8, 1);
    expect(r.reached).toBe(true);
    expect(legal(g, r.tiles)).toBe(true);
    const across = r.tiles.filter((t) => t % 10 === 4 || t % 10 === 5);
    expect(across.length).toBeGreaterThan(0);
    expect(across.every((t) => Math.floor(t / 10) >= 8)).toBe(true);
    const p = findPath(g, MOVE, LEVEL, -7, -7, 7, -7);
    let x = -7, z = -7;
    for (const q of p.points) { expect(lineWalkable(g, MOVE, LEVEL, x, z, q.x, q.z)).toBe(true); x = q.x; z = q.z; }
  });

  it('never cuts a blocked corner', () => {
    // Corners (4,2) and (2,4) raised: tiles (3,2) and (2,3) are blocked, tiles (2,2) and (3,3) stay flat.
    const g = flat(8, 8, [[4, 2], [2, 4]]);
    expect(canStep(g, MOVE, LEVEL, 2, 2, 3, 3)).toBe(false);
    expect(canStep(g, MOVE, LEVEL, 3, 3, 4, 4)).toBe(true);
    const r = searchTiles(g, MOVE, LEVEL, 2, 2, 3, 3);
    expect(r.reached).toBe(true);
    expect(r.tiles.length).toBeGreaterThan(2); // the long way round, not the diagonal squeeze
    expect(legal(g, r.tiles)).toBe(true);
  });

  it('gives up within its cap and walks to the nearest reachable tile', () => {
    const ring: [number, number][] = [];
    for (let i = 100; i <= 110; i++) ring.push([i, 100], [i, 110], [100, i], [110, i]);
    const g = flat(128, 128, ring); // the goal sits inside a closed wall
    const r = findPath(g, MOVE, LEVEL, -120, -120, 82, 82);
    expect(r.reached).toBe(false);
    expect(r.expanded).toBeLessThanOrEqual(MOVE.searchCap);
    expect(r.points.length).toBeGreaterThan(0);
    const small = searchTiles(g, { ...MOVE, searchCap: 50 }, LEVEL, 0, 0, 127, 127);
    expect(small.expanded).toBe(50);
    expect(small.reached).toBe(false);
  });

  it('routes on the test map stay legal and within the cap', () => {
    const map = loadMap('test'), g = map.grid, level = map.recipe.waterLevel;
    let seed = 11;
    const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 20; i++) {
      const tx = map.spawn.x + (rnd() - 0.5) * 120, tz = map.spawn.z + (rnd() - 0.5) * 120;
      const p = findPath(g, MOVE, level, map.spawn.x, map.spawn.z, tx, tz);
      expect(p.expanded).toBeLessThanOrEqual(MOVE.searchCap);
      let x = map.spawn.x, z = map.spawn.z;
      for (const q of p.points) { expect(lineWalkable(g, MOVE, level, x, z, q.x, q.z)).toBe(true); x = q.x; z = q.z; }
    }
  });
});

describe('walking in the sim', () => {
  const map = loadMap('test');
  const world = { grid: map.grid, move: MOVE };
  const fresh = (): ReturnType<typeof createState> => {
    const s = createState(map.recipe.waterLevel, map.spawn);
    s.running = true;
    return s;
  };

  it('a moveTo arrives at the tapped point at walking speed', () => {
    const s = fresh(), p = s.players[0];
    const to = { x: map.spawn.x + 6, z: map.spawn.z + 4 };
    command(s, world, { type: 'moveTo', player: 'p1', ...to });
    expect(p.target).not.toBeNull();
    let ticks = 0;
    while (p.target && ticks < 200) {
      step(s, world);
      ticks++;
      expect(Math.hypot(p.x - p.prevX, p.z - p.prevZ)).toBeLessThanOrEqual(SPEED * TICK_SECONDS + 1e-9);
    }
    expect(Math.hypot(p.x - to.x, p.z - to.z)).toBeLessThan(1e-6);
    expect(ticks * TICK_SECONDS).toBeGreaterThanOrEqual(Math.hypot(6, 4) / SPEED - TICK_SECONDS);
  });

  it('walk moves in the held direction, faces it, and zero stops', () => {
    const g = flat(20, 20), s = createState(LEVEL, { x: 0, z: 0 });
    s.running = true;
    const w = { grid: g, move: MOVE };
    command(s, w, { type: 'walk', player: 'p1', dx: 1, dz: 0 });
    for (let i = 0; i < 10; i++) step(s, w);
    expect(s.players[0].x).toBeCloseTo(SPEED, 6); // one second
    expect(s.players[0].heading).toBeCloseTo(Math.PI / 2, 6);
    command(s, w, { type: 'walk', player: 'p1', dx: 0, dz: 0 });
    step(s, w);
    expect(s.players[0].x).toBeCloseTo(SPEED, 6);
    expect(s.players[0].moving).toBe(false);
  });

  it('walk stops at a wall and at the map edge', () => {
    const wall: [number, number][] = [];
    for (let cz = 0; cz <= 20; cz++) wall.push([14, cz]); // blocks tiles x 13–14 everywhere
    const g = flat(20, 20, wall), s = createState(LEVEL, { x: 0, z: 0 }), w = { grid: g, move: MOVE };
    s.running = true;
    command(s, w, { type: 'walk', player: 'p1', dx: 1, dz: 0 });
    for (let i = 0; i < 100; i++) step(s, w);
    expect(tileOf(g, s.players[0].x, 0).tx).toBe(12);
    command(s, w, { type: 'walk', player: 'p1', dx: -1, dz: 0 });
    for (let i = 0; i < 200; i++) step(s, w);
    expect(s.players[0].x).toBeGreaterThan(g.x0);
  });

  it('the same commands give the same positions (determinism)', () => {
    const script: [number, Command][] = [
      [0, { type: 'moveTo', player: 'p1', x: map.spawn.x + 20, z: map.spawn.z - 14 }],
      [30, { type: 'walk', player: 'p1', dx: 0.3, dz: 1 }],
      [55, { type: 'walk', player: 'p1', dx: 0, dz: 0 }],
      [60, { type: 'moveTo', player: 'p1', x: map.spawn.x - 30, z: map.spawn.z + 25 }],
      [70, { type: 'moveTo', player: 'nobody', x: 0, z: 0 }],
    ];
    const run = (): number[] => {
      const s = fresh(), trace: number[] = [];
      for (let t = 0; t < 150; t++) {
        for (const [at, c] of script) if (at === t) command(s, world, c);
        step(s, world);
        trace.push(s.players[0].x, s.players[0].z);
      }
      return trace;
    };
    const a = run();
    expect(run()).toEqual(a);
    expect(Math.hypot(a[298] - map.spawn.x, a[299] - map.spawn.z)).toBeGreaterThan(5);
  });

  it('commands do nothing on the title screen', () => {
    const s = createState(map.recipe.waterLevel, map.spawn);
    command(s, world, { type: 'walk', player: 'p1', dx: 1, dz: 0 });
    expect(s.players[0].dir).toEqual({ x: 0, z: 0 });
  });
});

describe('walking keys', () => {
  it('W walks away from the camera and D to its right', () => {
    const fwd = { x: -Math.sin(-0.75), z: -Math.cos(-0.75) };
    const w = keyDirection(['w'], fwd);
    expect(w.dx).toBeCloseTo(fwd.x);
    expect(w.dz).toBeCloseTo(fwd.z);
    const d = keyDirection(['d'], fwd);
    expect(d.dx * fwd.x + d.dz * fwd.z).toBeCloseTo(0); // at right angles to forward
    expect(fwd.x * d.dz - fwd.z * d.dx).toBeGreaterThan(0); // D is on the right, not the left
    expect(keyDirection(['w', 's'], fwd)).toEqual({ dx: 0, dz: 0 });
  });
});
