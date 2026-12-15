// § windows (M3 step 5c, systems/floors.md, D-085, D-089): the window part goes in a plain wall side of a finished
// piece on either floor (2 stone), not in an opening, not twice, not facing another piece; it moves with its piece,
// comes back with a take-down and stays a wall for walking.
import { describe, expect, it } from 'vitest';
import { tileOf } from '../src/sim/grid';
import { walled } from '../src/sim/path';
import { makeNodes, type GatherConfig } from '../src/sim/gather';
import { siteProblem, type BuildConfig } from '../src/sim/build';
import { windowSides, windowWhy, wallSidesOf } from '../src/sim/windows';
import { command, createState, type GameState, type World } from '../src/sim/state';
import { loadMap } from '../src/world/maps';
import { placeNodes } from '../src/world/nodes';
import movement from '../src/data/movement.json';
import resources from '../src/data/resources.json';
import blueprints from '../src/data/blueprints.json';
import type { MoveConfig } from '../src/sim/path';

const GATHER: GatherConfig = { nodes: resources.nodes, pack: resources.pack, reach: resources.reach, standOff: resources.standOff };
const BUILD = { ...blueprints, packCapacity: resources.pack.capacity } as unknown as BuildConfig;
const map = loadMap('test');
const g = map.grid;

/** A finished shelter (rot 0) near the spawn with room for a second one east of it, built for free. */
function base(): { state: GameState; world: World; tx: number; tz: number } {
  g.blocked.fill(0); g.walls.fill(0); g.upper.floor.fill(0); g.upper.walls.fill(0); // the test map is shared
  const state = createState(map.recipe.waterLevel, map.spawn, makeNodes(placeNodes(map), GATHER));
  state.running = true;
  state.freeBuild = true;
  const world: World = { grid: g, move: movement.walk as MoveConfig, gather: GATHER, build: BUILD, spawn: map.spawn };
  const s = tileOf(g, map.spawn.x, map.spawn.z);
  for (let r = 3; r < 30; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const tx = s.tx + dx, tz = s.tz + dz;
    if (siteProblem(state, g, BUILD, map.spawn, 'shelter', tx, tz, 0) || siteProblem(state, g, BUILD, map.spawn, 'shelter', tx + 3, tz + 1, 0)) continue;
    command(state, world, { type: 'placeAt', player: 'p1', blueprint: 'shelter', tx, tz, rot: 0 });
    return { state, world, tx, tz };
  }
  throw new Error('no free site');
}

describe('window part', () => {
  it('goes in a plain wall side of a finished piece for 2 stone, paid and refunded with it', () => {
    const { state, world, tx, tz } = base();
    expect(BUILD.blueprints.window).toMatchObject({ part: true, cost: { stone: 2 } });
    const [shelter] = state.buildings, p = state.players[0];
    const corner = windowSides(BUILD, state.buildings, tx, tz);
    expect(corner.map((s) => s.def)).toEqual([{ side: 'n', at: 0 }, { side: 'w', at: 0 }]);
    expect(corner.every((s) => s.why === '' && s.id === shelter.id)).toBe(true);
    expect(windowSides(BUILD, state.buildings, tx - 1, tz).map((s) => s.def)).toEqual([{ side: 'w', at: 0 }]); // from outside
    expect(windowSides(BUILD, state.buildings, tx + 1, tz + 1)).toEqual([]); // the middle tile has no wall
    expect(windowSides(BUILD, state.buildings, tx + 1, tz + 2)[0].why).toBe('opening'); // the door's side
    state.freeBuild = false;
    p.pack = { stone: 3 };
    command(state, world, { type: 'placeWindow', player: 'p1', id: shelter.id, side: 'n', at: 0 });
    expect(shelter.windows).toEqual([{ side: 'n', at: 0 }]);
    expect(p.pack).toEqual({ stone: 1 });
    expect(shelter.paid.stone).toBe(2); // built free, so only the window was paid
    command(state, world, { type: 'placeWindow', player: 'p1', id: shelter.id, side: 'w', at: 0 });
    expect(p.note).toBe('short');
    p.pack = { stone: 2 };
    command(state, world, { type: 'placeWindow', player: 'p1', id: shelter.id, side: 'n', at: 0 });
    expect(p.note).toBe('badSite'); // one window a wall side
    expect(windowWhy(BUILD, state.buildings, shelter, { side: 'n', at: 0 })).toBe('hasWindow');
    command(state, world, { type: 'placeWindow', player: 'p1', id: shelter.id, side: 'n', at: 1 });
    expect(p.note).toBe('badSite'); // an opening
    expect(p.pack).toEqual({ stone: 2 });
    expect(walled(g, tx, tz, tx, tz - 1, 0)).toBe(true); // still a wall for walking
    p.pack = {};
    command(state, world, { type: 'takeDown', player: 'p1', id: shelter.id });
    expect(state.buildings.length).toBe(0);
    expect(p.pack).toEqual({ stone: 2 }); // the window came back with it
  });

  it('not in an unfinished piece or facing another piece; on the upper floor too; it moves and turns with its piece', () => {
    const { state, world, tx, tz } = base();
    const [shelter] = state.buildings;
    state.freeBuild = false;
    state.players[0].pack = { stone: 8, fibre: 4 };
    command(state, world, { type: 'placeAt', player: 'p1', blueprint: 'shelter', tx: tx + 3, tz: tz + 1, rot: 0 });
    const next = state.buildings[1];
    expect(next.built).toBe(0);
    expect(windowWhy(BUILD, state.buildings, next, { side: 'n', at: 0 })).toBe('noWall');
    next.built = 1;
    // the shelter's east wall, last tile, faces the new shelter's west wall
    expect(windowWhy(BUILD, state.buildings, shelter, { side: 'e', at: 2 })).toBe('facesRoom');
    expect(windowWhy(BUILD, state.buildings, shelter, { side: 'e', at: 0 })).toBe('');
    state.freeBuild = true;
    command(state, world, { type: 'placeAt', player: 'p1', blueprint: 'storage', tx, tz, rot: 0, level: 1 });
    const up = state.buildings[2];
    expect(windowSides(BUILD, state.buildings, tx, tz, 1).map((s) => [s.id, s.why])).toEqual([[up.id, ''], [up.id, '']]);
    command(state, world, { type: 'placeWindow', player: 'p1', id: up.id, side: 'w', at: 2 });
    expect(up.windows).toEqual([{ side: 'w', at: 2 }]);
    command(state, world, { type: 'takeDown', player: 'p1', id: next.id });
    command(state, world, { type: 'placeWindow', player: 'p1', id: next.id, side: 'n', at: 0 }); // gone: nothing
    command(state, world, { type: 'placeWindow', player: 'p1', id: shelter.id, side: 's', at: 0 });
    command(state, world, { type: 'takeDown', player: 'p1', id: up.id });
    command(state, world, { type: 'moveBuilding', player: 'p1', id: shelter.id, tx: tx + 1, tz, rot: 1 });
    expect(shelter.rot).toBe(1);
    const sides = wallSidesOf(BUILD, state.buildings, shelter).filter((s) => s.why === 'hasWindow');
    expect(sides.map((s) => s.side)).toEqual([1]); // the front (s) turned a quarter faces +x
  });
});
