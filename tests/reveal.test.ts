// § reveal and zones (systems/map.md step 5, D-062, D-063): the per-player seen grid fills in as you walk; a locked
// zone is closed to walking behind its barrier until it opens; the dev cheats are sim commands.
import { describe, expect, it } from 'vitest';
import { createGrid, isClosed, tileCentre, tileOf } from '../src/sim/grid';
import { findPath, standable, type MoveConfig } from '../src/sim/path';
import { isSeen, revealAll, revealAround, seenBytes, seenCount } from '../src/sim/reveal';
import { command, createState, step } from '../src/sim/state';
import { bakeMap, recipeProblems, type MapRecipe } from '../src/world/map-load';
import { recipeOf } from '../src/world/maps';
import { barrierTiles, placeBarrier, ROCKFALL } from '../src/world/barrier';
import { paintLayer, tileInfo, MAP_COLOURS } from '../src/dev/map-draw';
import movement from '../src/data/movement.json';

const MOVE = movement.walk as MoveConfig;
const fresh = () => bakeMap(recipeOf('test')!); // its own grid: these tests open and close zones
const SALT = 2; // the test map's Salt Flats is zone 2, locked behind a rockfall

describe('seen grid (D-062)', () => {
  it('revealAround marks exactly the tiles within the radius, once', () => {
    const g = createGrid(40, 40, 2), p = { seen: new Uint8Array(0) };
    const added = revealAround(p, g, 0, 0, 10);
    expect(p.seen.length).toBe(seenBytes(g));
    let inside = 0;
    for (let tz = 0; tz < g.h; tz++) for (let tx = 0; tx < g.w; tx++) {
      const c = tileCentre(g, tx, tz), want = Math.hypot(c.x, c.z) <= 10;
      if (want) inside++;
      expect(isSeen(p.seen, g, tx, tz)).toBe(want);
    }
    expect(added).toBe(inside);
    expect(seenCount(p.seen)).toBe(inside);
    expect(revealAround(p, g, 0, 0, 10)).toBe(0);
  });
  it('revealAll sees every tile and no bit past the last one', () => {
    const g = createGrid(9, 7, 2), p = { seen: new Uint8Array(0) };
    revealAround(p, g, 0, 0, 3);
    expect(revealAll(p, g) + 0).toBeGreaterThan(0);
    expect(seenCount(p.seen)).toBe(63);
  });
  it('walking fills in the map around the explorer, per player, and the far corner stays unseen', () => {
    const map = fresh(), world = { grid: map.grid, move: MOVE }, g = map.grid;
    const s = createState(map.recipe.waterLevel, map.spawn);
    s.running = true;
    step(s, world);
    const p = s.players[0], first = seenCount(p.seen);
    const at = tileOf(g, p.x, p.z);
    expect(isSeen(p.seen, g, at.tx, at.tz)).toBe(true);
    expect(first).toBeGreaterThan(300);
    command(s, world, { type: 'walk', player: 'p1', dx: -1, dz: 0.2 });
    for (let i = 0; i < 60; i++) step(s, world);
    expect(seenCount(p.seen)).toBeGreaterThan(first + 100);
    expect(isSeen(p.seen, g, 0, 0)).toBe(false);
  });
  it('the revealAll dev command sees the whole map and marks the world dev used', () => {
    const map = fresh(), world = { grid: map.grid, move: MOVE };
    const s = createState(map.recipe.waterLevel, map.spawn);
    command(s, world, { type: 'revealAll', player: 'p1' });
    expect(seenCount(s.players[0].seen)).toBe(map.grid.w * map.grid.h);
    expect(s.devUsed).toBe(true);
    const t = createState(map.recipe.waterLevel, map.spawn);
    command(t, world, { type: 'revealAll', player: 'nobody' });
    expect(t.devUsed).toBe(false);
  });
});

describe('zones and barriers (D-063)', () => {
  it('a locked zone starts closed: its tiles cannot be stood on and a route into it stops at the edge', () => {
    const map = fresh(), g = map.grid;
    expect(g.closed[SALT]).toBe(1);
    expect(g.closed[1]).toBe(0);
    const goal = tileCentre(g, 110, 60);
    expect(g.zone[60 * g.w + 110]).toBe(SALT);
    expect(standable(g, MOVE, -100, 110, 60)).toBe(false);
    const r = findPath(g, MOVE, map.recipe.waterLevel, map.spawn.x, map.spawn.z, goal.x, goal.z);
    expect(r.reached).toBe(false);
    for (const q of r.points) { const t = tileOf(g, q.x, q.z); expect(isClosed(g, t.tx, t.tz)).toBe(false); }
  });
  it('a held direction stops at the barrier too', () => {
    const map = fresh(), world = { grid: map.grid, move: MOVE }, g = map.grid;
    const s = createState(map.recipe.waterLevel, map.spawn);
    s.running = true;
    command(s, world, { type: 'walk', player: 'p1', dx: 1, dz: 0 });
    for (let i = 0; i < 400; i++) step(s, world); // 120 m east: far past the edge if nothing stopped it
    const t = tileOf(g, s.players[0].x, s.players[0].z);
    expect(isClosed(g, t.tx, t.tz)).toBe(false);
  });
  it('opening the zone (setZoneOpen) lets the route through and removes the barrier', () => {
    const map = fresh(), world = { grid: map.grid, move: { ...MOVE, searchCap: 20000 } }, g = map.grid;
    const s = createState(map.recipe.waterLevel, map.spawn);
    const before = placeBarrier(map).length;
    expect(before).toBeGreaterThan(0);
    command(s, world, { type: 'setZoneOpen', player: 'p1', zone: SALT, open: true });
    expect(s.devUsed).toBe(true);
    expect(g.closed[SALT]).toBe(0);
    expect(placeBarrier(map)).toEqual([]);
    const goal = tileCentre(g, 96, 60);
    const r = findPath(g, world.move, map.recipe.waterLevel, map.spawn.x, map.spawn.z, goal.x, goal.z);
    expect(r.reached).toBe(true);
    command(s, world, { type: 'setZoneOpen', player: 'p1', zone: SALT, open: false });
    expect(placeBarrier(map).length).toBe(before);
    const bad = createState(0);
    command(bad, world, { type: 'setZoneOpen', player: 'p1', zone: 0, open: true });
    expect(bad.devUsed).toBe(false);
  });
  it('the barrier lines the closed side of the edge, seeded, a few boulders a tile', () => {
    const map = fresh(), g = map.grid, tiles = barrierTiles(g);
    expect(tiles.length).toBeGreaterThan(100); // the edge runs the whole height of the map
    for (const i of tiles) {
      const tx = i % g.w, tz = Math.floor(i / g.w);
      expect(isClosed(g, tx, tz)).toBe(true);
      expect([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => tx + dx >= 0 && tx + dx < g.w &&
        tz + dz >= 0 && tz + dz < g.h && !isClosed(g, tx + dx, tz + dz))).toBe(true);
    }
    const a = placeBarrier(map), b = placeBarrier(fresh());
    expect(a).toEqual(b);
    expect(a.length).toBe(tiles.length * ROCKFALL.perTile);
  });
  it('a locked zone needs a known barrier, and the spawn may not be in one', () => {
    const r = recipeOf('test')!;
    const noBarrier = { ...r, zones: r.zones.map((z) => ({ ...z, barrier: undefined })) } as MapRecipe;
    expect(recipeProblems(noBarrier).some((l) => l.includes('salt-flats needs a barrier'))).toBe(true);
    const lockedHome = { ...r, zones: r.zones.map((z) => ({ ...z, locked: true, barrier: 'rockfall' })) } as MapRecipe;
    expect(() => bakeMap(lockedHome)).toThrow(/spawn is in a locked zone/);
  });
});

describe('Map tab: Seen layer and inspector', () => {
  it('paints unseen tiles dark and seen ones by height; the inspector says seen and closed', () => {
    const map = fresh(), g = map.grid, p = { seen: new Uint8Array(0) };
    revealAround(p, g, map.spawn.x, map.spawn.z, 20);
    const px = new Uint8ClampedArray(g.w * g.h * 4);
    paintLayer(px, map, 'seen', -100, MOVE, undefined, p.seen);
    const s = tileOf(g, map.spawn.x, map.spawn.z), at = (tx: number, tz: number) => (tz * g.w + tx) * 4;
    expect([px[at(0, 0)], px[at(0, 0) + 1], px[at(0, 0) + 2]]).toEqual(MAP_COLOURS.unseen);
    expect([px[at(s.tx, s.tz)], px[at(s.tx, s.tz) + 1], px[at(s.tx, s.tz) + 2]]).not.toEqual(MAP_COLOURS.unseen);
    const info = Object.fromEntries(tileInfo(map, MOVE, -100, 110, 60, p.seen));
    expect(info.Zone).toBe('Salt Flats (closed)');
    expect(info.Seen).toBe('no');
    expect(Object.fromEntries(tileInfo(map, MOVE, -100, s.tx, s.tz, p.seen)).Seen).toBe('yes');
  });
});
