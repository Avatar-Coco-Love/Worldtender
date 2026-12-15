// § ladder (M3 step 5b, systems/floors.md, D-085, D-088): the ladder part goes on a tile of a finished ground room
// with a finished room over it; the upper floor has its own floor and walls; a route to the upper floor climbs the
// ladder (about 1 s, standing still); walking onto the ladder by keys climbs it; a floor taken away drops you down.
import { describe, expect, it } from 'vitest';
import { LADDER, tileCentre, tileOf } from '../src/sim/grid';
import { findPath, ladderAt, standable, walled, type MoveConfig } from '../src/sim/path';
import { makeNodes, type GatherConfig } from '../src/sim/gather';
import { ladderTarget, siteProblem, type BuildConfig } from '../src/sim/build';
import { command, createState, step, TICK_SECONDS, type GameState, type World } from '../src/sim/state';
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

/** A shelter (door to the front, +z) near the spawn with a storage room on top, built for free; `ladder`: one in the
 * shelter's middle tile. */
function base(ladder = true): { state: GameState; world: World; tx: number; tz: number } {
  g.blocked.fill(0); g.walls.fill(0); g.upper.floor.fill(0); g.upper.walls.fill(0); // the test map is shared
  const state = createState(map.recipe.waterLevel, map.spawn, makeNodes(placeNodes(map), GATHER));
  state.running = true;
  state.freeBuild = true;
  const world: World = { grid: g, move: MOVE, gather: GATHER, build: BUILD, spawn: map.spawn };
  const s = tileOf(g, map.spawn.x, map.spawn.z);
  for (let r = 3; r < 30; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const tx = s.tx + dx, tz = s.tz + dz;
    // the shelter and the walk-in strip in front of its door must be free
    if (siteProblem(state, g, BUILD, map.spawn, 'shelter', tx, tz, 0) || siteProblem(state, g, BUILD, map.spawn, 'shelter', tx, tz + 3, 0)) continue;
    command(state, world, { type: 'placeAt', player: 'p1', blueprint: 'shelter', tx, tz, rot: 0 });
    command(state, world, { type: 'placeAt', player: 'p1', blueprint: 'storage', tx, tz, rot: 0, level: 1 });
    if (ladder) command(state, world, { type: 'placeLadder', player: 'p1', id: state.buildings[0].id, tx: tx + 1, tz: tz + 1 });
    return { state, world, tx, tz };
  }
  throw new Error('no free site');
}
/** Run ticks until the player stands still with nothing left to walk (or `max` seconds pass); returns ticks spent
 * climbing. */
function walk(state: GameState, world: World, max = 60): number {
  const p = state.players[0];
  let climbing = 0;
  for (let i = 0; i < max / TICK_SECONDS; i++) {
    step(state, world);
    if (p.climb) climbing++;
    if (!p.path.length && !p.climb && p.dir.x === 0 && p.dir.z === 0) break;
  }
  return climbing;
}

describe('ladder part', () => {
  it('goes on a tile of a finished ground room with a finished room over it; paid and refunded with its room', () => {
    const { state, world, tx, tz } = base(false);
    expect(BUILD.blueprints.ladder).toMatchObject({ part: true, cost: { metal: 2 } });
    const [shelter, up] = state.buildings;
    expect(ladderTarget(BUILD, state.buildings, tx + 1, tz + 1)).toEqual({ id: shelter.id, why: '' });
    expect(ladderTarget(BUILD, state.buildings, tx - 1, tz)).toEqual({ id: -1, why: 'noRoom' });
    up.built = 0.5;
    expect(ladderTarget(BUILD, state.buildings, tx + 1, tz + 1).why).toBe('noRoomAbove');
    up.built = 1;
    state.freeBuild = false;
    state.players[0].pack = { metal: 3 };
    command(state, world, { type: 'placeLadder', player: 'p1', id: shelter.id, tx: tx + 1, tz: tz + 1 });
    expect(shelter.ladder).toEqual({ tx: tx + 1, tz: tz + 1 });
    expect(state.players[0].pack).toEqual({ metal: 1 });
    expect(shelter.paid.metal).toBe(2);
    command(state, world, { type: 'placeLadder', player: 'p1', id: shelter.id, tx: tx, tz: tz });
    expect(state.players[0].note).toBe('badSite'); // one ladder a room
    expect(ladderTarget(BUILD, state.buildings, tx, tz).why).toBe('hasLadder');
  });

  it('the upper floor gets its own floor and walls; the ladder tile joins the floors', () => {
    const { tx, tz } = base();
    expect(standable(g, MOVE, -100, tx + 1, tz + 1, 1)).toBe(true);
    expect(standable(g, MOVE, -100, tx - 1, tz + 1, 1)).toBe(false); // no floor beside the room upstairs
    expect(walled(g, tx, tz + 1, tx - 1, tz + 1, 1)).toBe(true); // its west wall
    expect(walled(g, tx + 1, tz + 2, tx + 1, tz + 3, 1)).toBe(true); // no door upstairs
    expect(walled(g, tx + 1, tz + 2, tx + 1, tz + 3, 0)).toBe(false); // the shelter's door below
    expect(ladderAt(g, tx + 1, tz + 1)).toBe(true);
    expect(g.upper.floor[(tz + 1) * g.w + tx + 1] & LADDER).toBe(LADDER);
  });
});

describe('walking upstairs', () => {
  it('a tap on the upper room routes in through the door, up the ladder (about 1 s) and back down again', () => {
    const { state, world, tx, tz } = base();
    const p = state.players[0], room = tileCentre(g, tx + 2, tz), out = tileCentre(g, tx + 1, tz + 5);
    const r = findPath(g, MOVE, state.water.level, p.x, p.z, room.x, room.z, 0, 1);
    expect(r.reached).toBe(true);
    const climb = r.points.findIndex((q) => q.level === 1);
    expect(climb).toBeGreaterThan(0);
    const foot = tileOf(g, r.points[climb - 1].x, r.points[climb - 1].z);
    expect([foot.tx, foot.tz]).toEqual([tx + 1, tz + 1]); // the ladder tile
    command(state, world, { type: 'moveTo', player: 'p1', x: room.x, z: room.z, level: 1 });
    const ticks = walk(state, world);
    expect(p.level).toBe(1);
    expect(ticks * TICK_SECONDS).toBeCloseTo(MOVE.climbSeconds ?? 1, 1);
    expect(Math.hypot(p.x - room.x, p.z - room.z)).toBeLessThan(0.01);
    expect(p.inBase).toBe(state.buildings[1].id); // in the upper room
    command(state, world, { type: 'moveTo', player: 'p1', x: out.x, z: out.z });
    expect(walk(state, world)).toBeGreaterThan(0); // climbed down
    expect(p.level).toBe(0);
    expect(Math.hypot(p.x - out.x, p.z - out.z)).toBeLessThan(0.01);
  });

  it('with no ladder the upper floor cannot be reached; keys onto the ladder climb; a floor taken away drops you', () => {
    const none = base(false), q = none.state.players[0], room = tileCentre(g, none.tx + 1, none.tz + 1);
    command(none.state, none.world, { type: 'moveTo', player: 'p1', x: room.x, z: room.z, level: 1 });
    walk(none.state, none.world);
    expect(q.level).toBe(0);

    const { state, world, tx, tz } = base();
    const p = state.players[0], inside = tileCentre(g, tx + 1, tz + 2);
    command(state, world, { type: 'moveTo', player: 'p1', x: inside.x, z: inside.z }); // just inside the door
    walk(state, world);
    expect(p.level).toBe(0);
    command(state, world, { type: 'walk', player: 'p1', dx: 0, dz: -1 }); // north, onto the ladder
    for (let i = 0; i < 20 && p.level === 0; i++) step(state, world);
    expect(p.level).toBe(1);
    command(state, world, { type: 'walk', player: 'p1', dx: 0, dz: 0 });
    command(state, world, { type: 'takeDown', player: 'p1', id: state.buildings[1].id });
    expect(state.buildings.length).toBe(1);
    step(state, world);
    expect(p.level).toBe(0); // back in the room below
    expect(ladderAt(g, tx + 1, tz + 1)).toBe(false); // the ladder leads nowhere now
  });
});
