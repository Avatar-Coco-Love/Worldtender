// § water and food (M4 step 2a, systems/survival.md § Build 47, D-116): both drain everywhere (a powered field does not
// refill them) and refill at 5/s inside a finished shelter (the habitat), not beside it, not an unfinished one, not a
// storage room; low water or food walks at ×0.85, any empty meter at ×0.6, the slowest wins (no stacking); a free
// world and a paused sim never drain; an older state without them reads full; dev Fill and Low meters.
import { describe, expect, it } from 'vitest';
import { type Building, type BuildConfig } from '../src/sim/build';
import { command, createState, step, TICK_SECONDS, type GameState, type World } from '../src/sim/state';
import { foodOf, habitatAt, inField, slowFor, waterOf, LOW_METERS, type SurvivalConfig } from '../src/sim/survival';
import type { MoveConfig } from '../src/sim/path';
import { loadMap } from '../src/world/maps';
import movement from '../src/data/movement.json';
import resources from '../src/data/resources.json';
import blueprints from '../src/data/blueprints.json';
import survival from '../src/data/survival.json';

const BUILD = { ...blueprints, packCapacity: resources.pack.capacity } as unknown as BuildConfig;
const SV = survival as SurvivalConfig;
const map = loadMap('test');
const g = map.grid;

function setup(): { state: GameState; world: World } {
  const state = createState(map.recipe.waterLevel, map.spawn);
  state.running = true;
  return { state, world: { grid: g, move: movement.walk as MoveConfig, build: BUILD, spawn: map.spawn, survival: SV } };
}
const piece = (id: number, type: string, tx: number, tz: number, built = 1): Building =>
  ({ id, type, tx, tz, rot: 0, built, paid: {}, doors: [...(BUILD.blueprints[type].doors ?? [])] });
const run = (state: GameState, world: World, s: number): void => { for (let i = 0; i < Math.round(s / TICK_SECONDS); i++) step(state, world); };
/** Puts the explorer at tile-space point (fx, fz) (in tiles from the map corner). */
const at = (state: GameState, fx: number, fz: number): void => {
  const p = state.players[0];
  p.x = g.x0 + fx * g.tile; p.z = g.z0 + fz * g.tile; p.prevX = p.x; p.prevZ = p.z;
};

describe('water and food', () => {
  it('drain 0.14 and 0.08 a second from full, also inside a powered field', () => {
    const { state, world } = setup();
    run(state, world, 10);
    expect(state.players[0].water).toBeCloseTo(100 - 10 * SV.water.drain, 6);
    expect(state.players[0].food).toBeCloseTo(100 - 10 * SV.food.drain, 6);

    const lit = setup(); // a powered storage room: the suit refills, water and food still drain
    lit.state.buildings.push(piece(1, 'storage', 0, 0), piece(2, 'power', 3, 0));
    at(lit.state, 1.5, 1.5);
    expect(inField(lit.state, lit.world, lit.state.players[0])).toBe(true);
    expect(habitatAt(lit.state, lit.world, lit.state.players[0])).toBe(null);
    run(lit.state, lit.world, 10);
    expect(lit.state.players[0].water).toBeCloseTo(100 - 10 * SV.water.drain, 6);
  });

  it('refill 5 a second inside a finished shelter, no power needed, not beside it or in an unfinished one', () => {
    const { state, world } = setup();
    state.buildings.push(piece(1, 'shelter', 0, 0));
    at(state, 1.5, 1.5);
    const p = state.players[0];
    p.water = 30; p.food = 60;
    run(state, world, 4);
    expect(p.water).toBeCloseTo(30 + 4 * SV.water.refill, 6);
    expect(p.food).toBeCloseTo(60 + 4 * SV.food.refill, 6);
    run(state, world, 20);
    expect([p.water, p.food]).toEqual([100, 100]); // held at full

    const beside = setup();
    beside.state.buildings.push(piece(1, 'shelter', 0, 0));
    at(beside.state, 3.2, 1.5); // just past the east wall
    beside.state.players[0].water = 50;
    run(beside.state, beside.world, 5);
    expect(beside.state.players[0].water).toBeCloseTo(50 - 5 * SV.water.drain, 6);

    const unfinished = setup();
    unfinished.state.buildings.push(piece(1, 'shelter', 0, 0, 0.5));
    at(unfinished.state, 1.5, 1.5);
    expect(habitatAt(unfinished.state, unfinished.world, unfinished.state.players[0])).toBe(null);
  });

  it('low water or food walks at ×0.85, any empty meter at ×0.6, and they never stack', () => {
    const { state, world } = setup();
    const p = state.players[0];
    run(state, world, 0.1);
    command(state, world, { type: 'walk', player: 'p1', dx: 1, dz: 0 });
    let x0 = p.x;
    run(state, world, 0.1);
    const full = p.x - x0;
    expect(full).toBeGreaterThan(0);
    p.water = 20;
    x0 = p.x;
    run(state, world, 0.1);
    expect(p.slow).toBe(SV.slowLow);
    expect((p.x - x0) / full).toBeCloseTo(SV.slowLow, 6);

    const f = (m: { suit?: number; water?: number; food?: number }): number => slowFor(m, SV);
    expect(f({})).toBe(1);
    expect(f({ suit: 10 })).toBe(1); // a low suit only warns
    expect(f({ food: 25 })).toBe(SV.slowLow);
    expect(f({ water: 10, food: 10 })).toBe(SV.slowLow); // both low: still ×0.85
    expect(f({ water: 0 })).toBe(SV.slowEmpty);
    expect(f({ food: 0, water: 5, suit: 0 })).toBe(SV.slowEmpty); // never below ×0.6
  });

  it('a free world and a paused sim never drain them', () => {
    const { state, world } = setup();
    state.running = false;
    command(state, world, { type: 'startFree', player: 'p1' });
    state.running = true;
    state.players[0].water = 10;
    run(state, world, 20);
    expect(state.players[0].water).toBe(10);
    expect(state.players[0].food).toBe(100);
    expect(state.players[0].slow ?? 1).toBe(1);

    const paused = setup();
    paused.state.running = false;
    run(paused.state, paused.world, 20);
    expect([paused.state.players[0].water, paused.state.players[0].food]).toEqual([100, 100]);
  });

  it('an older state without water or food reads as full and drains from there', () => {
    const { state, world } = setup();
    delete state.players[0].water;
    delete state.players[0].food;
    expect([waterOf(state.players[0]), foodOf(state.players[0])]).toEqual([100, 100]);
    run(state, world, 1);
    expect(state.players[0].water).toBeCloseTo(100 - SV.water.drain, 6);
    expect(state.players[0].food).toBeCloseTo(100 - SV.food.drain, 6);
  });

  it('dev Low meters sets all three to 20 and Fill meters fills them, both marking the world dev used', () => {
    const { state, world } = setup();
    command(state, world, { type: 'lowMeters', player: 'p1' });
    const p = state.players[0];
    expect([p.suit, p.water, p.food]).toEqual([LOW_METERS, LOW_METERS, LOW_METERS]);
    expect(state.devUsed).toBe(true);
    command(state, world, { type: 'fillMeters', player: 'p1' });
    expect([p.suit, p.water, p.food]).toEqual([100, 100, 100]);
  });

  it('the data has the numbers the spec names and the shelter is the habitat', () => {
    expect(SV).toMatchObject({ water: { drain: 0.14, refill: 5 }, food: { drain: 0.08, refill: 5 } });
    expect(BUILD.blueprints.shelter.habitat).toBe(true);
    expect(Object.entries(BUILD.blueprints).filter(([, b]) => b.habitat).map(([k]) => k)).toEqual(['shelter']);
  });
});
