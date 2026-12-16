// § free build (Build 36, systems/free-build.md, D-090, D-091, D-094): the title's Free build choice makes the page's
// one world a free one before its first tick; the story world keeps its costs.
import { describe, expect, it } from 'vitest';
import { tileOf } from '../src/sim/grid';
import { type MoveConfig } from '../src/sim/path';
import { makeNodes, type GatherConfig } from '../src/sim/gather';
import { cornerFor, siteProblem, type BuildConfig } from '../src/sim/build';
import { seenCount } from '../src/sim/reveal';
import { survivalOn } from '../src/sim/mode';
import { command, createState, step, type GameState, type World } from '../src/sim/state';
import { loadMap } from '../src/world/maps';
import { placeNodes } from '../src/world/nodes';
import movement from '../src/data/movement.json';
import resources from '../src/data/resources.json';
import blueprints from '../src/data/blueprints.json';

const GATHER: GatherConfig = { nodes: resources.nodes, pack: resources.pack, reach: resources.reach, standOff: resources.standOff };
const BUILD = { ...blueprints, packCapacity: resources.pack.capacity } as unknown as BuildConfig;
const map = loadMap('test');

function setup(): { state: GameState; world: World } {
  map.grid.blocked.fill(0); // the test map is shared between tests
  map.grid.walls.fill(0);
  const state = createState(map.recipe.waterLevel, map.spawn, makeNodes(placeNodes(map), GATHER));
  return { state, world: { grid: map.grid, move: movement.walk as MoveConfig, gather: GATHER, build: BUILD, spawn: map.spawn } };
}
const FREE = { type: 'startFree', player: 'p1' } as const;

/** The nearest valid shelter corner to the spawn. */
function site(state: GameState): { tx: number; tz: number } {
  const s = tileOf(map.grid, map.spawn.x, map.spawn.z);
  for (let r = 0; r <= 12; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    const c = cornerFor(BUILD.blueprints.shelter, 0, s.tx + dx, s.tz + dz);
    if (!siteProblem(state, map.grid, BUILD, map.spawn, 'shelter', c.tx, c.tz, 0)) return c;
  }
  throw new Error('no shelter site near the spawn');
}

describe('free build mode', () => {
  it('a new world is the story; startFree before the first tick makes it free, seen whole, not dev used', () => {
    const { state, world } = setup();
    expect(state.mode).toBe('story');
    expect(survivalOn(state)).toBe(true);
    command(state, world, FREE);
    expect(state.mode).toBe('free');
    expect(state.freeBuild).toBe(true);
    expect(seenCount(state.players[0].seen)).toBe(map.grid.w * map.grid.h);
    expect(state.devUsed).toBe(false);
    expect(survivalOn(state)).toBe(false);
  });

  it('startFree is refused once the world has run', () => {
    const { state, world } = setup();
    state.running = true;
    step(state, world);
    command(state, world, FREE);
    expect(state.mode).toBe('story');
    expect(state.freeBuild).toBe(false);
    expect(seenCount(state.players[0].seen)).toBeLessThan(map.grid.w * map.grid.h);
  });

  it('a free world places a finished shelter with nothing paid from an empty pack; the story world needs the stone', () => {
    const free = setup();
    command(free.state, free.world, FREE);
    free.state.running = true;
    free.state.players[0].pack = {};
    const at = site(free.state);
    command(free.state, free.world, { type: 'placeAt', player: 'p1', blueprint: 'shelter', tx: at.tx, tz: at.tz, rot: 0 });
    expect(free.state.buildings).toHaveLength(1);
    expect(free.state.buildings[0].built).toBe(1);
    expect(free.state.buildings[0].paid).toEqual({});

    const story = setup();
    story.state.running = true;
    story.state.players[0].pack = {};
    command(story.state, story.world, { type: 'placeAt', player: 'p1', blueprint: 'shelter', tx: at.tx, tz: at.tz, rot: 0 });
    expect(story.state.buildings).toHaveLength(0);
  });

  it('the dev cheat cannot turn free build off in a free world (it still can in the story)', () => {
    const { state, world } = setup();
    command(state, world, FREE);
    command(state, world, { type: 'setFreeBuild', player: 'p1', on: false });
    expect(state.freeBuild).toBe(true);
    expect(state.devUsed).toBe(false);
    const story = setup();
    command(story.state, story.world, { type: 'setFreeBuild', player: 'p1', on: true });
    command(story.state, story.world, { type: 'setFreeBuild', player: 'p1', on: false });
    expect(story.state.freeBuild).toBe(false);
  });
});
