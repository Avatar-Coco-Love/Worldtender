// § slopes (Build 46, systems/slopes.md, D-110 to D-113): on a hand-made grid. Flat → no legs; a small spread fills
// down; an even 3 m slope gets legs under the edge corners deeper than the 1.2 m slab, costing metal per metre
// (rounded up); past 4.8 m it is too steep. Placing pays base + extra and a take-down refunds both; free build pays
// nothing; short on the extra places nothing; a move to flatter ground gives the difference back.
import { describe, expect, it } from 'vitest';
import { createGrid, type Grid } from '../src/sim/grid';
import { siteProblem, type BuildConfig } from '../src/sim/build';
import { supportFor } from '../src/sim/slopes';
import { command, createState, type GameState, type World } from '../src/sim/state';
import type { MoveConfig } from '../src/sim/path';
import movement from '../src/data/movement.json';
import resources from '../src/data/resources.json';
import blueprints from '../src/data/blueprints.json';

const BUILD = { ...blueprints, packCapacity: resources.pack.capacity } as unknown as BuildConfig;
const S = BUILD.slopes;

/** 24 × 24 tiles of 2 m: corners west of cx = 12 fall `per` metres per tile toward the west; the rest is flat. */
function slope(per: number): Grid {
  const g = createGrid(24, 24, 2);
  for (let cz = 0; cz <= 24; cz++) for (let cx = 0; cx <= 24; cx++) g.heights[cz * 25 + cx] = cx < 12 ? -(12 - cx) * per : 0;
  return g;
}
function setup(per: number): { state: GameState; world: World; g: Grid } {
  const g = slope(per), state = createState(-100, { x: 20, z: 20 });
  state.running = true;
  return { state, g, world: { grid: g, move: movement.walk as MoveConfig, build: BUILD } };
}
const place = (s: GameState, w: World, tx: number): void =>
  command(s, w, { type: 'placeAt', player: 'p1', blueprint: 'shelter', tx, tz: 4, rot: 0 });

describe('support bands', () => {
  it('flat ground: no legs, nothing extra; a 1.0 m spread fills down, still no legs', () => {
    const flat = supportFor(slope(1), S, 14, 4, 3, 3);
    expect(flat).toMatchObject({ spread: 0, fill: 0, legs: [], legMetres: 0, extra: {}, steep: false });
    const small = supportFor(slope(1 / 3), S, 3, 4, 3, 3);
    expect(small.spread).toBeCloseTo(1, 5);
    expect(small.fill).toBeCloseTo(1, 5);
    expect(small.legs).toEqual([]);
    expect(small.extra).toEqual({});
  });
  it('an even 3 m slope: legs only under edge corners deeper than the slab, exact metres, metal rounded up', () => {
    const s = supportFor(slope(1), S, 3, 4, 3, 3); // gaps 3, 2, 1, 0 m across the room's four corner columns
    expect(s.spread).toBe(3);
    expect(s.fill).toBe(1.2);
    expect(s.legs.length).toBe(6); // the low column's 4 corners and the next column's 2 edge corners (inner ones: none)
    expect(s.legs.every((l) => l.cx === 3 || ((l.cz === 4 || l.cz === 7) && l.cx === 4))).toBe(true);
    expect(s.legMetres).toBeCloseTo(4 * 1.8 + 2 * 0.8, 5); // 8.8 m
    expect(s.extra).toEqual({ metal: 3 }); // ceil(8.8 × 0.25)
    expect(supportFor(slope(1.6), S, 3, 4, 3, 3).extra).toEqual({ metal: 5 }); // the spec's 4.8 m room: 19.2 leg-m
    expect(supportFor(slope(0.8), S, 3, 4, 3, 3).extra).toEqual({ metal: 2 }); // 2.4 m: 5.6 leg-m
  });
  it('the site rule: 3 m is fine (the old 1.2 m rule refused it), 5 m is too steep', () => {
    const a = setup(1), b = setup(5 / 3);
    expect(siteProblem(a.state, a.g, BUILD, null, 'shelter', 3, 4, 0)).toBe('');
    expect(supportFor(b.g, S, 3, 4, 3, 3).steep).toBe(true);
    expect(siteProblem(b.state, b.g, BUILD, null, 'shelter', 3, 4, 0)).toBe('steep');
  });
});

describe('paying for support', () => {
  it('placing at 3 m pays base + extra; a take-down refunds both', () => {
    const { state, world } = setup(1), p = state.players[0];
    p.pack = { stone: 8, fibre: 4, metal: 3 };
    place(state, world, 3);
    expect(state.buildings.length).toBe(1);
    expect(state.buildings[0].paid).toEqual({ stone: 8, fibre: 4, metal: 3 });
    expect(p.pack).toEqual({});
    command(state, world, { type: 'takeDown', player: 'p1', id: state.buildings[0].id });
    expect(state.buildings.length).toBe(0);
    expect(p.pack).toEqual({ stone: 8, fibre: 4, metal: 3 });
  });
  it('free build pays nothing; short on the extra → short, nothing placed', () => {
    const a = setup(1);
    a.state.freeBuild = true;
    place(a.state, a.world, 3);
    expect(a.state.buildings[0].paid).toEqual({});
    const b = setup(1), p = b.state.players[0];
    p.pack = { stone: 8, fibre: 4, metal: 2 };
    place(b.state, b.world, 3);
    expect(b.state.buildings.length).toBe(0);
    expect(p.note).toBe('short');
    expect(p.pack).toEqual({ stone: 8, fibre: 4, metal: 2 });
  });
  it('a move to flat ground gives the extra back; moving back onto the slope pays it again', () => {
    const { state, world } = setup(1), p = state.players[0];
    p.pack = { stone: 8, fibre: 4, metal: 3 };
    place(state, world, 3);
    const id = state.buildings[0].id;
    command(state, world, { type: 'moveBuilding', player: 'p1', id, tx: 14, tz: 4, rot: 0 });
    expect(state.buildings[0].tx).toBe(14);
    expect(state.buildings[0].paid).toEqual({ stone: 8, fibre: 4 });
    expect(p.pack).toEqual({ metal: 3 });
    command(state, world, { type: 'moveBuilding', player: 'p1', id, tx: 3, tz: 4, rot: 0 });
    expect(state.buildings[0].paid).toEqual({ stone: 8, fibre: 4, metal: 3 });
    command(state, world, { type: 'moveBuilding', player: 'p1', id, tx: 14, tz: 4, rot: 0 });
    p.pack = {};
    command(state, world, { type: 'moveBuilding', player: 'p1', id, tx: 3, tz: 4, rot: 0 }); // nothing to pay with
    expect(state.buildings[0].tx).toBe(14);
    expect(p.note).toBe('short');
  });
});
