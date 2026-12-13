// § scatter: where rocks, coral and pebbles lie, chunk by chunk, from the grid (D-058). Pure and seeded: each kind of
// prop has its own salt and each chunk its own stream, so changing one chunk or one kind never moves another.
import { chunkBounds, chunkCount, groundAt, slopeAt, type Grid } from '../sim/grid';
import type { GameMap, PropRule } from './map-load';
import { makeRng } from './noise';

export const SCATTER_SALT = { rocks: 101, coral: 102, pebbles: 103 };
export type PropKind = keyof typeof SCATTER_SALT;

/** One placed prop: position on the ground, turn, size, and which shape variant it uses. */
export interface Placed { x: number; y: number; z: number; spin: number; tilt: number; size: number; variant: number }

/** How far each kind sinks into the ground, as a share of its size (rocks bed in; coral stands on its foot). */
export const SINK: Record<PropKind, number> = { rocks: 0.08, coral: 0.04, pebbles: 0 };

const PEBBLE: PropRule = { perChunk: 0, size: [0.4, 1.8], aboveWater: 0, maxSlope: 1.2 };

/** Props of one kind in chunk `c`. `count` overrides the recipe's per-chunk count (pebbles come from quality). */
export function scatterChunk(map: GameMap, c: number, kind: PropKind, variants: number, count?: number): Placed[] {
  const { grid: g, recipe, spawn } = map;
  const rule = kind === 'pebbles' ? PEBBLE : recipe.props[kind];
  const n = count ?? rule.perChunk;
  const b = chunkBounds(g, c);
  const rnd = makeRng(recipe.seed, SCATTER_SALT[kind] * 1000 + c);
  const out: Placed[] = [];
  for (let k = 0; k < n; k++) {
    // Every draw happens whether or not the prop is kept, so one rejected spot never shifts the next.
    const x = g.x0 + (b.tx0 + rnd() * (b.tx1 - b.tx0)) * g.tile, z = g.z0 + (b.tz0 + rnd() * (b.tz1 - b.tz0)) * g.tile;
    const t = rnd(), spin = rnd() * Math.PI * 2, tilt = rnd(), variant = Math.floor(rnd() * variants);
    const size = rule.size[0] + (kind === 'rocks' ? t * t : t) * (rule.size[1] - rule.size[0]);
    const ground = groundAt(g, x, z);
    if (ground < recipe.waterLevel + rule.aboveWater) continue;
    if (Math.hypot(x - spawn.x, z - spawn.z) < recipe.props.clearSpawn) continue;
    if (slopeAt(g, x, z) > rule.maxSlope) continue;
    out.push({ x, y: ground - size * SINK[kind], z, spin, tilt, size, variant });
  }
  return out;
}

/** Every chunk's props of one kind. */
export function scatterAll(map: GameMap, kind: PropKind, variants: number, count?: number): Placed[][] {
  return Array.from({ length: chunkCount(map.grid) }, (_, c) => scatterChunk(map, c, kind, variants, count));
}

/** Biome weights at (x, z): a bilinear blend of the four nearest tile centres, so colours fade across tiles. */
export function biomeWeights(g: Grid, x: number, z: number, out: Float32Array): Float32Array {
  out.fill(0);
  const fx = (x - g.x0) / g.tile - 0.5, fz = (z - g.z0) / g.tile - 0.5;
  const ix = Math.floor(fx), iz = Math.floor(fz), ax = fx - ix, az = fz - iz;
  for (let dz = 0; dz < 2; dz++) for (let dx = 0; dx < 2; dx++) {
    const tx = Math.min(g.w - 1, Math.max(0, ix + dx)), tz = Math.min(g.h - 1, Math.max(0, iz + dz));
    out[g.biome[tz * g.w + tx]] += (dx ? ax : 1 - ax) * (dz ? az : 1 - az);
  }
  return out;
}
