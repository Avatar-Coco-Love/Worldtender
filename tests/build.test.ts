// § build (M3 step 2, systems/build-mode.md): site checks, paying from the pack, building over time (pausing when
// the explorer walks off), footprints blocking walking, moving, taking down with a refund, and the dev commands.
import { describe, expect, it } from 'vitest';
import { tileOf } from '../src/sim/grid';
import { findPath, standable, type MoveConfig } from '../src/sim/path';
import { makeNodes, packCount, type GatherConfig } from '../src/sim/gather';
import { buildingWorkedBy, cornerFor, footprint, pieceSupport, siteProblem, type BuildConfig } from '../src/sim/build';
import { command, createState, step, TICK_SECONDS, type GameState, type World } from '../src/sim/state';
import { loadMap } from '../src/world/maps';
import { placeNodes } from '../src/world/nodes';
import movement from '../src/data/movement.json';
import resources from '../src/data/resources.json';
import blueprints from '../src/data/blueprints.json';

const GATHER: GatherConfig = { nodes: resources.nodes, pack: resources.pack, reach: resources.reach, standOff: resources.standOff };
const BUILD = { ...blueprints, packCapacity: resources.pack.capacity } as unknown as BuildConfig;
const MOVE = movement.walk as MoveConfig;
const map = loadMap('test');

function setup(): { state: GameState; world: World } {
  map.grid.blocked.fill(0); // the test map is shared between tests
  map.grid.walls.fill(0);
  const state = createState(map.recipe.waterLevel, map.spawn, makeNodes(placeNodes(map), GATHER));
  state.running = true;
  return { state, world: { grid: map.grid, move: MOVE, gather: GATHER, build: BUILD, spawn: map.spawn } };
}
const run = (state: GameState, world: World, s: number): void => { for (let i = 0; i < Math.ceil(s / TICK_SECONDS); i++) step(state, world); };
const me = (s: GameState) => s.players[0];
const full = (s: GameState): void => { me(s).pack = { stone: 14, metal: 10, fibre: 6 }; };

/** Valid site corners that need no support legs (Build 46; legs are tested in slopes.test.ts), nearest the spawn first
 * (centred on a tile within `r` tiles). */
function sites(state: GameState, type = 'shelter', r = 12): { tx: number; tz: number }[] {
  const s = tileOf(map.grid, map.spawn.x, map.spawn.z), out: { tx: number; tz: number; d: number }[] = [];
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const c = cornerFor(BUILD.blueprints[type], 0, s.tx + dx, s.tz + dz);
    if (!siteProblem(state, map.grid, BUILD, map.spawn, type, c.tx, c.tz, 0) && !pieceSupport(map.grid, BUILD, type, c.tx, c.tz, 0)?.legs.length)
      out.push({ ...c, d: Math.hypot(dx, dz) });
  }
  return out.sort((a, b) => a.d - b.d);
}
const place = (state: GameState, world: World, at: { tx: number; tz: number }, blueprint = 'shelter'): void =>
  command(state, world, { type: 'placeAt', player: 'p1', blueprint, tx: at.tx, tz: at.tz, rot: 0 });

describe('blueprints', () => {
  it('three starter rooms, 3×3 tiles, costs from the pack kinds; together one full pack; then a corridor and the door', () => {
    expect(Object.keys(BUILD.blueprints)).toEqual(['shelter', 'storage', 'power', 'corridor', 'door', 'ladder', 'window', 'beacon', 'tap']);
    expect(BUILD.blueprints.corridor.size).toEqual([1, 3]);
    expect(BUILD.blueprints.door.part).toBe(true);
    let total = 0;
    for (const bp of [BUILD.blueprints.shelter, BUILD.blueprints.storage, BUILD.blueprints.power]) {
      expect(bp.size).toEqual([3, 3]);
      for (const [k, n] of Object.entries(bp.cost)) { expect(GATHER.nodes[k], k).toBeDefined(); total += n; }
    }
    expect(total).toBe(resources.pack.capacity);
  });
});

describe('site checks', () => {
  it('refuses the spawn, water, steep ground, nodes and other buildings', () => {
    const { state, world } = setup();
    const s = tileOf(map.grid, map.spawn.x, map.spawn.z);
    const c = cornerFor(BUILD.blueprints.shelter, 0, s.tx, s.tz);
    expect(siteProblem(state, map.grid, BUILD, map.spawn, 'shelter', c.tx, c.tz, 0)).not.toBe('');
    expect(siteProblem(state, map.grid, BUILD, null, 'shelter', -1, 0, 0)).toBe('outside');
    expect(siteProblem(state, map.grid, BUILD, null, 'nope', 10, 10, 0)).toBe('unknown');
    const ok = sites(state)[0];
    state.nodes.push({ id: 999, type: 'stone', x: map.grid.x0 + (ok.tx + 1.5) * 2, z: map.grid.z0 + (ok.tz + 1.5) * 2, amount: 1, max: 1, regrow: 0 });
    expect(siteProblem(state, map.grid, BUILD, null, 'shelter', ok.tx, ok.tz, 0)).toBe('inTheWay');
    state.nodes.pop();
    const keep = { x: me(state).x, z: me(state).z };
    Object.assign(me(state), { x: map.grid.x0 + (ok.tx + 0.5) * 2, z: map.grid.z0 + (ok.tz + 0.5) * 2 });
    expect(siteProblem(state, map.grid, BUILD, null, 'shelter', ok.tx, ok.tz, 0)).toBe('inTheWay'); // the explorer stands there
    Object.assign(me(state), keep);
    let water = 0, steep = 0;
    for (let tz = 0; tz < map.grid.h - 3; tz += 3) for (let tx = 0; tx < map.grid.w - 3; tx += 3) {
      const p = siteProblem(state, map.grid, BUILD, null, 'shelter', tx, tz, 0);
      if (p === 'water') water++;
      if (p === 'steep') steep++;
    }
    expect(water).toBeGreaterThan(0);
    expect(steep).toBeGreaterThan(0);
    const at = sites(state)[0];
    full(state);
    place(state, world, at);
    expect(siteProblem(state, map.grid, BUILD, null, 'storage', at.tx, at.tz, 0)).toBe('inTheWay');
  });
});

describe('placing and building', () => {
  it('takes the cost from the pack, walks there, builds in 4 s; blocks walking while unfinished, then walls it', () => {
    const { state, world } = setup();
    const at = sites(state)[0];
    full(state);
    place(state, world, at);
    expect(state.buildings).toHaveLength(1);
    const b = state.buildings[0];
    expect(b.built).toBe(0);
    expect(me(state).pack).toEqual({ stone: 6, metal: 10, fibre: 2 });
    expect(standable(map.grid, MOVE, state.water.level, at.tx + 1, at.tz + 1)).toBe(false);
    run(state, world, 60);
    expect(b.built).toBe(1);
    expect(me(state).note).toBe('built');
    const t = tileOf(map.grid, me(state).x, me(state).z);
    expect(t.tx >= at.tx && t.tx < at.tx + 3 && t.tz >= at.tz && t.tz < at.tz + 3).toBe(false); // never inside
    // a route across the footprint goes round it
    const r = findPath(map.grid, MOVE, state.water.level, map.grid.x0 + (at.tx - 1.5) * 2, map.grid.z0 + (at.tz + 1.5) * 2,
      map.grid.x0 + (at.tx + 4.5) * 2, map.grid.z0 + (at.tz + 1.5) * 2);
    for (const p of r.points) { const q = tileOf(map.grid, p.x, p.z); expect(q.tx >= at.tx && q.tx < at.tx + 3 && q.tz >= at.tz && q.tz < at.tz + 3).toBe(false); }
  });

  it('refuses a short pack and a bad site without taking anything', () => {
    const { state, world } = setup();
    const at = sites(state)[0];
    me(state).pack = { stone: 7, fibre: 4 };
    place(state, world, at);
    expect(state.buildings).toHaveLength(0);
    expect(me(state).note).toBe('short');
    expect(packCount(me(state))).toBe(11);
    full(state);
    place(state, world, { tx: -1, tz: 0 });
    expect(state.buildings).toHaveLength(0);
    expect(me(state).note).toBe('badSite');
    expect(packCount(me(state))).toBe(30);
  });

  it('walking away pauses the work; it resumes on return', () => {
    const { state, world } = setup();
    const at = sites(state)[0];
    full(state);
    place(state, world, at);
    const b = state.buildings[0];
    while (!buildingWorkedBy(me(state), map.grid, BUILD, state.buildings) && b.built < 1) run(state, world, 0.1);
    run(state, world, 1);
    const part = b.built;
    expect(part).toBeGreaterThan(0);
    expect(part).toBeLessThan(1);
    const back = { x: me(state).x, z: me(state).z };
    const away = sites(state)[5];
    command(state, world, { type: 'moveTo', player: 'p1', x: map.grid.x0 + (away.tx + 1.5) * 2 + 20, z: map.grid.z0 + (away.tz + 1.5) * 2 });
    run(state, world, 10);
    expect(b.built).toBeLessThan(part + 0.3); // at most the step it was in while setting off
    const paused = b.built;
    run(state, world, 3);
    expect(b.built).toBe(paused);
    command(state, world, { type: 'moveTo', player: 'p1', x: back.x, z: back.z });
    run(state, world, 30);
    expect(b.built).toBe(1);
  });
});

describe('moving and taking down', () => {
  it('moves for free to a valid site only; take-down refunds to the pack unless it will not fit', () => {
    const { state, world } = setup();
    const [a, , , , other] = sites(state);
    full(state);
    place(state, world, a);
    run(state, world, 30);
    const b = state.buildings[0];
    const before = packCount(me(state));
    command(state, world, { type: 'moveBuilding', player: 'p1', id: b.id, tx: -5, tz: -5, rot: 0 });
    expect([b.tx, b.tz]).toEqual([a.tx, a.tz]);
    const to = sites(state).find((s) => Math.abs(s.tx - a.tx) >= 3 || Math.abs(s.tz - a.tz) >= 3) ?? other;
    command(state, world, { type: 'moveBuilding', player: 'p1', id: b.id, tx: to.tx, tz: to.tz, rot: 1 });
    expect([b.tx, b.tz, b.rot, b.built]).toEqual([to.tx, to.tz, 1, 1]);
    expect(packCount(me(state))).toBe(before);
    expect(standable(map.grid, MOVE, state.water.level, a.tx + 1, a.tz + 1)).toBe(true);
    expect(map.grid.walls[(to.tz + 1) * map.grid.w + to.tx]).not.toBe(0); // walled where it stands now
    expect(map.grid.walls[(a.tz + 1) * map.grid.w + a.tx]).toBe(0); // and no longer where it stood
    me(state).pack = { metal: 25 };
    command(state, world, { type: 'takeDown', player: 'p1', id: b.id });
    expect(state.buildings).toHaveLength(1);
    expect(me(state).note).toBe('full');
    me(state).pack = {};
    command(state, world, { type: 'takeDown', player: 'p1', id: b.id });
    expect(state.buildings).toHaveLength(0);
    expect(me(state).pack).toEqual({ stone: 8, fibre: 4 });
    expect(map.grid.walls.every((v) => v === 0)).toBe(true);
  });

  it('turning swaps a footprint', () => {
    expect(footprint({ size: [1, 3], cost: {} }, 1)).toEqual({ w: 3, d: 1 });
    expect(cornerFor({ size: [3, 3], cost: {} }, 0, 10, 10)).toEqual({ tx: 9, tz: 9 });
  });
});

describe('dev', () => {
  it('free build costs nothing and is finished at once; clear removes every building and unblocks', () => {
    const { state, world } = setup();
    const at = sites(state)[0];
    command(state, world, { type: 'setFreeBuild', player: 'p1', on: true });
    place(state, world, at);
    expect(state.buildings[0].built).toBe(1);
    expect(state.devUsed).toBe(true);
    command(state, world, { type: 'takeDown', player: 'p1', id: state.buildings[0].id });
    expect(packCount(me(state))).toBe(0); // nothing paid, nothing back
    place(state, world, at);
    command(state, world, { type: 'clearBuildings', player: 'p1' });
    expect(state.buildings).toHaveLength(0);
    expect(standable(map.grid, MOVE, state.water.level, at.tx + 1, at.tz + 1)).toBe(true);
  });
});
