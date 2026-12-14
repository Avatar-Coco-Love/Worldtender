// § map tab (dev T3, systems/map.md step 4): the setWaterLevel dev command, flooded counts, walk cost per tile,
// and the flat map's layers and tile inspector (painted in Node: no DOM needed).
import { describe, expect, it } from 'vitest';
import { createGrid, floodedCount, floodedInChunk, chunkCount, isFlooded, tileOf } from '../src/sim/grid';
import { tileWalkCost, type MoveConfig } from '../src/sim/path';
import { waterRange } from '../src/sim/dev';
import { command, createState, step } from '../src/sim/state';
import { loadMap } from '../src/world/maps';
import { FLOOD_TINT, LAYERS, MAP_COLOURS, paintLayer, tileInfo } from '../src/dev/map-draw';
import movement from '../src/data/movement.json';
import flags from '../src/data/flags.json';

const MOVE = movement.walk as MoveConfig;
const map = loadMap('test'), g = map.grid, W = map.recipe.waterLevel;
const world = { grid: g, move: MOVE };

describe('setWaterLevel (dev sim command)', () => {
  it('moves state.water.level, on the title screen too, and marks the world dev used', () => {
    const s = createState(W, map.spawn);
    expect(s.devUsed).toBe(false);
    command(s, world, { type: 'setWaterLevel', player: 'p1', level: W + 3 });
    expect(s.water.level).toBeCloseTo(W + 3);
    expect(s.devUsed).toBe(true);
  });
  it('holds the level within the ground range and ignores a level that is not a number', () => {
    const s = createState(W, map.spawn), r = waterRange(g);
    command(s, world, { type: 'setWaterLevel', player: 'p1', level: 1e6 });
    expect(s.water.level).toBe(r.max);
    command(s, world, { type: 'setWaterLevel', player: 'p1', level: -1e6 });
    expect(s.water.level).toBe(r.min);
    command(s, world, { type: 'setWaterLevel', player: 'p1', level: Number.NaN });
    expect(s.water.level).toBe(r.min);
  });
  it('walking follows the new level: flooded deep, the explorer cannot leave its tile', () => {
    const s = createState(W, map.spawn);
    s.running = true;
    const { tx, tz } = tileOf(g, map.spawn.x, map.spawn.z);
    command(s, world, { type: 'setWaterLevel', player: 'p1', level: waterRange(g).max });
    expect(isFlooded(g, tx, tz, s.water.level)).toBe(true);
    command(s, world, { type: 'walk', player: 'p1', dx: 1, dz: 0 });
    for (let i = 0; i < 30; i++) step(s, world); // 9 m at 3 m/s: four tiles on dry ground
    expect(tileOf(g, s.players[0].x, s.players[0].z)).toEqual({ tx, tz });
  });
});

describe('flooded count and walk cost', () => {
  it('floodedCount is the sum over chunks and grows with the level', () => {
    let sum = 0;
    for (let c = 0; c < chunkCount(g); c++) sum += floodedInChunk(g, c, W);
    expect(floodedCount(g, W)).toBe(sum);
    expect(floodedCount(g, W + 2)).toBeGreaterThan(sum);
    expect(floodedCount(g, waterRange(g).max)).toBe(g.w * g.h);
  });
  it('flat ground costs 1, a slope more, deep water and a walled-in tile are blocked', () => {
    const f = createGrid(5, 5, 2);
    expect(tileWalkCost(f, MOVE, -100, 2, 2)).toBe(1);
    expect(tileWalkCost(f, MOVE, 5, 2, 2)).toBe(Infinity);
    const slope = createGrid(5, 5, 2);
    for (let cz = 0; cz <= 5; cz++) for (let cx = 0; cx <= 5; cx++) slope.heights[cz * 6 + cx] = cx * 1.2;
    expect(tileWalkCost(slope, MOVE, -100, 2, 2)).toBeGreaterThan(1);
    const pit = createGrid(5, 5, 2);
    for (let cz = 0; cz <= 5; cz++) for (let cx = 0; cx <= 5; cx++) {
      if (cx < 2 || cx > 3 || cz < 2 || cz > 3) pit.heights[cz * 6 + cx] = 40;
    }
    expect(tileWalkCost(pit, MOVE, -100, 2, 2)).toBe(Infinity);
  });
});

describe('map layers and inspector', () => {
  const px = (out: Uint8ClampedArray, tx: number, tz: number): number[] => [...out.slice((tz * g.w + tx) * 4, (tz * g.w + tx) * 4 + 4)];
  const paint = (layer: (typeof LAYERS)[number]['id'], level: number): Uint8ClampedArray => {
    const out = new Uint8ClampedArray(g.w * g.h * 4);
    paintLayer(out, map, layer, level, MOVE);
    return out;
  };
  it('paints every layer, opaque and the same twice', () => {
    for (const l of LAYERS) {
      const a = paint(l.id, W);
      expect(a.every((v, i) => i % 4 !== 3 || v === 255)).toBe(true);
      expect(paint(l.id, W)).toEqual(a);
    }
  });
  it('shades a tile once the water covers it; Depth shows dry ground apart from water', () => {
    const { tx, tz } = tileOf(g, map.spawn.x, map.spawn.z);
    expect(isFlooded(g, tx, tz, W)).toBe(false);
    const high = waterRange(g).max;
    const dry = px(paint('biome', W), tx, tz), wet = px(paint('biome', high), tx, tz);
    const tint = (v: number, i: number): number => Math.round(v + (MAP_COLOURS.flood[i] - v) * FLOOD_TINT);
    expect(wet.slice(0, 3)).toEqual(dry.slice(0, 3).map(tint));
    expect(px(paint('depth', high), tx, tz)).not.toEqual(px(paint('depth', W), tx, tz));
  });
  it('zone layer uses one colour per zone; walk layer marks deep water blocked', () => {
    const z = paint('zone', -100), seen = new Set<string>();
    for (let i = 0; i < g.w * g.h; i++) seen.add(z.slice(i * 4, i * 4 + 3).join());
    expect(seen.size).toBe(new Set(g.zone).size);
    const walk = paint('walk', waterRange(g).max);
    const tinted = MAP_COLOURS.blocked.map((v, i) => Math.round(v + (MAP_COLOURS.flood[i] - v) * FLOOD_TINT));
    expect(px(walk, 0, 0).slice(0, 3)).toEqual(tinted);
  });
  it('inspector lists every field the spec names', () => {
    const { tx, tz } = tileOf(g, map.spawn.x, map.spawn.z);
    const keys = tileInfo(map, MOVE, W, tx, tz).map(([k]) => k);
    expect(keys).toEqual(['Tile', 'World', 'Height', 'Biome', 'Zone', 'Seen', 'Flooded', 'Depth', 'Walk cost', 'Chunk']);
    const flooded = tileInfo(map, MOVE, waterRange(g).max, tx, tz);
    expect(flooded.find(([k]) => k === 'Flooded')?.[1]).toBe('yes');
    expect(flooded.find(([k]) => k === 'Walk cost')?.[1]).toBe('blocked');
  });
  it('the chunk-border flag is data', () => {
    expect(flags.some((f) => f.id === 'chunkBorders' && f.default === false)).toBe(true);
  });
});
