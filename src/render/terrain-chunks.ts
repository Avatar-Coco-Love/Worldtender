// § terrain chunks: the ground drawn from the grid in 32×32-tile chunks (D-058). Vertices sample groundAt (the same
// fit the sim uses, so feet touch the ground); normals come from groundAt too, so chunk edges meet without a seam.
// Colour = the tile biomes blended per vertex, plus the water line and algae band; rock on steep faces per pixel.
import * as THREE from 'three';
import { chunkBounds, chunkCount, floodedInChunk, groundAt, type Grid } from '../sim/grid';
import { biomeWeights } from '../world/scatter';
import type { GameMap } from '../world/map-load';
import { fbm, smoothstep } from '../world/noise';
import { PALETTE, type DetailTextures } from './materials';
import { DETAIL_TILE, terrainMaterial } from './terrain-material';

const col = (k: keyof typeof PALETTE): THREE.Color => new THREE.Color(PALETTE[k]);
const C = {
  sand: col('sand'), sand2: col('sand2'), salt: col('salt'), algae: col('algae'), wet: col('wet'),
  rock: col('rock'), rock2: col('rock2'), band: col('band'),
};
const silt = C.wet.clone().lerp(C.algae, 0.35);

/** A biome's own colour at a point (ny: the ground normal's up part, 1 = flat). Unknown biomes draw as sand. */
type Paint = (out: THREE.Color, x: number, y: number, z: number, ny: number, seed: number) => void;
const PAINT: Record<string, Paint> = {
  sand: (o, x, _y, z, _n, s) => { o.copy(C.sand).lerp(C.sand2, fbm(x * 0.08, z * 0.08, s, 3)); },
  salt: (o, x, y, z, ny, s) => { PAINT.sand(o, x, y, z, ny, s); o.lerp(C.salt, smoothstep(0.85, 0.97, ny) * 0.85); },
  rock: (o, x, y, z, _n, s) => {
    o.copy(C.rock).lerp(C.rock2, fbm(x * 0.2, z * 0.2, s, 2));
    if (y > 6) o.lerp(C.band, (Math.sin(y * 1.7) * 0.5 + 0.5) * 0.6);
  },
  silt: (o) => { o.copy(silt); },
};

export interface ChunkOptions { vertsPerTile: number; level: number }

/** Geometry for a rectangle of tiles: (tx0, tz0) and `tw` × `th` tiles, `vertsPerTile` vertices per tile side. */
export function terrainPatch(map: GameMap, tx0: number, tz0: number, tw: number, th: number, o: ChunkOptions): THREE.BufferGeometry {
  const g: Grid = map.grid, seed = map.recipe.seed, names = map.recipe.biomes, W = o.level;
  const nx = tw * o.vertsPerTile, nz = th * o.vertsPerTile, step = g.tile / o.vertsPerTile;
  const count = (nx + 1) * (nz + 1);
  const pos = new Float32Array(count * 3), nrm = new Float32Array(count * 3), uv = new Float32Array(count * 2);
  const colors = new Float32Array(count * 3), rockCol = new Float32Array(count * 3);
  const weights = new Float32Array(names.length), c = new THREE.Color(), t = new THREE.Color(), r = new THREE.Color();
  const paints = names.map((n) => PAINT[n] ?? PAINT.sand), d = 0.5;
  for (let j = 0, i = 0; j <= nz; j++) for (let k = 0; k <= nx; k++, i++) {
    const x = g.x0 + tx0 * g.tile + k * step, z = g.z0 + tz0 * g.tile + j * step, y = groundAt(g, x, z);
    const ddx = groundAt(g, x + d, z) - groundAt(g, x - d, z), ddz = groundAt(g, x, z + d) - groundAt(g, x, z - d);
    const len = Math.hypot(ddx, 2 * d, ddz), ny = (2 * d) / len;
    pos.set([x, y, z], i * 3);
    nrm.set([-ddx / len, ny, -ddz / len], i * 3);
    uv.set([x / DETAIL_TILE, -z / DETAIL_TILE], i * 2);
    biomeWeights(g, x, z, weights);
    c.setRGB(0, 0, 0);
    for (let b = 0; b < weights.length; b++) if (weights[b] > 0) { paints[b](t, x, y, z, ny, seed); c.add(t.multiplyScalar(weights[b])); }
    c.lerp(C.algae, smoothstep(W + 2.5, W + 0.8, y) * 0.5);
    c.lerp(C.wet, smoothstep(W + 0.9, W + 0.1, y));
    PAINT.rock(r, x, y, z, ny, seed); // blended in per pixel by steepness (terrain-material.ts)
    colors.set([c.r, c.g, c.b], i * 3);
    rockCol.set([r.r, r.g, r.b], i * 3);
  }
  const index: number[] = [];
  for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) {
    const a = j * (nx + 1) + k, b = a + 1, e = a + nx + 1, f = e + 1;
    // Split each quad along its flatter diagonal: ridges follow the triangles instead of zig-zagging across them.
    if (Math.abs(pos[a * 3 + 1] - pos[f * 3 + 1]) < Math.abs(pos[b * 3 + 1] - pos[e * 3 + 1])) index.push(a, e, f, a, f, b);
    else index.push(a, e, b, b, e, f);
  }
  const geo = new THREE.BufferGeometry();
  geo.setIndex(index);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('wtRock', new THREE.BufferAttribute(rockCol, 3));
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  return geo;
}

// § chunk set: one mesh per chunk on one shared material; `refresh` rebuilds only chunks whose flooding changed.
export interface TerrainChunks {
  group: THREE.Group;
  meshes: THREE.Mesh[];
  /** Rebuild the chunks whose count of flooded tiles differs at `level`; returns how many were rebuilt. */
  refresh(level: number): number;
  /** The chunk indices the last `refresh` rebuilt (the chunk-border flash reads them). */
  rebuilt: number[];
  dispose(): void;
}

export function makeTerrainChunks(map: GameMap, vertsPerTile: number, level: number, tex: DetailTextures | null,
  castShadow: boolean): TerrainChunks {
  const g = map.grid, mat = terrainMaterial(tex), group = new THREE.Group();
  const flooded: number[] = [], meshes: THREE.Mesh[] = [];
  const geometryFor = (c: number, lv: number): THREE.BufferGeometry => {
    const b = chunkBounds(g, c);
    return terrainPatch(map, b.tx0, b.tz0, b.tx1 - b.tx0, b.tz1 - b.tz0, { vertsPerTile, level: lv });
  };
  for (let c = 0; c < chunkCount(g); c++) {
    const mesh = new THREE.Mesh(geometryFor(c, level), mat);
    mesh.name = `chunk ${c}`;
    mesh.userData.chunk = c;
    mesh.receiveShadow = true;
    mesh.castShadow = castShadow;
    flooded.push(floodedInChunk(g, c, level));
    meshes.push(mesh);
    group.add(mesh);
  }
  const set: TerrainChunks = {
    group, meshes, rebuilt: [],
    refresh(lv) {
      let n = 0;
      set.rebuilt = [];
      meshes.forEach((mesh, c) => {
        const f = floodedInChunk(g, c, lv);
        if (f === flooded[c]) return;
        flooded[c] = f;
        mesh.geometry.dispose();
        mesh.geometry = geometryFor(c, lv);
        set.rebuilt.push(c);
        n++;
      });
      return n;
    },
    dispose() { meshes.forEach((m) => m.geometry.dispose()); mat.dispose(); },
  };
  return set;
}
