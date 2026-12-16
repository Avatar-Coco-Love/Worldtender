// § gather (M3 step 1, D-072): node placement, walking to a node and gathering, the pack's capacity, regrowth, the
// dev cheats, and bots (a steady one and a novice) over many map seeds.
import { describe, expect, it } from 'vitest';
import { groundAt, slopeAt } from '../src/sim/grid';
import { gatheringAt, makeNodes, packCount, type GatherConfig } from '../src/sim/gather';
import type { MoveConfig } from '../src/sim/path';
import { command, createState, step, TICK_SECONDS, type GameState, type World } from '../src/sim/state';
import { bakeMap, type GameMap } from '../src/world/map-load';
import { loadMap, recipeOf } from '../src/world/maps';
import { makeRng } from '../src/world/noise';
import { NODE_PLACE, placeNodes, placeNodesInChunk } from '../src/world/nodes';
import movement from '../src/data/movement.json';
import resources from '../src/data/resources.json';

const GATHER: GatherConfig = { nodes: resources.nodes, pack: resources.pack, reach: resources.reach, standOff: resources.standOff };
const MOVE = movement.walk as MoveConfig;

function setup(map: GameMap = loadMap('test')): { state: GameState; world: World; map: GameMap } {
  const state = createState(map.recipe.waterLevel, map.spawn, makeNodes(placeNodes(map), GATHER));
  state.running = true;
  return { state, world: { grid: map.grid, move: MOVE, gather: GATHER }, map };
}
const ticks = (s: number): number => Math.ceil(s / TICK_SECONDS);
const run = (state: GameState, world: World, n: number): void => { for (let i = 0; i < n; i++) step(state, world); };
const me = (state: GameState) => state.players[0];
/** Nodes nearest the player first. */
const byDistance = (state: GameState) => state.nodes.slice()
  .sort((a, b) => Math.hypot(a.x - me(state).x, a.z - me(state).z) - Math.hypot(b.x - me(state).x, b.z - me(state).z));

describe('node placement', () => {
  const map = loadMap('test');
  it('is the same every time, and moves with another seed', () => {
    expect(placeNodes(map)).toEqual(placeNodes(map));
    const other = bakeMap({ ...recipeOf('test')!, seed: 8 });
    expect(placeNodes(other)).not.toEqual(placeNodes(map));
  });
  it('every kind has a config, nodes sit on dry, gentle ground, clear of the spawn and of each other', () => {
    const spots = placeNodes(map), r = map.recipe;
    for (const rule of r.nodes) {
      expect(GATHER.nodes[rule.type], rule.type).toBeDefined();
      expect(spots.filter((s) => s.type === rule.type).length, rule.type).toBeGreaterThan(10);
    }
    for (const s of spots) {
      const rule = r.nodes.find((n) => n.type === s.type)!;
      expect(groundAt(map.grid, s.x, s.z)).toBeGreaterThanOrEqual(r.waterLevel + rule.aboveWater);
      expect(slopeAt(map.grid, s.x, s.z)).toBeLessThanOrEqual(rule.maxSlope);
      expect(Math.hypot(s.x - map.spawn.x, s.z - map.spawn.z)).toBeGreaterThanOrEqual(NODE_PLACE.clearSpawn);
    }
    // at least one of each kind within a short walk of the spawn, so a new player finds them
    for (const kind of Object.keys(GATHER.nodes)) {
      expect(spots.some((s) => s.type === kind && Math.hypot(s.x - map.spawn.x, s.z - map.spawn.z) < 30), kind).toBe(true);
    }
  });
  it('each chunk is placed on its own: one chunk alone gives the same spots as in the whole map', () => {
    const all = placeNodes(map);
    expect(placeNodesInChunk(map, 5).every((s) => all.some((a) => a.x === s.x && a.z === s.z))).toBe(true);
  });
});

describe('gathering', () => {
  it('a tap on a node walks there, stops short of it, then gathers it empty into the pack', () => {
    const { state, world } = setup();
    const n = byDistance(state)[0], t = GATHER.nodes[n.type];
    command(state, world, { type: 'gatherAt', player: 'p1', node: n.id });
    const end = me(state).target!;
    expect(Math.hypot(end.x - n.x, end.z - n.z)).toBeCloseTo(GATHER.standOff, 3);
    run(state, world, ticks(60));
    expect(me(state).target).toBeNull();
    expect(Math.hypot(me(state).x - n.x, me(state).z - n.z)).toBeLessThanOrEqual(GATHER.reach);
    expect(me(state).pack[n.type]).toBe(t.amount);
    expect(n.amount).toBe(0);
    expect(me(state).gather).toBeNull();
    expect(me(state).note).toBe('done');
  });
  it('with the camera view, it stands beside the node, square to the view, so it does not hide it (B-017)', () => {
    let beside = 0, tries = 0;
    for (const view of [{ x: -0.7, z: -0.7 }, { x: 0.3, z: -1 }]) {
      for (const n0 of byDistance(setup().state).slice(0, 8)) {
        const { state, world } = setup();
        const n = state.nodes[n0.id];
        command(state, world, { type: 'gatherAt', player: 'p1', node: n.id, view });
        const end = me(state).target!;
        tries++;
        const dx = end.x - n.x, dz = end.z - n.z, len = Math.hypot(view.x, view.z);
        if (Math.abs(Math.hypot(dx, dz) - GATHER.standOff) < 1e-3 && Math.abs((dx * view.x + dz * view.z) / len) < 1e-3) beside++;
        run(state, world, ticks(40));
        expect(n.amount, `node ${n.id}`).toBeLessThan(n.max); // it still gathers from there
      }
    }
    expect(beside).toBeGreaterThanOrEqual(tries - 2);
  });
  it('takes one unit per gatherSeconds, facing the node', () => {
    const { state, world } = setup();
    const n = byDistance(state)[0], t = GATHER.nodes[n.type];
    command(state, world, { type: 'gatherAt', player: 'p1', node: n.id });
    let guard = 0;
    while (!gatheringAt(me(state), state.nodes) && guard++ < 1000) step(state, world);
    expect(me(state).gather!.progress).toBeCloseTo(TICK_SECONDS, 9); // the arriving tick already works
    run(state, world, ticks(t.gatherSeconds) - 2);
    expect(packCount(me(state))).toBe(0);
    step(state, world);
    expect(packCount(me(state))).toBe(1);
    const face = Math.atan2(n.x - me(state).x, n.z - me(state).z);
    expect(Math.abs(Math.atan2(Math.sin(me(state).heading - face), Math.cos(me(state).heading - face)))).toBeLessThan(1e-6);
  });
  it('stops when the pack is full, and never goes over', () => {
    const { state, world } = setup();
    const n = byDistance(state)[0];
    me(state).pack = { stone: GATHER.pack.capacity - 1 };
    command(state, world, { type: 'gatherAt', player: 'p1', node: n.id });
    run(state, world, ticks(60));
    expect(packCount(me(state))).toBe(GATHER.pack.capacity);
    expect(n.amount).toBe(n.max - 1);
    expect(me(state).note).toBe('full');
  });
  it('walking away ends the errand; nothing is gathered while the sim is paused', () => {
    const { state, world } = setup();
    const n = byDistance(state)[0];
    command(state, world, { type: 'gatherAt', player: 'p1', node: n.id });
    command(state, world, { type: 'walk', player: 'p1', dx: 1, dz: 0 });
    expect(me(state).gather).toBeNull();
    state.running = false;
    command(state, world, { type: 'gatherAt', player: 'p1', node: n.id });
    expect(me(state).gather).toBeNull();
    command(state, world, { type: 'gatherAt', player: 'nobody', node: n.id }); // ignored, no crash
    command(state, world, { type: 'gatherAt', player: 'p1', node: 99999 });
  });
  it('a node regrows one unit per regrowSeconds, up to its full amount', () => {
    const { state, world } = setup();
    const n = state.nodes[0], t = GATHER.nodes[n.type];
    n.amount = 0;
    run(state, world, ticks(t.regrowSeconds) - 1);
    expect(n.amount).toBe(0);
    step(state, world);
    expect(n.amount).toBe(1);
    run(state, world, ticks(t.regrowSeconds * (n.max + 3)));
    expect(n.amount).toBe(n.max);
  });
  it('the same commands give the same world (determinism)', () => {
    const play = (): string => {
      const { state, world } = setup();
      for (const n of byDistance(state).slice(0, 3)) {
        command(state, world, { type: 'gatherAt', player: 'p1', node: n.id });
        run(state, world, ticks(25));
      }
      return JSON.stringify({ pack: me(state).pack, x: me(state).x, z: me(state).z, nodes: state.nodes.map((n) => n.amount) });
    };
    expect(play()).toBe(play());
  });
});

describe('dev cheats', () => {
  it('fill pack, empty pack and regrow all are sim commands that mark the world', () => {
    const { state, world } = setup();
    command(state, world, { type: 'fillPack', player: 'p1' });
    expect(packCount(me(state))).toBe(GATHER.pack.capacity);
    expect(Object.keys(me(state).pack).sort()).toEqual(Object.keys(GATHER.nodes).sort());
    expect(state.devUsed).toBe(true);
    command(state, world, { type: 'emptyPack', player: 'p1' });
    expect(packCount(me(state))).toBe(0);
    state.nodes.forEach((n) => { n.amount = 0; });
    command(state, world, { type: 'regrowAll', player: 'p1' });
    expect(state.nodes.every((n) => n.amount === n.max)).toBe(true);
  });
});

// § bots: evidence, not players. The steady bot goes to the nearest node with something left; the novice taps
// nodes at random, far or near, and walks off half-way now and then. Over 12 seeds of the test map.
describe('bots over many seeds', () => {
  const SEEDS = Array.from({ length: 12 }, (_, i) => 100 + i);
  const maps = SEEDS.map((seed) => bakeMap({ ...recipeOf('test')!, seed }));
  it('a steady bot fills the pack within 4 sim minutes on every seed', () => {
    const slow: string[] = [];
    maps.forEach((map, i) => {
      const { state, world } = setup(map);
      const tried = new Set<number>();
      let t = 0;
      while (packCount(me(state)) < GATHER.pack.capacity && t < ticks(240)) {
        if (!me(state).gather) {
          const n = byDistance(state).find((q) => q.amount > 0 && !tried.has(q.id));
          if (!n) break;
          tried.add(n.id); // an unreachable node is not tried again
          command(state, world, { type: 'gatherAt', player: 'p1', node: n.id });
        }
        step(state, world); t++;
      }
      if (packCount(me(state)) < GATHER.pack.capacity) slow.push(`seed ${SEEDS[i]}: ${packCount(me(state))} after ${t} ticks`);
    });
    expect(slow).toEqual([]);
  });
  it('a novice never breaks the rules: pack within capacity, amounts within 0..max', () => {
    const problems: string[] = [];
    maps.forEach((map, i) => {
      const { state, world } = setup(map);
      const rnd = makeRng(SEEDS[i], 501);
      for (let k = 0; k < 40; k++) {
        const n = state.nodes[Math.floor(rnd() * state.nodes.length)];
        command(state, world, { type: 'gatherAt', player: 'p1', node: n.id });
        run(state, world, Math.floor(rnd() * 80));
        if (rnd() < 0.3) command(state, world, { type: 'walk', player: 'p1', dx: rnd() - 0.5, dz: rnd() - 0.5 });
        if (packCount(me(state)) > GATHER.pack.capacity) problems.push(`seed ${SEEDS[i]}: pack ${packCount(me(state))}`);
        const bad = state.nodes.find((q) => q.amount < 0 || q.amount > q.max);
        if (bad) problems.push(`seed ${SEEDS[i]}: node ${bad.id} at ${bad.amount}`);
      }
    });
    expect(problems).toEqual([]);
  }, 20000); // many seeds: ~2 s locally, past 5 s on a slow CI runner (B-038)
});
