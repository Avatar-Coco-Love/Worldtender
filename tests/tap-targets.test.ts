// § forgiving taps and the action button (Build 49, D-118): the pure picking (snap radius, nearest target, a tap ray
// on a base's wall or roof lands inside it, B-040), the tap slack that no longer reaches through a wall (B-039), and
// what the action button offers where the explorer stands.
import { describe, expect, it } from 'vitest';
import { nearestTarget, rayBoxEntry, snapRadius, tapInside, type Box } from '../src/input/tap-targets';
import { tileCentre, tileOf } from '../src/sim/grid';
import { findPath, type MoveConfig } from '../src/sim/path';
import { makeNodes, type GatherConfig } from '../src/sim/gather';
import { nearbyAction } from '../src/sim/actions';
import { siteProblem, type BuildConfig } from '../src/sim/build';
import { command, createState, type GameState, type World } from '../src/sim/state';
import { loadMap } from '../src/world/maps';
import { placeNodes } from '../src/world/nodes';
import movement from '../src/data/movement.json';
import resources from '../src/data/resources.json';
import blueprints from '../src/data/blueprints.json';
import touch from '../src/data/touch.json';

const GATHER: GatherConfig = { nodes: resources.nodes, pack: resources.pack, reach: resources.reach, standOff: resources.standOff };
const BUILD = { ...blueprints, packCapacity: resources.pack.capacity } as unknown as BuildConfig;
const MOVE = movement.walk as MoveConfig;
const map = loadMap('test');
const g = map.grid;

/** A shelter (door on its +z side) with a storage room on top and a ladder in its middle tile, built for free, with
 * free ground behind it (−z) and in front of its door. */
function base(): { state: GameState; world: World & { build: BuildConfig }; tx: number; tz: number } {
  g.blocked.fill(0); g.walls.fill(0); g.upper.floor.fill(0); g.upper.walls.fill(0); // the test map is shared
  const state = createState(map.recipe.waterLevel, map.spawn, makeNodes(placeNodes(map), GATHER));
  state.running = true;
  state.freeBuild = true;
  const world = { grid: g, move: MOVE, gather: GATHER, build: BUILD, spawn: map.spawn };
  const s = tileOf(g, map.spawn.x, map.spawn.z);
  for (let r = 3; r < 30; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const tx = s.tx + dx, tz = s.tz + dz;
    if ([0, 3, -3].some((o) => siteProblem(state, g, BUILD, map.spawn, 'shelter', tx, tz + o, 0))) continue;
    command(state, world, { type: 'placeAt', player: 'p1', blueprint: 'shelter', tx, tz, rot: 0 });
    command(state, world, { type: 'placeAt', player: 'p1', blueprint: 'storage', tx, tz, rot: 0, level: 1 });
    command(state, world, { type: 'placeLadder', player: 'p1', id: state.buildings[0].id, tx: tx + 1, tz: tz + 1 });
    return { state, world, tx, tz };
  }
  throw new Error('no free site');
}

describe('forgiving taps: picking (pure)', () => {
  it('a finger gets the data radius (about 44 CSS px), a mouse a smaller one', () => {
    expect(snapRadius(touch.snap, 'touch')).toBe(touch.snap.touchPx);
    expect(snapRadius(touch.snap, 'pen')).toBe(touch.snap.touchPx);
    expect(snapRadius(touch.snap, 'mouse')).toBe(touch.snap.mousePx);
    expect(touch.snap.touchPx).toBeGreaterThanOrEqual(40);
    expect(touch.snap.mousePx).toBeLessThan(touch.snap.touchPx);
  });
  it('B-042: zoomed out, the radius covers at most maxMetres of ground, so a tap 2 m from the ladder walks', () => {
    // the overview at 390 px: about 9 CSS px per metre. A ladder seen from inside a shelter, a tap 2 m beside it.
    const ppm = 9, ladder = [{ points: [0.3, 1.3, 2.3].map((h) => ({ x: 200, y: 400 - h * ppm * 0.8 })), what: 'climb' }];
    const r = snapRadius(touch.snap, 'touch', ppm);
    expect(r).toBeLessThanOrEqual(ppm * 1.5);
    expect(nearestTarget(200 + 2 * ppm, 400, ladder, r)).toBeNull(); // the old 44 px climbed (failed on the old code)
    expect(nearestTarget(200 + 0.8 * ppm, 400, ladder, r)?.what).toBe('climb'); // on its tile it still snaps
    expect(snapRadius(touch.snap, 'touch', 60)).toBe(touch.snap.touchPx); // close up a fingertip is the cap
    expect(snapRadius(touch.snap, 'mouse', 60)).toBe(touch.snap.mousePx);
  });
  it('the nearest target point within the radius wins; none within it gives null', () => {
    const ts = [{ points: [{ x: 100, y: 100 }, { x: 100, y: 60 }], what: 'ladder' }, { points: [{ x: 130, y: 100 }], what: 'door' }];
    expect(nearestTarget(110, 100, ts, 44)).toEqual({ what: 'ladder', d: 10 });
    expect(nearestTarget(125, 100, ts, 44)).toEqual({ what: 'door', d: 5 });
    expect(nearestTarget(100, 50, ts, 44)).toEqual({ what: 'ladder', d: 10 }); // its upper point
    expect(nearestTarget(300, 300, ts, 44)).toBeNull();
    expect(nearestTarget(0, 0, [], 44)).toBeNull();
  });
  it('a ray meets a box where it enters it, or misses it', () => {
    const box: Box = { x0: 0, z0: 0, x1: 6, z1: 6, y0: 0, y1: 3.6, floor: 0.3 };
    expect(rayBoxEntry({ x: 3, y: 10, z: -10 }, { x: 0, y: -1, z: 1 }, box)).toBeCloseTo(10); // the front wall at z = 0
    expect(rayBoxEntry({ x: 20, y: 10, z: -10 }, { x: 0, y: -1, z: 1 }, box)).toBeNull();
    expect(rayBoxEntry({ x: 3, y: 2, z: 3 }, { x: 1, y: 0, z: 0 }, box)).toBe(0); // starts inside
  });
  it('a tap on the wall or roof lands inside the building, not on the ground behind it (B-040)', () => {
    const box: Box = { x0: 0, z0: 0, x1: 6, z1: 6, y0: -1, y1: 3.6, floor: 0.3 };
    // a low close view (13° down) aimed at the front wall: the ground behind is 13 m past it
    const o = { x: 3, y: 2 + 12 * Math.tan(0.23), z: -12 }, d = { x: 0, y: -Math.sin(0.23), z: Math.cos(0.23) };
    const groundT = (o.y - 0) / -d.y;
    expect(o.z + d.z * groundT).toBeGreaterThan(6); // the old tap: behind the building
    const hit = tapInside(o, d, [box], groundT, 1)!;
    expect(hit.index).toBe(0);
    expect(hit.x).toBeCloseTo(3);
    expect(hit.z).toBeGreaterThanOrEqual(1); expect(hit.z).toBeLessThanOrEqual(5);
    // the roof seen from above: the ray crosses the floor inside the footprint, so it lands there
    const down = tapInside({ x: 2, y: 30, z: 2 }, { x: 0, y: -1, z: 0.05 }, [box], 30, 1)!;
    expect(down.x).toBeCloseTo(2); expect(down.z).toBeCloseTo(2 + 0.05 * 29.7, 1);
    // ground in front of the building: the tap stays on the ground
    expect(tapInside(o, d, [box], 3, 1)).toBeNull();
  });
});

describe('tap slack and walls (B-039)', () => {
  it('a tap just inside a room\'s back wall walks round to the door and in, not to the outside of that wall', () => {
    const { tx, tz } = base();
    const behind = tileCentre(g, tx, tz - 1), x = g.x0 + (tx + 0.5) * g.tile;
    for (const off of [0.2, 0.5]) { // metres in from the back wall (within D-106's 0.75 m slack)
      const r = findPath(g, MOVE, map.recipe.waterLevel, behind.x, behind.z, x, g.z0 + tz * g.tile + off);
      const end = r.points[r.points.length - 1], t = tileOf(g, end.x, end.z);
      expect(r.reached).toBe(true);
      expect([t.tx - tx, t.tz - tz]).toEqual([0, 0]);
    }
  });
});

describe('action button: what is near', () => {
  const at = (s: GameState, x: number, z: number, level = 0): void => { Object.assign(s.players[0], { x, z, level, climb: null }); };
  it('Climb by the ladder, Climb down upstairs, Exit by the door inside, Enter outside it, nothing far off', () => {
    const { state, world, tx, tz } = base();
    const R = touch.actionReach, ladder = tileCentre(g, tx + 1, tz + 1), door = tileCentre(g, tx + 1, tz + 2), out = tileCentre(g, tx + 1, tz + 3);
    at(state, ladder.x + 0.3, ladder.z);
    expect(nearbyAction(state, world, state.players[0], R)).toMatchObject({ kind: 'climb', ...ladder, level: 1 });
    at(state, ladder.x, ladder.z - 1, 1);
    expect(nearbyAction(state, world, state.players[0], R)).toMatchObject({ kind: 'climbDown', ...ladder, level: 0 });
    at(state, door.x, door.z + 0.4);
    expect(nearbyAction(state, world, state.players[0], R)).toMatchObject({ kind: 'exit', ...out, level: 0 });
    at(state, out.x, out.z);
    expect(nearbyAction(state, world, state.players[0], R)).toMatchObject({ kind: 'enter', ...door, level: 0 }); // the middle is the ladder's
    at(state, out.x, out.z + 8);
    expect(nearbyAction(state, world, state.players[0], R)).toBeNull();
    const behind = tileCentre(g, tx + 1, tz - 1); // outside the back wall: no door there
    at(state, behind.x, behind.z);
    expect(nearbyAction(state, world, state.players[0], R)).toBeNull();
    Object.assign(state.players[0], { x: ladder.x, z: ladder.z, level: 0, climb: { to: 1, t: 0 } });
    expect(nearbyAction(state, world, state.players[0], R)).toBeNull(); // mid-climb
  });
  it('Enter walks in through the door and Climb climbs: the moveTo the button sends reaches the spot', () => {
    const { state, world, tx, tz } = base();
    const out = tileCentre(g, tx + 1, tz + 3);
    at(state, out.x, out.z);
    const a = nearbyAction(state, world, state.players[0], touch.actionReach)!;
    command(state, world, { type: 'moveTo', player: 'p1', x: a.x, z: a.z });
    const end = state.players[0].path[state.players[0].path.length - 1];
    expect(tileOf(g, end.x, end.z)).toEqual({ tx: tx + 1, tz: tz + 2 });
  });
});
