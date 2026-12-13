// § map: the recipe bakes into the sim grid (D-058), the grid's queries, chunks, zones and the scattered props.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  CHUNK, chunkBounds, chunkCount, chunkOf, cornerHeight, cornerX, cornerZ, depthAt, floodedInChunk, groundAt,
  isFlooded, slopeAt, tileOf,
} from '../src/sim/grid';
import { bakeMap, recipeProblems, type MapRecipe } from '../src/world/map-load';
import { loadMap, recipeOf } from '../src/world/maps';
import { SINK, scatterAll, type PropKind } from '../src/world/scatter';
import { terrainPatch, makeTerrainChunks } from '../src/render/terrain-chunks';
import { makeChunkProps, VARIANTS } from '../src/render/chunk-props';
import { createState } from '../src/sim/state';

const test = recipeOf('test')!;
/** A tiny flat map with a round hollow 3 m deep in the middle: known heights for flood and depth checks. */
const hollow: MapRecipe = {
  ...test, id: 'hollow', size: [8, 8], spawn: [1, 1], zones: [], biome: [],
  height: [{ shape: 'basin', at: [0, 0], radius: 4, edge: 1, depth: 3 }],
};

describe('map recipe', () => {
  it('bakes the same grid twice, and a different one with another seed', () => {
    const a = bakeMap(test).grid, b = bakeMap(test).grid, c = bakeMap({ ...test, seed: 8 }).grid;
    expect(a.heights).toEqual(b.heights);
    expect(a.biome).toEqual(b.biome);
    expect(c.heights).not.toEqual(a.heights);
  });

  it('is 128 × 128 tiles of 2 m (256 m across, D-064), with corner heights', () => {
    const g = loadMap('test').grid;
    expect([g.w, g.h, g.tile]).toEqual([128, 128, 2]);
    expect(g.heights.length).toBe(129 * 129);
    expect(g.x0).toBe(-128);
  });

  it('bakes in well under a frame budget (spec: < 30 ms warm)', () => {
    bakeMap(test);
    const t0 = performance.now();
    bakeMap(test);
    expect(performance.now() - t0).toBeLessThan(100); // generous for slow CI; measured about 20 ms
  });

  it('names every problem with a recipe in a readable line', () => {
    const bad = { ...test, format: 2, height: [{ shape: 'volcano' }], spawn: [500, 0] } as unknown as MapRecipe;
    const p = recipeProblems(bad);
    expect(p.some((l) => l.includes('format 2'))).toBe(true);
    expect(p.some((l) => l.includes('unknown shape "volcano"'))).toBe(true);
    expect(p.some((l) => l.includes('spawn is off the map'))).toBe(true);
    expect(() => bakeMap(bad)).toThrow(/volcano/);
    expect(recipeProblems(test)).toEqual([]);
  });
});

describe('grid queries', () => {
  it('groundAt passes exactly through every corner, and the mesh sits on groundAt', () => {
    const map = loadMap('test'), g = map.grid;
    for (let cz = 0; cz <= g.h; cz += 7) for (let cx = 0; cx <= g.w; cx += 7) {
      expect(groundAt(g, cornerX(g, cx), cornerZ(g, cz))).toBeCloseTo(cornerHeight(g, cx, cz), 5);
    }
    const geo = terrainPatch(map, 40, 50, 4, 4, { vertsPerTile: 2, level: map.recipe.waterLevel });
    const p = geo.getAttribute('position');
    for (let i = 0; i < p.count; i++) expect(p.getY(i)).toBeCloseTo(groundAt(g, p.getX(i), p.getZ(i)), 4);
  });

  it('floods and measures depth on known tiles', () => {
    const g = bakeMap(hollow).grid; // tiles 3–4 sit in the hollow at -3 m; the corner tile is flat at 0
    expect(isFlooded(g, 3, 3, -1)).toBe(true);
    expect(isFlooded(g, 0, 0, -1)).toBe(false);
    expect(isFlooded(g, 0, 0, 0.5)).toBe(true);
    expect(depthAt(g, 0, 0, -1)).toBeCloseTo(2, 5);
    expect(depthAt(g, -7, -7, -1)).toBe(0);
    expect(slopeAt(g, -7, -7)).toBeCloseTo(0, 5);
    expect(tileOf(g, -0.5, 0.5)).toEqual({ tx: 3, tz: 4 });
    expect(tileOf(g, 99, -99)).toEqual({ tx: 7, tz: 0 }); // clamped to the map
  });

  it('has 16 chunks of 32 × 32 tiles that cover the map once', () => {
    const g = loadMap('test').grid, seen = new Uint8Array(g.w * g.h);
    expect(chunkCount(g)).toBe(16);
    for (let c = 0; c < 16; c++) {
      const b = chunkBounds(g, c);
      expect([b.tx1 - b.tx0, b.tz1 - b.tz0]).toEqual([CHUNK, CHUNK]);
      for (let tz = b.tz0; tz < b.tz1; tz++) for (let tx = b.tx0; tx < b.tx1; tx++) {
        seen[tz * g.w + tx]++;
        if (chunkOf(g, tx, tz) !== c) throw new Error(`tile ${tx},${tz} is in chunk ${c}, chunkOf says ${chunkOf(g, tx, tz)}`);
      }
    }
    expect(seen.every((n) => n === 1)).toBe(true);
  });

  it('counts flooded tiles per chunk, so only chunks that change rebuild', () => {
    const map = loadMap('test'), g = map.grid, W = map.recipe.waterLevel;
    const wet = Array.from({ length: 16 }, (_, c) => floodedInChunk(g, c, W));
    expect(wet.some((n) => n > 0)).toBe(true);
    expect(wet.some((n) => n === 0)).toBe(true);
    const chunks = makeTerrainChunks(map, 1, W, null, false);
    expect(chunks.meshes.length).toBe(16);
    expect(chunks.refresh(W)).toBe(0);
    const rebuilt = chunks.refresh(W + 0.5);
    const changed = wet.filter((n, c) => floodedInChunk(g, c, W + 0.5) !== n).length;
    expect(rebuilt).toBe(changed);
    expect(rebuilt).toBeGreaterThan(0);
    expect(rebuilt).toBeLessThan(16);
    chunks.dispose();
  });
});

describe('test map', () => {
  const map = loadMap('test'), g = map.grid;
  it('spawns on dry, walkable ground in the Landing Basin, with the pool in reach', () => {
    const { x, z } = map.spawn, { tx, tz } = tileOf(g, x, z);
    expect(groundAt(g, x, z)).toBeGreaterThan(map.recipe.waterLevel + 1);
    expect(slopeAt(g, x, z)).toBeLessThan(0.7);
    expect(map.recipe.zones[g.zone[tz * g.w + tx] - 1].name).toBe('Landing Basin');
    let wet = 0;
    for (let dz = -20; dz <= 20; dz++) for (let dx = -20; dx <= 20; dx++) if (isFlooded(g, tx + dx, tz + dz, map.recipe.waterLevel)) wet++;
    expect(wet).toBeGreaterThan(0);
  });
  it('has two zones with a border between them, and every tile in one', () => {
    expect(map.recipe.zones.map((z) => z.name)).toEqual(['Landing Basin', 'Salt Flats']);
    expect(g.zone.every((z) => z === 1 || z === 2)).toBe(true);
    expect(g.zone[64 * g.w + 120]).toBe(2);
  });
  it('uses every biome it lists', () => {
    const used = new Set(g.biome);
    expect([...used].sort()).toEqual(map.recipe.biomes.map((_, i) => i));
  });
});

describe('scattered props', () => {
  const map = loadMap('test'), g = map.grid, r = map.recipe;
  const kinds: [PropKind, number | undefined][] = [['rocks', undefined], ['coral', undefined], ['pebbles', 220]];
  it('every prop sits on the ground, above the water, clear of the spawn', () => {
    const problems: string[] = [];
    for (const [kind, count] of kinds) for (const list of scatterAll(map, kind, VARIANTS[kind], count)) for (const p of list) {
      const ground = groundAt(g, p.x, p.z);
      if (Math.abs(p.y + p.size * SINK[kind] - ground) > 1e-6) problems.push(`${kind} at ${p.x},${p.z} floats or sinks`);
      if (kind !== 'pebbles' && ground < r.waterLevel + r.props[kind].aboveWater) problems.push(`${kind} under water`);
      if (Math.hypot(p.x - map.spawn.x, p.z - map.spawn.z) < r.props.clearSpawn) problems.push(`${kind} on the spawn`);
    }
    expect(problems).toEqual([]);
  });
  it('is the same every time, and each chunk has its own', () => {
    const a = scatterAll(map, 'rocks', 3), b = scatterAll(map, 'rocks', 3);
    expect(a).toEqual(b);
    expect(a.flat().length).toBeGreaterThan(40);
    expect(a[5][0]?.x).not.toBe(a[6][0]?.x);
  });
  it('draws as a few instanced meshes per chunk, not one mesh per prop', () => {
    const props = makeChunkProps(map, { tex: null, rockDetail: 2, pebblesPerChunk: 220 });
    let meshes = 0, instances = 0;
    props.group.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh) return;
      expect((o as THREE.InstancedMesh).isInstancedMesh).toBe(true);
      meshes++;
      instances += (o as THREE.InstancedMesh).count;
    });
    expect(meshes).toBeLessThanOrEqual(16 * (VARIANTS.rocks + VARIANTS.coral + VARIANTS.pebbles));
    expect(instances).toBeGreaterThan(meshes * 5);
    props.dispose();
  });
});

describe('water level in the sim', () => {
  it('starts at the map water level and is one number', () => {
    const s = createState(loadMap('test').recipe.waterLevel);
    expect(s.water.level).toBe(-5.6);
    expect(createState().water.level).toBe(0);
  });
});
