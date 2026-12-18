// § tap and ration (M4 step 2b, systems/survival.md § Build 48, D-117): a finished tap refills water at 5/s within
// 3 m of it, with no power (not an unfinished one, not farther, not food); it stands alone like the beacon (no cable,
// no field, not a base, ground floor only). A ration is made by a food store (Build 56) for 3 fibre (story world only; short or
// a full pack says why), eaten on its own once food falls to the low line (+30), and storage never takes it.
import { describe, expect, it } from 'vitest';
import { siteProblem, type Building, type BuildConfig } from '../src/sim/build';
import { powerOf } from '../src/sim/power';
import { baseNear } from '../src/sim/storage';
import { command, createState, step, TICK_SECONDS, type GameState, type World } from '../src/sim/state';
import { fieldRings, inField, tapAt, type SurvivalConfig } from '../src/sim/survival';
import type { MoveConfig } from '../src/sim/path';
import { loadMap } from '../src/world/maps';
import movement from '../src/data/movement.json';
import resources from '../src/data/resources.json';
import blueprints from '../src/data/blueprints.json';
import objects from '../src/data/objects.json';
import survival from '../src/data/survival.json';

const BUILD = { ...blueprints, objects, packCapacity: resources.pack.capacity } as unknown as BuildConfig;
/** A finished Room at (tx, tz) with a food store 0.5 m behind its centre (Build 56). */
const kitchen = (id: number, tx: number, tz: number): Building =>
  ({ ...piece(id, 'shelter', tx, tz), objects: [{ id: id + 50, kind: 'foodStore', cx: 4, cz: 3, rot: 0, built: 1, paid: {} }] });
const SV = survival as SurvivalConfig;
const map = loadMap('test');
const g = map.grid;

function setup(): { state: GameState; world: World } {
  g.blocked.fill(0); // the test map is shared between tests
  g.walls.fill(0);
  const state = createState(map.recipe.waterLevel, map.spawn);
  state.running = true;
  return { state, world: { grid: g, move: movement.walk as MoveConfig, build: BUILD, spawn: map.spawn, survival: SV } };
}
const piece = (id: number, type: string, tx: number, tz: number, built = 1): Building =>
  ({ id, type, tx, tz, rot: 0, built, paid: {}, doors: [...(BUILD.blueprints[type].doors ?? [])] });
const run = (state: GameState, world: World, s: number): void => { for (let i = 0; i < Math.round(s / TICK_SECONDS); i++) step(state, world); };
/** Put the explorer `gap` metres east of a 1-tile footprint at (tx, tz). */
const stand = (state: GameState, tx: number, tz: number, gap: number): void => {
  const p = state.players[0];
  p.x = g.x0 + (tx + 1) * g.tile + gap; p.z = g.z0 + (tz + 0.5) * g.tile; p.prevX = p.x; p.prevZ = p.z;
};
/** Put the explorer at tile-space point (fx, fz). */
const at = (state: GameState, fx: number, fz: number): void => {
  const p = state.players[0];
  p.x = g.x0 + fx * g.tile; p.z = g.z0 + fz * g.tile; p.prevX = p.x; p.prevZ = p.z;
};

describe('the tap', () => {
  it('is a 1 × 1 building, metal 3 + stone 2, water within 3 m, no power draw', () => {
    expect(BUILD.blueprints.tap).toMatchObject({ size: [1, 1], cost: { metal: 3, stone: 2 }, tap: 3 });
    expect(BUILD.blueprints.tap.draw).toBeUndefined();
    expect(BUILD.blueprints.tap.field).toBeUndefined();
  });

  it('refills water at 5/s within 3 m with no power; food still drains; past 3 m water drains', () => {
    const { state, world } = setup();
    state.buildings.push(piece(4, 'tap', 0, 0));
    stand(state, 0, 0, 2.9);
    const p = state.players[0];
    expect(tapAt(state, world, p)?.id).toBe(4);
    p.water = 30; p.food = 60;
    run(state, world, 4);
    expect(p.water).toBeCloseTo(30 + 4 * SV.water.refill, 6);
    expect(p.food).toBeCloseTo(60 - 4 * SV.food.drain, 6);
    stand(state, 0, 0, 3.2);
    expect(tapAt(state, world, p)).toBe(null);
    const was = p.water;
    run(state, world, 2);
    expect(p.water).toBeCloseTo(was - 2 * SV.water.drain, 6);
  });

  it('an unfinished tap gives no water; a free world never moves the meters', () => {
    const { state, world } = setup();
    state.buildings.push(piece(1, 'tap', 0, 0, 0.5));
    stand(state, 0, 0, 1);
    state.players[0].water = 50;
    run(state, world, 2);
    expect(state.players[0].water).toBeLessThan(50);

    const free = setup();
    free.state.mode = 'free';
    free.state.buildings.push(piece(1, 'tap', 0, 0));
    stand(free.state, 0, 0, 1);
    free.state.players[0].water = 50;
    run(free.state, free.world, 2);
    expect(free.state.players[0].water).toBe(50);
  });

  it('stands alone: no cable, no field or ring, not a base, ground floor only', () => {
    const { state, world } = setup();
    state.buildings.push(piece(1, 'shelter', 0, 0), piece(2, 'power', 0, 6), piece(3, 'corridor', 1, 3), piece(4, 'tap', 4, 1));
    const pw = powerOf(BUILD, state.buildings, g.tile);
    expect(pw.powered.has(4)).toBe(false);
    expect(pw.cables.some((c) => c.to === 4 || c.from === 4)).toBe(false);
    expect(fieldRings(state, world)).toHaveLength(1); // the base's only
    const lone = setup();
    lone.state.buildings.push(piece(4, 'tap', 20, 20));
    stand(lone.state, 20, 20, 1);
    expect(inField(lone.state, lone.world, lone.state.players[0])).toBe(false);
    expect(baseNear(g, BUILD, lone.state.buildings, lone.state.players[0])).toBe(null);
    expect(siteProblem(state, g, BUILD, null, 'tap', 1, 1, 0, -1, 1)).toBe('groundOnly');
  });
});

describe('the ration', () => {
  it('is made by a food store for 3 fibre, only there, and says why not', () => {
    const { state, world } = setup();
    state.buildings.push(kitchen(1, 0, 0));
    const p = state.players[0];
    at(state, 5, 5); // outside: refused, nothing taken
    p.pack = { fibre: 5 };
    command(state, world, { type: 'makeRation', player: 'p1' });
    expect(p.pack).toEqual({ fibre: 5 });
    at(state, 1.5, 1.5);
    command(state, world, { type: 'makeRation', player: 'p1' });
    expect(p.pack).toEqual({ fibre: 2, ration: 1 });
    expect(p.note).toBe('ration');
    command(state, world, { type: 'makeRation', player: 'p1' });
    expect(p.pack).toEqual({ fibre: 2, ration: 1 });
    expect(p.note).toBe('short');
    p.pack = { stone: 27, fibre: 3 }; // full pack
    command(state, world, { type: 'makeRation', player: 'p1' });
    expect(p.pack).toEqual({ stone: 27, fibre: 3 });
    expect(p.note).toBe('full');
  });

  it('is not made in a free world', () => {
    const { state, world } = setup();
    state.mode = 'free';
    state.buildings.push(kitchen(1, 0, 0));
    at(state, 1.5, 1.5);
    state.players[0].pack = { fibre: 3 };
    command(state, world, { type: 'makeRation', player: 'p1' });
    expect(state.players[0].pack).toEqual({ fibre: 3 });
  });

  it('is eaten on its own once food falls to the low line: +30, one at a time', () => {
    const { state, world } = setup();
    const p = state.players[0];
    p.pack = { ration: 2 };
    p.food = 40;
    run(state, world, 1);
    expect(p.pack.ration).toBe(2); // not yet: food is above the low line
    p.food = SV.lowAt + 0.05;
    run(state, world, 1);
    expect(p.pack.ration).toBe(1);
    expect(p.note).toBe('ate');
    expect(p.food).toBeGreaterThan(SV.lowAt + SV.food.ration! - 1);
    expect(p.slow).toBe(1); // eaten before the walk factor: never slowed by it
    p.food = 0;
    run(state, world, 0.1);
    expect(p.pack.ration).toBeUndefined();
    expect(p.food).toBeCloseTo(SV.food.ration!, 6); // 0 stays 0 after the drain, then +30
  });

  it('storage never takes it: walking into a base with storage keeps rations in the pack', () => {
    const { state, world } = setup();
    state.buildings.push(piece(1, 'storage', 0, 0));
    at(state, 1.5, 1.5);
    state.players[0].pack = { stone: 4, ration: 2 };
    run(state, world, 0.1);
    expect(state.players[0].pack).toEqual({ ration: 2 });
    expect(state.buildings[0].store).toEqual({ stone: 4 });
  });
});
