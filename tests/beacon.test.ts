// § beacon (M4 step 1b, systems/survival.md § Build 39, D-096): a finished beacon gives its own 10 m field with no
// power; an unfinished one gives none; standing in it refills the suit and keeps `lastBeacon`; it is built over 4 s
// like the rest and a take-down refunds it; it takes no cable, holds no upper piece, takes no window or ladder and
// goes on the ground floor only. Field rings: one per beacon, one per powered link.
import { describe, expect, it } from 'vitest';
import { tileOf } from '../src/sim/grid';
import { cornerFor, ladderTarget, pieceSupport, siteProblem, type Building, type BuildConfig } from '../src/sim/build';
import { powerOf } from '../src/sim/power';
import { wallSidesOf } from '../src/sim/windows';
import { command, createState, step, TICK_SECONDS, type GameState, type World } from '../src/sim/state';
import { beaconAt, fieldRings, inField, type SurvivalConfig } from '../src/sim/survival';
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

describe('the beacon', () => {
  it('is a 1 × 1 building with a 10 m field, metal 3 + fibre 2, no power draw', () => {
    expect(BUILD.blueprints.beacon).toMatchObject({ size: [1, 1], cost: { metal: 3, fibre: 2 }, field: 10 });
    expect(BUILD.blueprints.beacon.part).toBeUndefined();
    expect(BUILD.blueprints.beacon.draw).toBeUndefined();
  });

  it('a lone finished beacon gives a 10 m field with no power; it refills the suit and is kept as lastBeacon', () => {
    const { state, world } = setup();
    state.buildings.push(piece(7, 'beacon', 0, 0));
    stand(state, 0, 0, 9.5);
    expect(inField(state, world, state.players[0])).toBe(true);
    expect(beaconAt(state, world, state.players[0])?.id).toBe(7);
    state.players[0].suit = 40;
    run(state, world, 5);
    expect(state.players[0].suit).toBeCloseTo(40 + 5 * SV.suit.refill, 6);
    expect(state.players[0].lastBeacon).toBe(7);
    stand(state, 0, 0, 10.5); // past the field: drains, and the last beacon is still kept
    expect(inField(state, world, state.players[0])).toBe(false);
    run(state, world, 2);
    expect(state.players[0].suit).toBeLessThan(60);
    expect(state.players[0].lastBeacon).toBe(7);
  });

  it('an unfinished beacon gives no field', () => {
    const { state, world } = setup();
    state.buildings.push(piece(1, 'beacon', 0, 0, 0.6));
    stand(state, 0, 0, 1);
    expect(inField(state, world, state.players[0])).toBe(false);
    run(state, world, 1);
    expect(state.players[0].suit).toBeLessThan(100);
    expect(state.players[0].lastBeacon).toBeUndefined();
  });

  it('a free world keeps no lastBeacon (survival is off)', () => {
    const { state, world } = setup();
    state.mode = 'free';
    state.buildings.push(piece(1, 'beacon', 0, 0));
    stand(state, 0, 0, 1);
    run(state, world, 1);
    expect(state.players[0].lastBeacon).toBeUndefined();
  });

  it('is built over 4 s from the pack, and a take-down refunds it', () => {
    const { state, world } = setup();
    const s = tileOf(g, map.spawn.x, map.spawn.z);
    let at: { tx: number; tz: number } | null = null;
    for (let r = 3; r < 12 && !at; r++) for (let dx = -r; dx <= r && !at; dx++) {
      const c = cornerFor(BUILD.blueprints.beacon, 0, s.tx + dx, s.tz + r);
      if (!siteProblem(state, g, BUILD, map.spawn, 'beacon', c.tx, c.tz, 0) && !pieceSupport(g, BUILD, 'beacon', c.tx, c.tz, 0)?.legs.length) at = c; // no legs (Build 46)
    }
    expect(at).not.toBeNull();
    state.players[0].pack = { metal: 4, fibre: 2, stone: 1 };
    command(state, world, { type: 'placeAt', player: 'p1', blueprint: 'beacon', tx: at!.tx, tz: at!.tz, rot: 0 });
    expect(state.buildings).toHaveLength(1);
    expect(state.players[0].pack).toEqual({ metal: 1, stone: 1 });
    run(state, world, 60); // walk there and build
    const b = state.buildings[0];
    expect(b.built).toBe(1);
    expect(inField(state, world, state.players[0])).toBe(true);
    command(state, world, { type: 'takeDown', player: 'p1', id: b.id });
    expect(state.buildings).toHaveLength(0);
    expect(state.players[0].pack).toEqual({ metal: 4, fibre: 2, stone: 1 });
  });

  it('has its own cell: no cable, no upper piece on it, no window, no ladder, ground floor only', () => {
    const { state } = setup();
    // a powered base with a beacon one tile east of the shelter: within power reach, still no cable to it
    state.buildings.push(piece(1, 'shelter', 0, 0), piece(2, 'power', 0, 6), piece(3, 'corridor', 1, 3), piece(4, 'beacon', 4, 1));
    const pw = powerOf(BUILD, state.buildings, g.tile);
    expect(pw.powered.has(1)).toBe(true);
    expect(pw.powered.has(4)).toBe(false);
    expect(pw.cables.some((c) => c.to === 4 || c.from === 4)).toBe(false);
    expect(wallSidesOf(BUILD, state.buildings, state.buildings[3])).toEqual([]);
    expect(ladderTarget(BUILD, state.buildings, 4, 1).why).toBe('noRoom');
    expect(siteProblem(state, g, BUILD, null, 'corridor', 4, 1, 0, -1, 1)).toBe('noSupport');
    expect(siteProblem(state, g, BUILD, null, 'beacon', 1, 1, 0, -1, 1)).toBe('groundOnly');
  });

  it('field rings: one per beacon, one per powered link; none for an unpowered base', () => {
    const { state, world } = setup();
    state.buildings.push(piece(1, 'shelter', 0, 0), piece(3, 'corridor', 1, 3), piece(9, 'beacon', 20, 20));
    expect(fieldRings(state, world)).toEqual([{ beacon: true, x0: g.x0 + 40, z0: g.z0 + 40, x1: g.x0 + 42, z1: g.z0 + 42, r: 10 }]);
    state.buildings.push(piece(2, 'power', 0, 6));
    const rings = fieldRings(state, world);
    expect(rings).toHaveLength(2);
    expect(rings.find((r) => !r.beacon)).toEqual({ beacon: false, x0: g.x0, z0: g.z0, x1: g.x0 + 6, z1: g.z0 + 18, r: SV.field.base });
  });
});
