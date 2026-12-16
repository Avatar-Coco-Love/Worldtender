// § Random base (Build 37, systems/free-build.md § Build 37, D-092, D-094): each tap in a free world builds one whole
// base by the player's own rules, seeded by the map seed and the tap count.
import { describe, expect, it } from 'vitest';
import { type MoveConfig } from '../src/sim/path';
import { makeNodes, type GatherConfig } from '../src/sim/gather';
import { ladderTarget, levelOf, siteProblem, type BuildConfig, type Building } from '../src/sim/build';
import { jointsOf, linksOf, openingsOf } from '../src/sim/modules';
import { windowWhy } from '../src/sim/windows';
import type { PrefabRecipe } from '../src/sim/prefab';
import { command, createState, type GameState, type World } from '../src/sim/state';
import { loadMap } from '../src/world/maps';
import { placeNodes } from '../src/world/nodes';
import movement from '../src/data/movement.json';
import resources from '../src/data/resources.json';
import blueprints from '../src/data/blueprints.json';
import prefabs from '../src/data/prefabs.json';

const GATHER: GatherConfig = { nodes: resources.nodes, pack: resources.pack, reach: resources.reach, standOff: resources.standOff };
const BUILD = { ...blueprints, packCapacity: resources.pack.capacity } as unknown as BuildConfig;
const map = loadMap('test');

function setup(seed = map.recipe.seed, free = true): { state: GameState; world: World } {
  map.grid.blocked.fill(0); // the test map is shared between tests
  map.grid.walls.fill(0);
  map.grid.upper.floor.fill(0);
  map.grid.upper.walls.fill(0);
  const state = createState(map.recipe.waterLevel, map.spawn, makeNodes(placeNodes(map), GATHER));
  const world: World = { grid: map.grid, move: movement.walk as MoveConfig, gather: GATHER, build: BUILD, spawn: map.spawn,
    prefab: prefabs as unknown as PrefabRecipe, seed };
  if (free) command(state, world, { type: 'startFree', player: 'p1' });
  state.running = true;
  return { state, world };
}
const TAP = { type: 'randomBase', player: 'p1' } as const;
const shape = (bs: Building[]): string => JSON.stringify(bs.map((b) => [b.type, b.tx, b.tz, b.rot, b.level ?? 0, b.doors, b.ladder, b.windows]));

/** Every way a piece of `base` breaks the player's rules, one line each. */
function problems(s: GameState, w: World, base: Building[], whole = true): string[] {
  const out: string[] = [], cfg = BUILD;
  for (const b of base) {
    const why = siteProblem(s, w.grid, cfg, w.spawn!, b.type, b.tx, b.tz, b.rot, b.id, levelOf(b));
    if (why) out.push(`${b.type} #${b.id}: ${why}`);
    if (b.built !== 1 || Object.keys(b.paid).length) out.push(`${b.type} #${b.id} not finished and free`);
    for (const win of b.windows ?? []) {
      const keep = b.windows!;
      b.windows = keep.filter((x) => x !== win);
      const ww = windowWhy(cfg, s.buildings, b, win);
      b.windows = keep;
      if (ww) out.push(`window on ${b.type} #${b.id}: ${ww}`);
    }
    if (b.ladder) {
      const l = b.ladder;
      delete b.ladder;
      const lt = ladderTarget(cfg, s.buildings, l.tx, l.tz);
      b.ladder = l;
      if (lt.id !== b.id || lt.why) out.push(`ladder in ${b.type} #${b.id}: ${lt.why || 'other room'}`);
    }
    const ops = openingsOf(cfg, b).map((o) => o.index);
    if (b.doors.some((d) => !ops.includes(d)) || (levelOf(b) && b.doors.length)) out.push(`bad door on ${b.type} #${b.id}`);
  }
  const links = linksOf(cfg, s.buildings), ids = new Set(base.map((b) => links.get(b.id)));
  if (ids.size !== 1) out.push(`${ids.size} links`);
  const joints = jointsOf(cfg, s.buildings);
  if (!base.some((b) => b.doors.some((d) => !joints.get(b.id)?.has(d)))) out.push('no way in (no door in a free opening)');
  if (!whole) return out;
  const has = (t: string, lv = 0): boolean => base.some((b) => b.type === t && levelOf(b) === lv);
  for (const t of ['shelter', 'power', 'corridor', 'storage']) if (!has(t)) out.push(`no ${t}`);
  if (!base.some((b) => levelOf(b) === 1)) out.push('no upper room');
  if (!base.some((b) => b.ladder)) out.push('no ladder');
  if (base.length < prefabs.minPieces) out.push(`${base.length} pieces`);
  return out;
}

describe('Random base', () => {
  it('50 seeds on the test map: every base is legal by the rules, one link, with every kind and a way in', () => {
    const bad: string[] = [];
    for (let seed = 1; seed <= 50; seed++) {
      const { state, world } = setup(seed);
      command(state, world, TAP);
      const p = state.players[0];
      if (p.note !== 'prefab' || !state.buildings.length) { bad.push(`seed ${seed}: note ${p.note}`); continue; }
      if (p.placed !== state.buildings.length) bad.push(`seed ${seed}: placed ${p.placed} of ${state.buildings.length}`);
      for (const line of problems(state, world, state.buildings)) bad.push(`seed ${seed}: ${line}`);
    }
    expect(bad).toEqual([]);
  });

  it('the same seed gives the same base; the next tap a new one, legal and apart', () => {
    const a = setup(7), b = setup(7);
    command(a.state, a.world, TAP);
    const first = shape(a.state.buildings);
    command(b.state, b.world, TAP);
    expect(shape(b.state.buildings)).toBe(first);
    const n = a.state.buildings.length;
    command(a.state, a.world, TAP);
    expect(a.state.prefabs).toBe(2);
    const second = a.state.buildings.slice(n);
    expect(second.length).toBeGreaterThanOrEqual(prefabs.minPieces);
    expect(shape(second)).not.toBe(first);
    const links = linksOf(BUILD, a.state.buildings);
    expect(new Set(a.state.buildings.slice(0, n).map((x) => links.get(x.id))).size).toBe(1);
    expect(problems(a.state, a.world, second, false)).toEqual([]); // legal and one link; the open ground near is taken
    expect(links.get(second[0].id)).not.toBe(links.get(a.state.buildings[0].id));
  });

  it('is refused in the story world', () => {
    const { state, world } = setup(map.recipe.seed, false);
    command(state, world, TAP);
    expect(state.buildings).toHaveLength(0);
    expect(state.prefabs).toBe(0);
  });

  it('where nothing fits, nothing is built and the note says so', () => {
    const { state, world } = setup();
    state.water.level = 1e4; // every tile under water
    command(state, world, TAP);
    expect(state.buildings).toHaveLength(0);
    expect(state.players[0].note).toBe('noRoom');
    expect(state.prefabs).toBe(1);
  });
});
