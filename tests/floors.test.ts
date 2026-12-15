// § floors (M3 step 5a, systems/floors.md, D-085): an upper piece needs its whole footprint on finished ground pieces
// of one link; it shares that link (power, storage); a piece with something on it cannot be moved or taken down;
// upper pieces join only upper pieces, take no door and leave the ground's walls alone; old states read as ground.
import { describe, expect, it } from 'vitest';
import { tileOf } from '../src/sim/grid';
import { type MoveConfig } from '../src/sim/path';
import { makeNodes, type GatherConfig } from '../src/sim/gather';
import { levelOf, siteProblem, standingOn, type Building, type BuildConfig } from '../src/sim/build';
import { jointsOf, linksOf, syncWalls, wallBit } from '../src/sim/modules';
import { powerOf } from '../src/sim/power';
import { roomsOf } from '../src/sim/storage';
import { command, createState, type GameState, type World } from '../src/sim/state';
import { loadMap } from '../src/world/maps';
import { placeNodes } from '../src/world/nodes';
import movement from '../src/data/movement.json';
import resources from '../src/data/resources.json';
import blueprints from '../src/data/blueprints.json';

const GATHER: GatherConfig = { nodes: resources.nodes, pack: resources.pack, reach: resources.reach, standOff: resources.standOff };
const BUILD = { ...blueprints, packCapacity: resources.pack.capacity } as unknown as BuildConfig;
const MOVE = movement.walk as MoveConfig;
const map = loadMap('test');
const g = map.grid;

function setup(): { state: GameState; world: World } {
  g.blocked.fill(0); g.walls.fill(0); // the test map is shared between tests
  const state = createState(map.recipe.waterLevel, map.spawn, makeNodes(placeNodes(map), GATHER));
  state.running = true;
  state.freeBuild = true;
  return { state, world: { grid: g, move: MOVE, gather: GATHER, build: BUILD, spawn: map.spawn } };
}
const piece = (id: number, type: string, tx: number, tz: number, level = 0, built = 1): Building =>
  ({ id, type, tx, tz, rot: 0, built, paid: {}, doors: [], ...(level ? { level } : {}) });
const put = (state: GameState, world: World, blueprint: string, tx: number, tz: number, level = 0): void =>
  command(state, world, { type: 'placeAt', player: 'p1', blueprint, tx, tz, rot: 0, level });

/** A free strip near the spawn for a shelter, a corridor below it and a storage room below that (rot 0). */
function strip(state: GameState): { tx: number; tz: number } {
  const s = tileOf(g, map.spawn.x, map.spawn.z);
  for (let r = 3; r < 30; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const tx = s.tx + dx, tz = s.tz + dz;
    if (!siteProblem(state, g, BUILD, map.spawn, 'shelter', tx, tz, 0) && !siteProblem(state, g, BUILD, map.spawn, 'corridor', tx + 1, tz + 3, 0) &&
      !siteProblem(state, g, BUILD, map.spawn, 'power', tx, tz + 6, 0)) return { tx, tz };
  }
  throw new Error('no free strip');
}

describe('support', () => {
  it('an upper piece needs its whole footprint on finished ground pieces of one link', () => {
    const { state } = setup();
    expect(BUILD.levels).toBe(2);
    // a corridor beside the shelter (its openings face n and s, so it does not join), an unfinished room below
    state.buildings = [piece(1, 'shelter', 0, 0), piece(2, 'corridor', 3, 0), piece(3, 'storage', 0, 3, 0, 0.5)];
    const at = (type: string, tx: number, tz: number, level = 1): string => siteProblem(state, g, BUILD, null, type, tx, tz, 0, -1, level);
    expect(at('shelter', 0, 0)).toBe(''); // wholly on the shelter
    expect(at('corridor', 1, 0)).toBe('');
    expect(at('shelter', 1, 0)).toBe('noSupport'); // across two pieces that are not joined: two links
    expect(at('shelter', 0, 1)).toBe('noSupport'); // hangs over an unfinished room
    expect(at('shelter', 0, -1)).toBe('noSupport'); // hangs over nothing
    expect(at('shelter', 0, 0, 2)).toBe('unknown'); // one upper floor in M3
    state.buildings.push(piece(4, 'shelter', 0, 0, 1));
    expect(at('corridor', 1, 0)).toBe('inTheWay'); // the upper floor is taken there
    expect(at('corridor', 3, 0)).toBe(''); // the corridor next door is still free above
  });

  it('two ground rooms joined by a corridor carry one upper corridor across the joint', () => {
    const { state } = setup();
    state.buildings = [piece(1, 'shelter', 0, 0), piece(2, 'corridor', 1, 3), piece(3, 'storage', 0, 6)];
    expect(siteProblem(state, g, BUILD, null, 'corridor', 1, 1, 0, -1, 1)).toBe('');
    state.buildings.splice(1, 1); // no corridor: the rooms are two links
    expect(siteProblem(state, g, BUILD, null, 'shelter', 0, 2, 0, -1, 1)).toBe('noSupport');
  });

  it('old states read as ground, and an upper piece is placed through the command', () => {
    const { state, world } = setup();
    const s = strip(state);
    put(state, world, 'shelter', s.tx, s.tz);
    const old = state.buildings[0];
    expect(old.level).toBeUndefined();
    expect(levelOf(old)).toBe(0);
    put(state, world, 'shelter', s.tx + 3, s.tz + 3, 1); // over nothing: refused
    expect(state.buildings.length).toBe(1);
    expect(state.players[0].note).toBe('badSite');
    put(state, world, 'storage', s.tx, s.tz, 1);
    expect(state.buildings.length).toBe(2);
    const up = state.buildings[1];
    expect(up.level).toBe(1);
    expect(up.doors).toEqual([]); // no door to nowhere: the ladder (5b) is the way up
    command(state, world, { type: 'placeDoor', player: 'p1', id: up.id, opening: 0 });
    expect(up.doors).toEqual([]);
  });
});

describe('locks', () => {
  it('a piece with something on it cannot be moved or taken down; the upper piece can', () => {
    const { state, world } = setup();
    const s = strip(state);
    put(state, world, 'shelter', s.tx, s.tz);
    put(state, world, 'corridor', s.tx + 1, s.tz + 3);
    put(state, world, 'power', s.tx, s.tz + 6);
    put(state, world, 'storage', s.tx, s.tz, 1);
    const [shelter, , , up] = state.buildings;
    expect(standingOn(BUILD, state.buildings, shelter)).toEqual([up]);
    command(state, world, { type: 'takeDown', player: 'p1', id: shelter.id });
    expect(state.buildings).toContain(shelter);
    expect(state.players[0].note).toBe('onTop');
    command(state, world, { type: 'moveBuilding', player: 'p1', id: shelter.id, tx: s.tx - 4, tz: s.tz, rot: 0 });
    expect([shelter.tx, shelter.tz]).toEqual([s.tx, s.tz]);
    // the upper piece moves onto the power unit (same link through the corridor), then comes down
    command(state, world, { type: 'moveBuilding', player: 'p1', id: up.id, tx: s.tx, tz: s.tz + 6, rot: 0 });
    expect([up.tx, up.tz]).toEqual([s.tx, s.tz + 6]);
    command(state, world, { type: 'moveBuilding', player: 'p1', id: shelter.id, tx: s.tx, tz: s.tz, rot: 1 });
    expect(shelter.rot).toBe(1); // free again
    command(state, world, { type: 'takeDown', player: 'p1', id: up.id });
    expect(state.buildings).not.toContain(up);
  });
});

describe('link, power and walls', () => {
  it('an upper piece shares the link (and power) of what it stands on, joins only upper pieces and adds no ground walls', () => {
    const base = [piece(1, 'shelter', 0, 0), piece(2, 'corridor', 1, 3), piece(3, 'power', 0, 6)];
    const up = [piece(4, 'storage', 0, 0, 1), piece(5, 'corridor', 1, 3, 1)];
    const all = [...base, ...up], links = linksOf(BUILD, all);
    expect(new Set(all.map((b) => links.get(b.id))).size).toBe(1);
    expect(powerOf(BUILD, all, g.tile).powered.has(4)).toBe(true); // no cable: it stands on the powered link
    expect(powerOf(BUILD, all, g.tile).cables).toEqual([]);
    expect(roomsOf(BUILD, all, 1).map((b) => b.id)).toEqual([4]); // the shelter's link stores upstairs
    const joints = jointsOf(BUILD, all);
    expect(joints.get(4)?.get(0)).toBe(5); // the upper storage joins the upper corridor
    expect([...(joints.get(1)?.values() ?? [])]).toEqual([2]); // the shelter joins only the ground corridor
    syncWalls(g, BUILD, base);
    const before = [...g.walls];
    syncWalls(g, BUILD, all);
    expect([...g.walls]).toEqual(before); // the upper floor's walls wait for the ladder (5b)
    expect(g.walls[0] & wallBit(3)).toBeTruthy(); // the ground shelter is still walled
    g.walls.fill(0);
  });
});
