// § objects (Build 56, systems/base-freedom.md, D-128): the Shelter is now the empty Room and refills nothing; a water
// unit and a food store placed in it refill within 1.5 m (finished only, same floor); placing keeps clear of other
// objects, the doorway lanes and the ladder, and leaves a walkable path; objects move and turn with their room, are
// solid, refund when taken down (with their room too), and are free and finished at once in a free world.
import { describe, expect, it } from 'vitest';
import { type Building, type BuildConfig } from '../src/sim/build';
import { command, createState, step, TICK_SECONDS, type GameState, type World } from '../src/sim/state';
import { objectFor, type SurvivalConfig } from '../src/sim/survival';
import { ladderOnObject, objectRect, objectWhy, roomGrid, type ObjectConfig, type PlacedObject } from '../src/sim/objects';
import { depthAt } from '../src/sim/solids';
import type { MoveConfig } from '../src/sim/path';
import type { PrefabRecipe } from '../src/sim/prefab';
import { loadMap } from '../src/world/maps';
import movement from '../src/data/movement.json';
import resources from '../src/data/resources.json';
import blueprints from '../src/data/blueprints.json';
import objects from '../src/data/objects.json';
import prefabs from '../src/data/prefabs.json';
import survival from '../src/data/survival.json';

const BUILD = { ...blueprints, objects, packCapacity: resources.pack.capacity } as unknown as BuildConfig;
const OC = objects as unknown as ObjectConfig;
const SV = survival as SurvivalConfig;
const map = loadMap('test');
const g = map.grid;

function setup(): { state: GameState; world: World } {
  g.blocked.fill(0); // the test map is shared between tests
  g.walls.fill(0);
  const state = createState(map.recipe.waterLevel, map.spawn);
  state.running = true;
  state.nextBuildingId = 100;
  return { state, world: { grid: g, move: movement.walk as MoveConfig, build: BUILD, spawn: map.spawn, survival: SV,
    prefab: prefabs as unknown as PrefabRecipe, seed: map.recipe.seed } };
}
const room = (id: number, tx: number, tz: number, built = 1, rot = 0): Building =>
  ({ id, type: 'shelter', tx, tz, rot, built, paid: { stone: 8, fibre: 4 }, doors: [0] });
const obj = (id: number, kind: string, cx: number, cz: number, rot = 0, built = 1): PlacedObject =>
  ({ id, kind, cx, cz, rot, built, paid: { ...OC.kinds[kind].cost } });
const run = (state: GameState, world: World, s: number): void => { for (let i = 0; i < Math.round(s / TICK_SECONDS); i++) step(state, world); };
/** Put the explorer at world point (x, z). */
const put = (state: GameState, x: number, z: number): void => {
  const p = state.players[0];
  p.x = p.prevX = x; p.z = p.prevZ = z; p.path = []; p.target = null;
};
const place = (state: GameState, world: World, host: number, kind: string, cx: number, cz: number, rot = 0): void =>
  command(state, world, { type: 'placeObject', player: 'p1', host, kind, cx, cz, rot });

describe('the empty Room', () => {
  it('is the shelter: labelled Room, draw 2, takes objects, refills nothing on its own', () => {
    expect(BUILD.blueprints.shelter).toMatchObject({ label: 'Room', draw: 2, room: true, cost: { stone: 8, fibre: 4 } });
    const { state, world } = setup();
    state.buildings.push(room(1, 0, 0));
    put(state, g.x0 + 3, g.z0 + 3);
    const p = state.players[0];
    p.water = 30; p.food = 60;
    run(state, world, 4);
    expect(p.water).toBeCloseTo(30 - 4 * SV.water.drain, 6);
    expect(p.food).toBeCloseTo(60 - 4 * SV.food.drain, 6);
    expect(roomGrid(BUILD, state.buildings[0])).toMatchObject({ nx: 10, nz: 10, cell: 0.5 });
  });
});

describe('refills from objects', () => {
  it('a water unit refills water at 5/s within 1.5 m of it, not past it, not unfinished; a food store refills food', () => {
    const { state, world } = setup();
    const r = room(1, 0, 0);
    r.objects = [obj(2, 'waterUnit', 4, 0)]; // room-local x −0.5..0.5, z −2.5..−2.0: world centre + that
    state.buildings.push(r);
    const cx = g.x0 + 3, cz = g.z0 + 3, p = state.players[0];
    put(state, cx, cz - 2.0 + 1.4); // 1.4 m in front of it
    p.water = 30;
    run(state, world, 2);
    expect(p.water).toBeCloseTo(30 + 2 * SV.water.refill, 6);
    expect(p.food).toBeLessThan(100); // water only
    put(state, cx, cz - 2.0 + 1.6); // 1.6 m: out of reach
    const was = p.water;
    run(state, world, 2);
    expect(p.water).toBeCloseTo(was - 2 * SV.water.drain, 6);
    put(state, cx, cz - 2.0 + 1);
    r.objects[0].built = 0.5;
    expect(objectFor(state, world, p, 'water')).toBe(null);
    r.objects = [obj(3, 'foodStore', 4, 0)];
    p.food = 40;
    run(state, world, 1);
    expect(p.food).toBeCloseTo(40 + SV.food.refill, 6);
  });

  it('the Ration is made by a food store only', () => {
    const { state, world } = setup();
    const r = room(1, 0, 0);
    state.buildings.push(r);
    put(state, g.x0 + 3, g.z0 + 3);
    const p = state.players[0];
    p.pack = { fibre: 5 };
    command(state, world, { type: 'makeRation', player: 'p1' });
    expect(p.pack).toEqual({ fibre: 5 }); // an empty Room: no
    r.objects = [obj(2, 'foodStore', 4, 3)];
    command(state, world, { type: 'makeRation', player: 'p1' });
    expect(p.pack).toEqual({ fibre: 2, ration: 1 });
  });
});

describe('placing', () => {
  it('pays from the pack, stands inside the room, finishes 2 s later and is solid', () => {
    const { state, world } = setup();
    state.buildings.push(room(1, 0, 0));
    const p = state.players[0];
    p.pack = { metal: 4, stone: 2 };
    put(state, g.x0 + 20, g.z0 + 20); // outside: refused
    place(state, world, 1, 'waterUnit', 0, 0);
    expect(state.buildings[0].objects).toBeUndefined();
    put(state, g.x0 + 3, g.z0 + 3);
    place(state, world, 1, 'waterUnit', 0, 0);
    const o = state.buildings[0].objects![0];
    expect(p.pack).toEqual({ metal: 1, stone: 1 });
    expect(o).toMatchObject({ kind: 'waterUnit', cx: 0, cz: 0, built: 0, paid: { metal: 3, stone: 1 } });
    run(state, world, 1);
    expect(o.built).toBeLessThan(1);
    run(state, world, 1.1);
    expect(o.built).toBe(1);
    const rect = objectRect(g, BUILD, state.buildings[0], o)!;
    expect(depthAt(g, 0, (rect.x0 + rect.x1) / 2, (rect.z0 + rect.z1) / 2, 0.4)).toBeGreaterThan(0.3);
    place(state, world, 1, 'waterUnit', 0, 2); // short now
    expect(p.note).toBe('short');
  });

  it('refuses an overlap, a blocked doorway lane, the ladder tile, a cut-off corner and off the floor', () => {
    const { state } = setup();
    const r = room(1, 0, 0);
    r.objects = [obj(2, 'waterUnit', 0, 0)];
    state.buildings.push(r);
    expect(objectWhy(g, BUILD, r, 'lamp', 1, 0, 0)).toBe('overlap');
    expect(objectWhy(g, BUILD, r, 'waterUnit', 4, 9, 0)).toBe('lane'); // in front of the door (+z side)
    expect(objectWhy(g, BUILD, r, 'waterUnit', 4, 0, 0)).toBe('lane'); // a plain opening too
    expect(objectWhy(g, BUILD, r, 'bed', 9, 0, 0)).toBe('outside');
    const c = room(3, 6, 0);
    c.objects = [obj(4, 'lamp', 0, 0)];
    expect(objectWhy(g, BUILD, c, 'waterUnit', 0, 1, 0)).toBe('cutOff'); // walls the lamp into its corner
    expect(objectWhy(g, BUILD, c, 'waterUnit', 0, 2, 0)).toBe('');
    const l = room(5, 12, 0);
    l.ladder = { tx: 12, tz: 0 }; // the back-left tile
    expect(objectWhy(g, BUILD, l, 'lamp', 0, 0, 0)).toBe('ladder');
    expect(objectWhy(g, BUILD, l, 'lamp', 9, 9, 0)).toBe('');
    const m = room(6, 18, 0);
    m.objects = [obj(7, 'lamp', 9, 9)];
    expect(ladderOnObject(g, BUILD, m, 20, 2)).toBe(true);
    expect(ladderOnObject(g, BUILD, m, 18, 0)).toBe(false);
    expect(objectWhy(g, BUILD, room(8, 24, 0, 0.5), 'lamp', 0, 0, 0)).toBe('noRoom'); // unfinished
    expect(objectWhy(g, BUILD, { ...room(9, 30, 0), type: 'storage' }, 'lamp', 0, 0, 0)).toBe('noRoom');
  });

  it('a free world places for free and finished at once', () => {
    const { state, world } = setup();
    state.freeBuild = true;
    state.buildings.push(room(1, 0, 0));
    put(state, g.x0 + 3, g.z0 + 3);
    place(state, world, 1, 'bed', 6, 2);
    expect(state.buildings[0].objects![0]).toMatchObject({ kind: 'bed', built: 1, paid: {} });
    expect(state.players[0].pack).toEqual({});
  });
});

describe('moving and taking down', () => {
  it('moving or turning a room carries its objects', () => {
    const { state } = setup();
    const r = room(1, 0, 0);
    r.objects = [obj(2, 'waterUnit', 0, 0)];
    const a = objectRect(g, BUILD, r, r.objects[0])!;
    const moved = { ...r, tx: 5 };
    const b = objectRect(g, BUILD, moved, r.objects[0])!;
    expect([b.x0 - a.x0, b.z0 - a.z0]).toEqual([10, 0]);
    const turned = objectRect(g, BUILD, { ...r, rot: 1 }, r.objects[0])!; // a quarter turn: x −2.5..−2 m from the centre
    expect([turned.x0 - (g.x0 + 3), turned.x1 - (g.x0 + 3)]).toEqual([-2.5, -2]);
    expect(state).toBeTruthy();
  });

  it('take down refunds an object; taking down its room refunds the objects first, then the room', () => {
    const { state, world } = setup();
    const r = room(1, 0, 0);
    r.objects = [obj(2, 'waterUnit', 0, 0), obj(3, 'lamp', 9, 9)];
    state.buildings.push(r);
    command(state, world, { type: 'takeObject', player: 'p1', id: 2 });
    expect(state.players[0].pack).toEqual({ metal: 3, stone: 1 });
    expect(r.objects.map((o) => o.id)).toEqual([3]);
    state.players[0].pack = {};
    command(state, world, { type: 'takeDown', player: 'p1', id: 1 });
    expect(state.buildings).toHaveLength(0);
    expect(state.players[0].pack).toEqual({ metal: 1, stone: 9, fibre: 4 });
  });
});

describe('Random base', () => {
  it('puts the kit in its Room: water unit, food store, bed and lamp, each legal', () => {
    for (let tap = 0; tap < 4; tap++) {
      const { state, world } = setup();
      state.prefabs = tap;
      state.running = false;
      command(state, world, { type: 'startFree', player: 'p1' });
      state.running = true;
      command(state, world, { type: 'randomBase', player: 'p1' });
      const home = state.buildings.find((b) => b.type === 'shelter' && !b.level)!;
      expect(home.objects?.map((o) => o.kind).sort(), `tap ${tap}`).toEqual(['bed', 'foodStore', 'lamp', 'waterUnit']);
      for (const o of home.objects!) expect(objectWhy(g, BUILD, home, o.kind, o.cx, o.cz, o.rot, o.id), `${tap} ${o.kind}`).toBe('');
    }
  });
});
