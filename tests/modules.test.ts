// § modules (M3 step 3, systems/build-mode.md): openings turn with a piece, pieces join where openings face, a link
// shares power (Q-023 a), walls block walking except at joints and doors, a ghost snaps within one tile, and the
// door part goes in a free opening, paid for and refunded with its piece.
import { describe, expect, it } from 'vitest';
import { tileCentre, tileOf } from '../src/sim/grid';
import { findPath, type MoveConfig } from '../src/sim/path';
import { makeNodes, packCount, type GatherConfig } from '../src/sim/gather';
import { siteProblem, type Building, type BuildConfig } from '../src/sim/build';
import { doorTarget, jointsOf, linksOf, openingsAt, poweredIds, snapSite } from '../src/sim/modules';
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

/** A free strip near the spawn for room A (tx, tz), a corridor below it and room B below that (all rot 0). */
function strip(state: GameState, a = 'shelter', b = 'power'): { tx: number; tz: number } {
  const s = tileOf(g, map.spawn.x, map.spawn.z);
  for (let r = 3; r < 30; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const tx = s.tx + dx, tz = s.tz + dz;
    if (!siteProblem(state, g, BUILD, map.spawn, a, tx, tz, 0) && !siteProblem(state, g, BUILD, map.spawn, 'corridor', tx + 1, tz + 3, 0) &&
      !siteProblem(state, g, BUILD, map.spawn, b, tx, tz + 6, 0)) return { tx, tz };
  }
  throw new Error('no free strip');
}
const placeAt = (state: GameState, world: World, blueprint: string, tx: number, tz: number, rot = 0): void =>
  command(state, world, { type: 'placeAt', player: 'p1', blueprint, tx, tz, rot });
const inside = (at: { tx: number; tz: number }, dz = 0): { x: number; z: number } => tileCentre(g, at.tx + 1, at.tz + 1 + dz);

describe('openings', () => {
  it('a room has one per side in the middle; a corridor one at each end; both turn with the piece', () => {
    const room = openingsAt(BUILD.blueprints.shelter, 10, 10, 0).map((o) => [o.tx, o.tz, o.side]);
    expect(room).toEqual([[11, 12, 0], [12, 11, 1], [11, 10, 2], [10, 11, 3]]);
    expect(openingsAt(BUILD.blueprints.corridor, 5, 5, 0).map((o) => [o.tx, o.tz, o.side])).toEqual([[5, 7, 0], [5, 5, 2]]);
    expect(openingsAt(BUILD.blueprints.corridor, 5, 5, 1).map((o) => [o.tx, o.tz, o.side])).toEqual([[7, 5, 1], [5, 5, 3]]);
  });
});

describe('joints, links and power', () => {
  it('pieces join where openings face; a finished power unit powers its whole link and nothing else', () => {
    const list = [piece(1, 'shelter', 0, 0), piece(2, 'corridor', 1, 3), piece(3, 'power', 0, 6), piece(4, 'storage', 10, 0)];
    const j = jointsOf(BUILD, list);
    expect([...j.get(1)!.entries()]).toEqual([[0, 2]]);
    expect([...j.get(2)!.values()].sort()).toEqual([1, 3]);
    const links = linksOf(BUILD, list);
    expect(links.get(1)).toBe(links.get(3));
    expect(links.get(4)).not.toBe(links.get(1));
    expect([...poweredIds(BUILD, list)].sort()).toEqual([1, 2, 3]);
    list[2].built = 0.5; // an unfinished power unit gives no power and joins nothing yet
    expect(poweredIds(BUILD, list).size).toBe(0);
    list[2].built = 1;
    list[1].rot = 1; // a turned corridor no longer lines up
    expect(poweredIds(BUILD, list)).toEqual(new Set([3]));
  });
});

describe('walls, doors and walking inside', () => {
  it('enter by the door, cross the corridor into the next room; a room with no door stays shut until one goes in', () => {
    const { state, world } = setup();
    command(state, world, { type: 'setFreeBuild', player: 'p1', on: true });
    const a = strip(state, 'storage', 'shelter'); // storage on top, the corridor, the shelter below (door to the front)
    const sh = { tx: a.tx, tz: a.tz + 6 };
    placeAt(state, world, 'storage', a.tx, a.tz);
    placeAt(state, world, 'corridor', a.tx + 1, a.tz + 3);
    placeAt(state, world, 'shelter', sh.tx, sh.tz);
    const lvl = state.water.level, me = state.players[0];
    expect(findPath(g, MOVE, lvl, me.x, me.z, inside(sh).x, inside(sh).z).reached).toBe(true); // through the shelter's door
    // a route across the shelter from west to east cannot pass its side walls
    const w = tileCentre(g, sh.tx - 1, sh.tz + 1), e = tileCentre(g, sh.tx + 1, sh.tz + 1);
    expect(findPath(g, MOVE, lvl, w.x, w.z, e.x, e.z).points.length).toBeGreaterThan(2); // round to the door
    command(state, world, { type: 'moveTo', player: 'p1', ...inside(sh) });
    run(state, world, 30);
    expect(tileOf(g, me.x, me.z)).toEqual({ tx: sh.tx + 1, tz: sh.tz + 1 });
    const storageMid = inside(a);
    expect(findPath(g, MOVE, lvl, me.x, me.z, storageMid.x, storageMid.z).reached).toBe(true); // along the corridor
    // the storage room has no door: take the corridor away and it is shut from outside until a door goes in
    command(state, world, { type: 'takeDown', player: 'p1', id: state.buildings[1].id });
    const outside = tileCentre(g, a.tx + 4, a.tz + 1);
    expect(findPath(g, MOVE, lvl, outside.x, outside.z, storageMid.x, storageMid.z).reached).toBe(false);
    const storage = state.buildings.find((b) => b.type === 'storage')!;
    command(state, world, { type: 'placeDoor', player: 'p1', id: storage.id, opening: 1 }); // the east side
    expect(storage.doors).toEqual([1]);
    expect(findPath(g, MOVE, lvl, outside.x, outside.z, storageMid.x, storageMid.z).reached).toBe(true);
  });
});

describe('snap', () => {
  it('a ghost within one tile of a free opening lines up with it, turning a quarter if it must', () => {
    const list = [piece(1, 'shelter', 20, 20)];
    const fits = (): boolean => true;
    expect(snapSite(BUILD, list, 'corridor', 21, 23, 0, fits)).toMatchObject({ tx: 21, tz: 23, rot: 0 });
    expect(snapSite(BUILD, list, 'corridor', 22, 24, 0, fits)).toMatchObject({ tx: 21, tz: 23, rot: 0 }); // a tile off
    expect(snapSite(BUILD, list, 'corridor', 23, 25, 0, fits)).toBeNull(); // too far
    expect(snapSite(BUILD, list, 'corridor', 23, 21, 0, fits)).toMatchObject({ tx: 23, tz: 21, rot: 1 }); // the east side
    expect(snapSite(BUILD, list, 'corridor', 21, 23, 0, () => false)).toBeNull(); // nowhere that fits
    expect(snapSite(BUILD, [...list, piece(2, 'corridor', 21, 23)], 'corridor', 21, 23, 0, fits)).toBeNull(); // taken
  });
});

describe('door part', () => {
  it('costs its metal, goes only in a free opening, and comes back with its piece', () => {
    const { state, world } = setup();
    const a = strip(state);
    const me = state.players[0];
    me.pack = { stone: 14, metal: 10, fibre: 6 };
    placeAt(state, world, 'storage', a.tx, a.tz);
    placeAt(state, world, 'corridor', a.tx + 1, a.tz + 3);
    const storage = state.buildings[0];
    expect(storage.doors).toEqual([]);
    expect(doorTarget(BUILD, state.buildings, a.tx + 1, a.tz + 3)).toMatchObject({ id: storage.id, why: 'joined' });
    command(state, world, { type: 'placeDoor', player: 'p1', id: storage.id, opening: 0 }); // joined to the corridor
    expect(me.note).toBe('badSite');
    expect(doorTarget(BUILD, state.buildings, a.tx + 3, a.tz + 1)).toMatchObject({ id: storage.id, why: '' });
    const before = packCount(me);
    command(state, world, { type: 'placeDoor', player: 'p1', id: storage.id, opening: 1 });
    expect(storage.doors).toEqual([1]);
    expect(packCount(me)).toBe(before - 2);
    command(state, world, { type: 'placeDoor', player: 'p1', id: storage.id, opening: 1 });
    expect(me.note).toBe('badSite'); // already has one
    me.pack = {};
    command(state, world, { type: 'placeDoor', player: 'p1', id: storage.id, opening: 2 });
    expect(me.note).toBe('short');
    command(state, world, { type: 'takeDown', player: 'p1', id: storage.id });
    expect(me.pack).toEqual({ stone: 6, metal: 6 }); // the room and its door
    placeAt(state, world, 'door', a.tx + 6, a.tz);
    expect(state.buildings.some((b) => b.type === 'door')).toBe(false); // a part is not a piece
  });
});
