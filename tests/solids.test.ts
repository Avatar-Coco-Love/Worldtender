// § solids (Build 52, D-123, B-045, B-046): the explorer has a body (`bodyRadius`) that stays clear of walls as drawn
// and of the furniture and crates inside rooms, slides along them, still fits through a doorway; routes go round
// solids, a tap inside one ends beside it; every room of a Random base stays reachable (50 seeds).
import { describe, expect, it } from 'vitest';
import { tileCentre, tileOf } from '../src/sim/grid';
import { findPath, tilePoint, type MoveConfig } from '../src/sim/path';
import { makeNodes, type GatherConfig } from '../src/sim/gather';
import { levelOf, siteProblem, type BuildConfig, type Building } from '../src/sim/build';
import { jointsOf, openingsOf, SIDES } from '../src/sim/modules';
import { depthAt, shapeDistance } from '../src/sim/solids';
import type { PrefabRecipe } from '../src/sim/prefab';
import { command, createState, step, TICK_SECONDS, type GameState, type World } from '../src/sim/state';
import { loadMap } from '../src/world/maps';
import { placeNodes } from '../src/world/nodes';
import movement from '../src/data/movement.json';
import resources from '../src/data/resources.json';
import blueprints from '../src/data/blueprints.json';
import prefabs from '../src/data/prefabs.json';

const GATHER: GatherConfig = { nodes: resources.nodes, pack: resources.pack, reach: resources.reach, standOff: resources.standOff };
const BUILD = { ...blueprints, packCapacity: resources.pack.capacity } as unknown as BuildConfig;
const MOVE = movement.walk as MoveConfig;
const R = MOVE.bodyRadius!, W = blueprints.walls;
const map = loadMap('test');
const g = map.grid;

function fresh(seed = map.recipe.seed): { state: GameState; world: World } {
  g.blocked.fill(0); g.walls.fill(0); g.upper.floor.fill(0); g.upper.walls.fill(0); // the test map is shared
  const state = createState(map.recipe.waterLevel, map.spawn, makeNodes(placeNodes(map), GATHER));
  state.running = true;
  state.freeBuild = true;
  return { state, world: { grid: g, move: MOVE, gather: GATHER, build: BUILD, spawn: map.spawn, prefab: prefabs as unknown as PrefabRecipe, seed } };
}

/** A finished `type` room (rot 0) near the spawn, room for a 3-tile strip in front; optional room on top. */
function room(type: string, up?: string): { state: GameState; world: World; b: Building; cx: number; cz: number; edge: { x0: number; z0: number } } {
  const { state, world } = fresh(), s = tileOf(g, map.spawn.x, map.spawn.z);
  for (let r = 3; r < 30; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const tx = s.tx + dx, tz = s.tz + dz;
    if (siteProblem(state, g, BUILD, map.spawn, 'shelter', tx, tz, 0) || siteProblem(state, g, BUILD, map.spawn, 'shelter', tx, tz + 3, 0)) continue;
    command(state, world, { type: 'placeAt', player: 'p1', blueprint: type, tx, tz, rot: 0 });
    if (up) command(state, world, { type: 'placeAt', player: 'p1', blueprint: up, tx, tz, rot: 0, level: 1 });
    const c = tileCentre(g, tx + 1, tz + 1);
    return { state, world, b: state.buildings[0], cx: c.x, cz: c.z, edge: { x0: g.x0 + tx * g.tile, z0: g.z0 + tz * g.tile } };
  }
  throw new Error('no free site');
}

/** Hold a direction for `seconds`; returns the most the body sank into a solid on any tick. */
function hold(state: GameState, world: World, dx: number, dz: number, seconds: number, each?: () => void): number {
  const p = state.players[0];
  let worst = 0;
  command(state, world, { type: 'walk', player: 'p1', dx, dz });
  for (let i = 0; i < seconds / TICK_SECONDS; i++) { step(state, world); worst = Math.max(worst, depthAt(g, p.level, p.x, p.z, R)); each?.(); }
  command(state, world, { type: 'walk', player: 'p1', dx: 0, dz: 0 });
  return worst;
}
/** Follow a tap route to its end; returns the most the body sank into a solid on any tick. */
function follow(state: GameState, world: World, max = 60): number {
  const p = state.players[0];
  let worst = 0;
  for (let i = 0; i < max / TICK_SECONDS && (p.path.length || p.climb); i++) { step(state, world); worst = Math.max(worst, depthAt(g, p.level, p.x, p.z, R)); }
  return worst;
}
const put = (state: GameState, x: number, z: number, level = 0): void => {
  const p = state.players[0];
  Object.assign(p, { x, z, prevX: x, prevZ: z, level, path: [], target: null, climb: null });
};

describe('the body against walls (B-045)', () => {
  it('stays a body radius clear of the drawn wall and slides along it without sticking', () => {
    const { state, world, cx, cz, edge } = room('shelter'), p = state.players[0];
    put(state, cx, cz);
    expect(hold(state, world, 0, -1, 3)).toBeLessThan(1e-6);
    const clear = W.margin + W.thick + R; // the back wall's inner face is margin + thick in from the edge
    expect(p.z - edge.z0).toBeGreaterThanOrEqual(clear - 1e-6);
    expect(p.z - edge.z0).toBeLessThan(clear + 0.05); // and it walked right up to it
    const x0 = p.x;
    let stuck = 0, lastX = p.x;
    hold(state, world, 0.6, -0.8, 1, () => { if (p.x - lastX < 1e-3 && p.x < edge.x0 + 6 - clear - 0.05) stuck++; lastX = p.x; });
    expect(p.x - x0).toBeGreaterThan(0.8); // slid along the wall
    expect(stuck).toBe(0);
    expect(p.z - edge.z0).toBeGreaterThanOrEqual(clear - 1e-6);
  });

  it('still walks out through a doorway, a little off its middle, and back in by a tap', () => {
    const { state, world, cx, cz, edge } = room('shelter'), p = state.players[0];
    put(state, cx + 0.25, cz);
    expect(hold(state, world, 0, 1, 2.5)).toBeLessThan(1e-6);
    expect(p.z).toBeGreaterThan(edge.z0 + 6 + 0.5); // outside, past the door
    command(state, world, { type: 'moveTo', player: 'p1', x: cx, z: cz - 1.5 });
    expect(follow(state, world)).toBeLessThan(1e-6);
    expect(Math.hypot(p.x - cx, p.z - (cz - 1.5))).toBeLessThan(0.01);
  });
});

describe('solid furniture (B-046)', () => {
  it('walking into a storage crate or box stops at it', () => {
    const { state, world, b, cx, cz } = room('storage'), p = state.players[0];
    b.store = { stone: 120 }; // a full room: every crate shows
    put(state, cx, cz - 1.48);
    expect(hold(state, world, 1, 0, 2)).toBeLessThan(1e-6);
    const C = blueprints.blueprints.storage.crates, crate = C.at[2][0] - C.size / 2 - C.pad; // the crate's near face (with its margin)
    expect(p.x - cx).toBeCloseTo(crate - R, 2);
    put(state, cx, cz - 1.45);
    expect(hold(state, world, -1, 0, 2)).toBeLessThan(1e-6);
    expect(p.x - cx).toBeCloseTo(-2.2 + 0.45 + R, 2); // the box's near face
  });

  it('an empty storage room has no crates in the way', () => {
    const { state, world, cx, cz } = room('storage'), p = state.players[0];
    put(state, cx, cz - 1.48);
    hold(state, world, 1, 0, 2);
    expect(p.x - cx).toBeGreaterThan(2.7 - R - 0.01); // up to the far wall
  });

  it('a tap route goes round the power unit\'s drum, never through it', () => {
    const { state, world, cx, cz } = room('power'), p = state.players[0];
    put(state, cx - 2.2, cz + 0.3);
    const to = { x: cx + 0.3, z: cz - 2.2 };
    command(state, world, { type: 'moveTo', player: 'p1', x: to.x, z: to.z });
    expect(follow(state, world)).toBeLessThan(1e-6);
    expect(Math.hypot(p.x - to.x, p.z - to.z)).toBeLessThan(0.01);
  });

  it('a tap inside a crate walks to the nearest clear spot beside it', () => {
    const { state, world, b, cx, cz } = room('storage'), p = state.players[0];
    b.store = { stone: 120 };
    put(state, cx, cz);
    step(state, world); // the crates show
    const at = { x: cx + 1.5, z: cz - 1.48 };
    command(state, world, { type: 'moveTo', player: 'p1', x: at.x, z: at.z });
    expect(follow(state, world)).toBeLessThan(1e-6);
    expect(depthAt(g, 0, p.x, p.z, R)).toBeLessThan(1e-6);
    expect(Math.hypot(p.x - at.x, p.z - at.z)).toBeLessThan(1.3);
  });

  it('upstairs too: crates in an upper storage room stop the body', () => {
    const { state, world, cx, cz } = room('shelter', 'storage'), p = state.players[0], up = state.buildings[1];
    up.store = { stone: 120 };
    put(state, cx, cz - 1.48, 1);
    expect(hold(state, world, 1, 0, 2)).toBeLessThan(1e-6);
    expect(p.level).toBe(1);
    expect(p.x - cx).toBeCloseTo(1.5 - 0.36 - blueprints.blueprints.storage.crates.pad - R, 2);
  });

  it('a ladder tile is kept clear: furniture over it is left out, so the climb is reached', () => {
    const { state, world, cx, cz, b } = room('storage', 'shelter'), p = state.players[0];
    const t = tileOf(g, cx, cz);
    command(state, world, { type: 'placeLadder', player: 'p1', id: b.id, tx: t.tx - 1, tz: t.tz - 1 }); // the corner of two boxes
    expect(b.ladder).toBeTruthy();
    const box = g.solids!.shapes.filter((s) => shapeDistance(s, cx - 2.2, cz - 1.45).d < 0);
    expect(box).toEqual([]);
    put(state, cx, cz);
    const up = tileCentre(g, t.tx + 1, t.tz + 1);
    command(state, world, { type: 'moveTo', player: 'p1', x: up.x, z: up.z, level: 1 });
    follow(state, world);
    expect(p.level).toBe(1);
  });
});

describe('Random base stays walkable (50 seeds)', () => {
  it('every room of every base is reached from an outer door by a walk that never sinks into a solid', () => {
    const bad: string[] = [];
    let bases = 0, slope = 0;
    for (let seed = 1; seed <= 50; seed++) {
      const { state, world } = fresh(seed);
      state.freeBuild = false;
      state.running = false;
      command(state, world, { type: 'startFree', player: 'p1' });
      state.running = true;
      command(state, world, { type: 'randomBase', player: 'p1' });
      const base = state.buildings;
      if (!base.length) continue;
      bases++;
      for (const b of base) if (b.store === undefined && BUILD.blueprints[b.type].holds) b.store = { stone: 120 }; // all crates out
      step(state, world);
      const joints = jointsOf(BUILD, base);
      const door = base.flatMap((b) => openingsOf(BUILD, b).filter((o) => b.doors.includes(o.index) && !joints.get(b.id)?.has(o.index)))[0];
      if (!door) { bad.push(`seed ${seed}: no outer door`); continue; }
      const start = tilePoint(g, MOVE, 0, door.tx + SIDES[door.side][0], door.tz + SIDES[door.side][1]);
      const targets = base.map((b) => {
        const f = BUILD.blueprints[b.type].size, odd = b.rot % 2 === 1, w = odd ? f[1] : f[0], d = odd ? f[0] : f[1];
        return { name: `${b.type}#${b.id}@${levelOf(b)}`, ...tilePoint(g, MOVE, levelOf(b), b.tx + Math.floor(w / 2), b.tz + Math.floor(d / 2)), level: levelOf(b) };
      });
      const lad = base.find((b) => b.ladder);
      if (lad) targets.push({ name: 'ladder', ...tileCentre(g, lad.ladder!.tx, lad.ladder!.tz), level: 0 });
      for (const t of targets) {
        // the body must not lose a room a point walker reaches; and since B-047 (joined rooms on a slope: the terrain
        // rise between their tiles over maxStep blocked their flat floors) the point reaches every room
        const solids = g.solids;
        g.solids = undefined;
        const point = findPath(g, { ...MOVE, bodyRadius: 0 }, state.water.level, start.x, start.z, t.x, t.z, 0, t.level).reached;
        g.solids = solids;
        if (!point) { slope++; continue; }
        put(state, start.x, start.z);
        command(state, world, { type: 'moveTo', player: 'p1', x: t.x, z: t.z, level: t.level });
        const p = state.players[0], sank = follow(state, world);
        if (sank > 1e-6 || p.level !== t.level || Math.hypot(p.x - t.x, p.z - t.z) > 0.05) bad.push(`seed ${seed}: ${t.name} sank ${sank.toFixed(3)} at ${p.level} (${p.x.toFixed(2)}, ${p.z.toFixed(2)})`);
      }
    }
    expect(bases).toBeGreaterThan(40);
    expect(slope).toBe(0); // B-047
    for (const l of bad) console.log(l);
    expect(bad.length).toBe(0);
  }, 60_000);
});
