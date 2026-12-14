// § map load: bakes a readable map recipe (src/data/maps/<id>.json, D-058) into the sim grid. Same recipe, same
// grid: every shape draws its noise from the map seed mixed with its own salt. Format: docs/systems/map.md step 1.
import { createGrid, cornerX, cornerZ, tileCentre, tileHeight, tileSlope, type Grid } from '../sim/grid';
import { fbm, smoothstep } from './noise';

type XZ = [number, number];
/** Height shapes, applied in order to every corner. Positions and sizes in metres from the map centre. */
export type Shape =
  | { shape: 'noise'; salt: number; scale: number; amp: number; base: number; octaves?: number }
  | { shape: 'dunes'; salt: number; amp: number; freq: XZ; warp: number; warpScale: number }
  | { shape: 'trench'; depth: number; width: number; offset: number; wave: number; waveFreq: number }
  | { shape: 'ridge'; salt: number; scale: number; band: XZ; height: number; clear?: { at: XZ; from: number; to: number } }
  | { shape: 'rim'; salt: number; from: number; to: number; height: number; rough: number; roughScale: number }
  | { shape: 'basin'; at: XZ; radius: number; edge: number; depth: number }
  | { shape: 'plateau'; at: XZ; radius: number; edge: number; height: number };

/** Biome rules in order; the first that matches a tile wins, else the first biome in the list. */
export type BiomeRule =
  | { rule: 'below level'; level: number; biome: string }
  | { rule: 'slope above'; slope: number; biome: string }
  | { rule: 'noise patch'; salt: number; scale: number; above: number; biome: string };

export interface PropRule { perChunk: number; size: XZ; aboveWater: number; maxSlope: number }
/** Where one kind of resource node may sit: tries per chunk, on dry ground at most `maxSlope` steep. */
export interface NodeRule { type: string; salt: number; perChunk: number; aboveWater: number; maxSlope: number }

export interface MapRecipe {
  id: string;
  format: 1;
  /** Tiles across and down. */
  size: XZ;
  /** Metres per tile side (D-064: 2). */
  tile: number;
  seed: number;
  waterLevel: number;
  /** Where the explorer starts, in tiles. */
  spawn: XZ;
  height: Shape[];
  biomes: string[];
  biome: BiomeRule[];
  /** Zone polygons in tiles. A `locked` zone starts closed behind a natural `barrier` that a stage opens (D-063). */
  zones: Zone[];
  /** Resource node placement per chunk (M3 step 1, D-072): `type` is a key of data/resources.json `nodes`. */
  nodes: NodeRule[];
  /** Scattered props per chunk; none within `clearSpawn` metres of the spawn. */
  props: { clearSpawn: number; rocks: PropRule; coral: PropRule };
}

/** Natural barriers a closed zone can end at (D-063). Only rockfall is drawn so far (dust wall, dry waterfall: later). */
export const BARRIERS = ['rockfall'] as const;
export type BarrierKind = (typeof BARRIERS)[number];

export interface Zone { id: string; name: string; polygon: XZ[]; locked?: boolean; barrier?: BarrierKind }

export interface GameMap { recipe: MapRecipe; grid: Grid; spawn: { x: number; z: number } }

/** Each shape's own noise seed: the map seed mixed with the shape's salt. */
export const mixSeed = (seed: number, salt: number): number => (Math.imul(seed, 7919) + Math.imul(salt + 1, 104729)) | 0;

// § shapes
function applyShape(s: Shape, x: number, z: number, h: number, seed: number): number {
  switch (s.shape) {
    case 'noise': return h + fbm(x * s.scale, z * s.scale, mixSeed(seed, s.salt), s.octaves ?? 5) * s.amp + s.base;
    case 'dunes': {
      const warp = fbm(x * s.warpScale, z * s.warpScale, mixSeed(seed, s.salt), 3) * s.warp;
      return h + Math.pow(Math.sin(x * s.freq[0] + z * s.freq[1] + warp) * 0.5 + 0.5, 2) * s.amp;
    }
    case 'trench': {
      const d = z - (Math.sin(x * s.waveFreq) * s.wave + s.offset);
      return h - s.depth * Math.exp(-(d * d) / (s.width * s.width));
    }
    case 'ridge': {
      const keep = s.clear ? smoothstep(s.clear.from, s.clear.to, Math.hypot(x - s.clear.at[0], z - s.clear.at[1])) : 1;
      if (keep === 0) return h;
      const r = 1 - Math.abs(fbm(x * s.scale, z * s.scale, mixSeed(seed, s.salt), 4) * 2 - 1);
      return h + smoothstep(s.band[0], s.band[1], r) * s.height * keep;
    }
    case 'rim': {
      const t = smoothstep(s.from, s.to, Math.hypot(x, z));
      if (t === 0) return h; // inside the rim: skip the noise (half the bake time)
      return h + t * (s.height + (fbm(x * s.roughScale, z * s.roughScale, mixSeed(seed, s.salt), 4) - 0.35) * s.rough);
    }
    case 'basin': return h - s.depth * smoothstep(s.radius, s.radius - s.edge, Math.hypot(x - s.at[0], z - s.at[1]));
    case 'plateau': {
      const t = smoothstep(s.radius, s.radius - s.edge, Math.hypot(x - s.at[0], z - s.at[1]));
      return h + (s.height - h) * t;
    }
  }
}

const SHAPES = ['noise', 'dunes', 'trench', 'ridge', 'rim', 'basin', 'plateau'];
const RULES = ['below level', 'slope above', 'noise patch'];

/** One readable line per problem with a recipe (empty = fine). */
export function recipeProblems(r: MapRecipe): string[] {
  const out: string[] = [];
  if (r.format !== 1) out.push(`${r.id}: format ${r.format} (this build reads 1)`);
  if (!(r.size?.[0] > 0 && r.size?.[1] > 0 && r.tile > 0)) out.push(`${r.id}: size and tile must be positive`);
  r.height.forEach((s, i) => { if (!SHAPES.includes(s.shape)) out.push(`${r.id}: height step ${i + 1} has unknown shape "${s.shape}"`); });
  r.biome.forEach((b, i) => {
    if (!RULES.includes(b.rule)) out.push(`${r.id}: biome rule ${i + 1} is unknown ("${b.rule}")`);
    if (!r.biomes.includes(b.biome)) out.push(`${r.id}: biome rule ${i + 1} names unknown biome "${b.biome}"`);
  });
  if (r.zones.length > 254) out.push(`${r.id}: more than 254 zones`);
  r.zones.forEach((z) => {
    if (z.locked && !BARRIERS.includes(z.barrier as BarrierKind)) out.push(`${r.id}: locked zone ${z.id} needs a barrier (${BARRIERS.join(', ')})`);
  });
  r.nodes.forEach((n, i) => {
    if (!(n.perChunk >= 0 && Number.isInteger(n.perChunk))) out.push(`${r.id}: node rule ${i + 1} needs a whole perChunk`);
    if (r.nodes.some((m, j) => j < i && m.salt === n.salt)) out.push(`${r.id}: node rule ${i + 1} reuses salt ${n.salt}`);
  });
  const [sx, sz] = r.spawn;
  if (!(sx >= 0 && sz >= 0 && sx < r.size[0] && sz < r.size[1])) out.push(`${r.id}: spawn is off the map`);
  return out;
}

/** Point in polygon (even-odd rule). */
export function inPolygon(px: number, pz: number, poly: XZ[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// § bake
export function bakeMap(r: MapRecipe): GameMap {
  const problems = recipeProblems(r);
  if (problems.length) throw new Error(problems.join('\n'));
  const g = createGrid(r.size[0], r.size[1], r.tile);
  for (let cz = 0; cz <= g.h; cz++) for (let cx = 0; cx <= g.w; cx++) {
    const x = cornerX(g, cx), z = cornerZ(g, cz);
    let h = 0;
    for (const s of r.height) h = applyShape(s, x, z, h, r.seed);
    g.heights[cz * (g.w + 1) + cx] = h;
  }
  const biomeIndex = r.biome.map((b) => r.biomes.indexOf(b.biome));
  for (let tz = 0; tz < g.h; tz++) for (let tx = 0; tx < g.w; tx++) {
    const { x, z } = tileCentre(g, tx, tz), i = tz * g.w + tx;
    const k = r.biome.findIndex((b) => {
      if (b.rule === 'below level') return tileHeight(g, tx, tz) < b.level;
      if (b.rule === 'slope above') return tileSlope(g, tx, tz) > b.slope;
      return fbm(x * b.scale, z * b.scale, mixSeed(r.seed, b.salt), 4) > b.above;
    });
    g.biome[i] = k < 0 ? 0 : biomeIndex[k];
    const zone = r.zones.findIndex((zn) => inPolygon(tx + 0.5, tz + 0.5, zn.polygon));
    g.zone[i] = zone + 1;
  }
  r.zones.forEach((z, k) => { g.closed[k + 1] = z.locked ? 1 : 0; });
  const st = Math.floor(r.spawn[1]) * g.w + Math.floor(r.spawn[0]);
  if (g.closed[g.zone[st]]) throw new Error(`${r.id}: spawn is in a locked zone`);
  return { recipe: r, grid: g, spawn: { x: g.x0 + r.spawn[0] * g.tile, z: g.z0 + r.spawn[1] * g.tile } };
}
