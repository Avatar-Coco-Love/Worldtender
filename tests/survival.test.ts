// § survival (M4 step 1a, systems/survival.md § Build 38, D-095, D-096): the suit drains outside a field and refills
// inside a powered base's field (not an unpowered one); at zero the explorer walks at ×0.6; a free world never drains;
// an older state without `suit` reads full; dev "Fill meters" fills it and marks the world dev used.
import { describe, expect, it } from 'vitest';
import { footprint, type Building, type BuildConfig } from '../src/sim/build';
import { command, createState, step, TICK_SECONDS, type GameState, type World } from '../src/sim/state';
import { inField, suitOf, type SurvivalConfig } from '../src/sim/survival';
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
const piece = (id: number, type: string, tx: number, tz: number): Building =>
  ({ id, type, tx, tz, rot: 0, built: 1, paid: {}, doors: [...(BUILD.blueprints[type].doors ?? [])] });
const run = (state: GameState, world: World, s: number): void => { for (let i = 0; i < Math.round(s / TICK_SECONDS); i++) step(state, world); };
/** A shelter, a corridor and (with `power`) a power unit; the explorer `gap` metres east of the shelter's edge. */
function base(state: GameState, power: boolean, gap: number): void {
  state.buildings.push(piece(1, 'shelter', 0, 0), piece(2, 'corridor', 1, 3));
  if (power) state.buildings.push(piece(3, 'power', 0, 6));
  const f = footprint(BUILD.blueprints.shelter, 0), p = state.players[0];
  p.x = g.x0 + f.w * g.tile + gap; p.z = g.z0 + 1 * g.tile; p.prevX = p.x; p.prevZ = p.z;
}

describe('suit charge', () => {
  it('drains 0.3 a second outside any field, from full', () => {
    const { state, world } = setup();
    run(state, world, 10);
    expect(state.players[0].suit).toBeCloseTo(100 - 10 * SV.suit.drain, 6);
  });

  it('refills inside a powered base field (8 m), not past it and not at an unpowered base', () => {
    const { state, world } = setup();
    base(state, true, 7.5);
    expect(inField(state, world, state.players[0])).toBe(true);
    state.players[0].suit = 50;
    run(state, world, 5);
    expect(state.players[0].suit).toBeCloseTo(50 + 5 * SV.suit.refill, 6);
    run(state, world, 30);
    expect(state.players[0].suit).toBe(100); // held at full

    const far = setup();
    base(far.state, true, 8.5);
    expect(inField(far.state, far.world, far.state.players[0])).toBe(false);

    const dark = setup();
    base(dark.state, false, 2);
    expect(inField(dark.state, dark.world, dark.state.players[0])).toBe(false);
    run(dark.state, dark.world, 10);
    expect(dark.state.players[0].suit).toBeCloseTo(97, 6);
  });

  it('an unfinished power unit gives no field', () => {
    const { state, world } = setup();
    base(state, true, 2);
    state.buildings[2].built = 0.5;
    expect(inField(state, world, state.players[0])).toBe(false);
  });

  it('at zero the explorer walks at ×0.6 and the charge stays at zero', () => {
    const { state, world } = setup();
    const p = state.players[0];
    run(state, world, 0.1);
    command(state, world, { type: 'walk', player: 'p1', dx: 1, dz: 0 });
    const x0 = p.x;
    run(state, world, 0.1);
    const full = p.x - x0;
    expect(full).toBeGreaterThan(0);
    p.suit = 0;
    const x1 = p.x;
    run(state, world, 0.1);
    expect(p.suit).toBe(0);
    expect(p.slow).toBe(SV.slowEmpty);
    expect((p.x - x1) / full).toBeCloseTo(SV.slowEmpty, 6);
  });

  it('a free world never drains and never slows', () => {
    const { state, world } = setup();
    state.running = false;
    command(state, world, { type: 'startFree', player: 'p1' });
    state.running = true;
    state.players[0].suit = 0; // even an empty suit does nothing there
    run(state, world, 20);
    expect(state.players[0].suit).toBe(0);
    expect(state.players[0].slow ?? 1).toBe(1);
  });

  it('an older state without suit reads as full and drains from there', () => {
    const { state, world } = setup();
    delete state.players[0].suit;
    expect(suitOf(state.players[0])).toBe(100);
    run(state, world, 1);
    expect(state.players[0].suit).toBeCloseTo(100 - SV.suit.drain, 6);
  });

  it('dev Fill meters fills the suit and marks the world dev used', () => {
    const { state, world } = setup();
    state.players[0].suit = 3;
    command(state, world, { type: 'fillMeters', player: 'p1' });
    expect(state.players[0].suit).toBe(100);
    expect(state.devUsed).toBe(true);
  });

  it('the data keeps all four rows and the numbers the spec names', () => {
    expect(SV).toMatchObject({ max: 100, lowAt: 25, slowLow: 0.85, slowEmpty: 0.6, suit: { drain: 0.3, refill: 4 }, field: { base: 8 } });
    expect(BUILD.blueprints.beacon.field).toBe(10); // the beacon's field lives on its blueprint (Build 39)
    expect(Object.keys(survival)).toEqual(expect.arrayContaining(['water', 'food', 'health']));
  });
});
