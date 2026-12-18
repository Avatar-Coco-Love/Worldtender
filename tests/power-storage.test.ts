// § power and storage (M3 step 4, systems/build-mode.md): a powered link reaches buildings within 12 m with a cable
// and shares a power budget; walking into a link with storage puts the pack away; costs come from the pack, then
// storage; refunds that do not fit go to storage; a corridor joined at the shelter's only door keeps a way in (D-081).
import { describe, expect, it } from 'vitest';
import { tileCentre, tileOf } from '../src/sim/grid';
import { findPath, type MoveConfig } from '../src/sim/path';
import { makeNodes, packCount, type GatherConfig } from '../src/sim/gather';
import { siteProblem, type Building, type BuildConfig } from '../src/sim/build';
import { powerOf } from '../src/sim/power';
import { roomsOf, stockOf } from '../src/sim/storage';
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
const g = map.grid;

function setup(): { state: GameState; world: World } {
  g.blocked.fill(0); g.walls.fill(0); // the test map is shared between tests
  const state = createState(map.recipe.waterLevel, map.spawn, makeNodes(placeNodes(map), GATHER));
  state.running = true;
  return { state, world: { grid: g, move: MOVE, gather: GATHER, build: BUILD, spawn: map.spawn } };
}
const piece = (id: number, type: string, tx: number, tz: number, rot = 0): Building =>
  ({ id, type, tx, tz, rot, built: 1, paid: {}, doors: [...(BUILD.blueprints[type].doors ?? [])] });
const run = (state: GameState, world: World, s: number): void => { for (let i = 0; i < Math.ceil(s / TICK_SECONDS); i++) step(state, world); };
const placeAt = (state: GameState, world: World, blueprint: string, tx: number, tz: number): void =>
  command(state, world, { type: 'placeAt', player: 'p1', blueprint, tx, tz, rot: 0 });

/** A free strip near the spawn: room A at (tx, tz), a corridor below it, room B below that (all rot 0). */
function strip(state: GameState, a: string, b: string): { tx: number; tz: number } {
  const s = tileOf(g, map.spawn.x, map.spawn.z);
  for (let r = 3; r < 30; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const tx = s.tx + dx, tz = s.tz + dz;
    if (!siteProblem(state, g, BUILD, map.spawn, a, tx, tz, 0) && !siteProblem(state, g, BUILD, map.spawn, 'corridor', tx + 1, tz + 3, 0) &&
      !siteProblem(state, g, BUILD, map.spawn, b, tx, tz + 6, 0)) return { tx, tz };
  }
  throw new Error('no free strip');
}

describe('power reach', () => {
  it('a powered link reaches 12 m with a cable, does not hop on, and shares its output in turn', () => {
    const base = [piece(1, 'shelter', 0, 0), piece(2, 'corridor', 1, 3), piece(3, 'power', 0, 6)];
    const far = piece(4, 'storage', 10, 0); // 7 tiles (14 m) east of the shelter
    let p = powerOf(BUILD, [...base, far], g.tile);
    expect([...p.powered].sort()).toEqual([1, 2, 3]);
    expect(p.cables).toEqual([]);
    expect(p.budget.get(1)).toEqual({ used: 3, output: 10 }); // Room 2 (Build 56) + corridor 1
    far.tx = 8; // 5 tiles (10 m): in reach
    const hop = piece(5, 'shelter', 14, 0); // 3 tiles past the storage room, 22 m from the base: no hop
    p = powerOf(BUILD, [...base, far, hop], g.tile);
    expect([...p.powered].sort()).toEqual([1, 2, 3, 4]);
    expect(p.cables).toEqual([{ from: 1, to: 4, ax: 3, az: 1.5, bx: 8, bz: 1.5 }]);
    expect(p.budget.get(4)).toEqual({ used: 5, output: 10 });
    // three more Rooms in reach (2 each): two fit (9 / 10), the third would go over and stays dark
    p = powerOf(BUILD, [...base, far, piece(6, 'shelter', 0, 11), piece(8, 'shelter', 4, 11), piece(7, 'shelter', 0, 15)], g.tile);
    expect([6, 7, 8].filter((id) => p.powered.has(id))).toHaveLength(2);
    expect(p.budget.get(1)).toEqual({ used: 9, output: 10 });
    far.built = 0.5; // unfinished: neither reached nor drawing
    expect(powerOf(BUILD, [...base, far], g.tile).powered.has(4)).toBe(false);
  });
});

describe('storage and auto-deposit', () => {
  it('walking into any room of a link with storage puts the pack away; costs and refunds use it', () => {
    const { state, world } = setup();
    command(state, world, { type: 'setFreeBuild', player: 'p1', on: true });
    const a = strip(state, 'storage', 'shelter'); // storage on top, corridor, shelter below with its door at the front
    placeAt(state, world, 'storage', a.tx, a.tz);
    placeAt(state, world, 'corridor', a.tx + 1, a.tz + 3);
    placeAt(state, world, 'shelter', a.tx, a.tz + 6);
    command(state, world, { type: 'setFreeBuild', player: 'p1', on: false });
    const me = state.players[0], storage = state.buildings[0], shelter = state.buildings[2];
    me.pack = { stone: 20, metal: 7 };
    run(state, world, 1);
    expect(packCount(me)).toBe(27); // outside: nothing happens
    command(state, world, { type: 'moveTo', player: 'p1', ...tileCentre(g, a.tx + 1, a.tz + 7) });
    run(state, world, 30);
    expect(me.inBase).toBe(shelter.id);
    expect(me.pack).toEqual({});
    expect(me.note).toBe('stored');
    expect(me.stored).toBe(27);
    expect(storage.store).toEqual({ stone: 20, metal: 7 });
    expect(stockOf(BUILD, roomsOf(BUILD, state.buildings, shelter.id))).toMatchObject({ held: 27, capacity: 120 });
    // a corridor costs 2 stone + 2 metal: the pack pays first, storage the rest
    me.pack = { stone: 1 };
    const c = strip(state, 'storage', 'shelter');
    placeAt(state, world, 'corridor', c.tx + 1, c.tz + 3);
    expect(me.note).toBe('');
    expect(me.pack).toEqual({});
    expect(storage.store).toEqual({ stone: 19, metal: 5 });
    // a refund that will not fit in a full pack goes to storage
    const site = state.buildings[3];
    me.pack = { fibre: 30 };
    command(state, world, { type: 'takeDown', player: 'p1', id: site.id });
    expect(state.buildings).not.toContain(site);
    expect(storage.store).toEqual({ stone: 21, metal: 7 });
    // a full store: nothing goes in, and walking in again says so
    storage.store = { stone: 120 };
    command(state, world, { type: 'moveTo', player: 'p1', ...tileCentre(g, a.tx + 1, a.tz + 10) });
    run(state, world, 20);
    expect(me.inBase).toBe(-1);
    command(state, world, { type: 'moveTo', player: 'p1', ...tileCentre(g, a.tx + 1, a.tz + 7) });
    run(state, world, 20);
    expect(me.pack).toEqual({ fibre: 30 });
    expect(me.note).toBe('storeFull');
  });
});

describe('a door swallowed by a joint (D-081)', () => {
  it('a corridor joined at the shelter\'s only door gets a door, so the base still has a way in', () => {
    const { state, world } = setup();
    command(state, world, { type: 'setFreeBuild', player: 'p1', on: true });
    const a = strip(state, 'shelter', 'power'); // the shelter's door faces the corridor
    placeAt(state, world, 'shelter', a.tx, a.tz);
    placeAt(state, world, 'corridor', a.tx + 1, a.tz + 3);
    const corridor = state.buildings[1];
    expect(corridor.doors).toEqual([0]); // its far end
    placeAt(state, world, 'power', a.tx, a.tz + 6); // joins the corridor's door in turn: the power unit gets one
    expect(state.buildings[2].doors).toEqual([0]);
    const me = state.players[0], mid = tileCentre(g, a.tx + 1, a.tz + 1);
    expect(findPath(g, MOVE, state.water.level, me.x, me.z, mid.x, mid.z).reached).toBe(true);
    // a link that never had a door gets none
    command(state, world, { type: 'clearBuildings', player: 'p1' });
    placeAt(state, world, 'storage', a.tx, a.tz);
    placeAt(state, world, 'corridor', a.tx + 1, a.tz + 3);
    expect(state.buildings.every((b) => !b.doors.length)).toBe(true);
  });
});
