// § grid: the baked map as plain data (D-058). Heights on tile corners ((w+1)×(h+1)), so the ground is continuous;
// biome and zone per tile. Pure queries only: pathing and flooding run in sim, which imports only sim.
// World metres: tile (0, 0) starts at (x0, z0); the map is centred on the world origin.
import type { SolidIndex } from './solids';

/** Chunk side in tiles: the unit the terrain is drawn and rebuilt in. */
export const CHUNK = 32;

export interface Grid {
  /** Tiles across (x) and down (z). */
  w: number;
  h: number;
  /** Metres per tile side. */
  tile: number;
  /** World position of tile (0, 0)'s outer corner. */
  x0: number;
  z0: number;
  /** Corner heights, row by row: index cz * (w + 1) + cx. */
  heights: Float32Array;
  /** Biome index per tile (into the map's biome list), row by row. */
  biome: Uint8Array;
  /** Zone per tile: 0 = none, k = the map's zone k - 1. */
  zone: Uint8Array;
  /** Per zone number (index 0 = no zone): 1 while the zone is closed behind its barrier (D-063). The one part of the
   * grid that changes in play: a stage (or the dev `setZoneOpen` command) opens it; saves keep it (M5). */
  closed: Uint8Array;
  /** Per tile: 1 under an unfinished building's footprint (sim/build.ts keeps it in step with `state.buildings`;
   * walking goes round); `INDOOR` (2) on a finished ground piece's floor (Build 52, B-047: flat to walk on). */
  blocked: Uint8Array;
  /** Per tile: walls on its edges, one bit per side (1 = +z, 2 = +x, 4 = −z, 8 = −x; sim/modules.ts keeps it in step
   * with finished pieces). A step across a walled edge is refused; doors and joints leave the edge open. */
  walls: Uint8Array;
  /** The upper floor (M3 step 5b, systems/floors.md): `floor` per tile is 1 where a finished upper piece's floor
   * can be stood on, plus `LADDER` (2) where a ladder joins it to the room below; `walls` as for the ground. */
  upper: { floor: Uint8Array; walls: Uint8Array };
  /** What the explorer's body bumps into (Build 52, sim/solids.ts keeps it in step with finished pieces); none: open. */
  solids?: SolidIndex;
}

/** `grid.blocked` value on a finished ground piece's floor (B-047). */
export const INDOOR = 2;

/** Bit in `grid.upper.floor`: a ladder joins the two floors on this tile. */
export const LADDER = 2;

export function createGrid(w: number, h: number, tile: number): Grid {
  return {
    w, h, tile, x0: (-w * tile) / 2, z0: (-h * tile) / 2,
    heights: new Float32Array((w + 1) * (h + 1)), biome: new Uint8Array(w * h), zone: new Uint8Array(w * h),
    closed: new Uint8Array(256), blocked: new Uint8Array(w * h), walls: new Uint8Array(w * h),
    upper: { floor: new Uint8Array(w * h), walls: new Uint8Array(w * h) },
  };
}

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

/** World position of corner (cx, cz). */
export const cornerX = (g: Grid, cx: number): number => g.x0 + cx * g.tile;
export const cornerZ = (g: Grid, cz: number): number => g.z0 + cz * g.tile;

/** Height of corner (cx, cz); corners off the map repeat the edge. */
export function cornerHeight(g: Grid, cx: number, cz: number): number {
  return g.heights[clamp(cz, 0, g.h) * (g.w + 1) + clamp(cx, 0, g.w)];
}

export const inMap = (g: Grid, tx: number, tz: number): boolean => tx >= 0 && tz >= 0 && tx < g.w && tz < g.h;

/** Is tile (tx, tz) inside a zone that is still closed (D-063)? Its tiles cannot be walked on. */
export const isClosed = (g: Grid, tx: number, tz: number): boolean => g.closed[g.zone[tz * g.w + tx]] === 1;

/** The tile under world (x, z), clamped to the map. */
export function tileOf(g: Grid, x: number, z: number): { tx: number; tz: number } {
  return {
    tx: clamp(Math.floor((x - g.x0) / g.tile), 0, g.w - 1),
    tz: clamp(Math.floor((z - g.z0) / g.tile), 0, g.h - 1),
  };
}

/** World centre of tile (tx, tz). */
export function tileCentre(g: Grid, tx: number, tz: number): { x: number; z: number } {
  return { x: g.x0 + (tx + 0.5) * g.tile, z: g.z0 + (tz + 0.5) * g.tile };
}

// § ground: a Catmull-Rom fit through the corners. Smooth (no creases at tile edges) and exact at every corner.
// The terrain mesh samples this same function, so feet and props touch the drawn ground.
const cr = (p0: number, p1: number, p2: number, p3: number, t: number): number =>
  p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));

export function groundAt(g: Grid, x: number, z: number): number {
  const fx = clamp((x - g.x0) / g.tile, 0, g.w), fz = clamp((z - g.z0) / g.tile, 0, g.h);
  const cx = Math.min(Math.floor(fx), g.w - 1), cz = Math.min(Math.floor(fz), g.h - 1);
  const tx = fx - cx, tz = fz - cz;
  const row = (dz: number): number => cr(cornerHeight(g, cx - 1, cz + dz), cornerHeight(g, cx, cz + dz),
    cornerHeight(g, cx + 1, cz + dz), cornerHeight(g, cx + 2, cz + dz), tx);
  return cr(row(-1), row(0), row(1), row(2), tz);
}

/** Rise per metre at (x, z): 0 is flat, 1 is a 45° slope. */
export function slopeAt(g: Grid, x: number, z: number): number {
  const d = g.tile * 0.25;
  const dx = groundAt(g, x + d, z) - groundAt(g, x - d, z), dz = groundAt(g, x, z + d) - groundAt(g, x, z - d);
  return Math.hypot(dx, dz) / (2 * d);
}

/** A tile's rise per metre from its four corners (cheaper than slopeAt; used when baking biomes). */
export function tileSlope(g: Grid, tx: number, tz: number): number {
  const a = cornerHeight(g, tx, tz), b = cornerHeight(g, tx + 1, tz), c = cornerHeight(g, tx, tz + 1);
  const d = cornerHeight(g, tx + 1, tz + 1);
  return Math.hypot(b + d - a - c, c + d - a - b) / (2 * g.tile);
}

/** A tile's height: the mean of its four corners. */
export function tileHeight(g: Grid, tx: number, tz: number): number {
  return (cornerHeight(g, tx, tz) + cornerHeight(g, tx + 1, tz) + cornerHeight(g, tx, tz + 1) +
    cornerHeight(g, tx + 1, tz + 1)) / 4;
}

/** Flooded = the water level is above the tile's height (TECH.md "Map data"). */
export const isFlooded = (g: Grid, tx: number, tz: number, level: number): boolean => level > tileHeight(g, tx, tz);

/** How many tiles are flooded at a water level (the Map tab shows it beside the water slider). */
export function floodedCount(g: Grid, level: number): number {
  let n = 0;
  for (let tz = 0; tz < g.h; tz++) for (let tx = 0; tx < g.w; tx++) if (isFlooded(g, tx, tz, level)) n++;
  return n;
}

/** The lowest and highest corner heights. */
export function cornerHeightRange(g: Grid): { min: number; max: number } {
  let min = Infinity, max = -Infinity;
  for (const v of g.heights) { if (v < min) min = v; if (v > max) max = v; }
  return { min, max };
}

/** Water depth over the ground at (x, z) for a water level (0 when dry). */
export const depthAt = (g: Grid, x: number, z: number, level: number): number => Math.max(0, level - groundAt(g, x, z));

// § chunks: CHUNK × CHUNK tiles, row by row.
export const chunksX = (g: Grid): number => Math.ceil(g.w / CHUNK);
export const chunksZ = (g: Grid): number => Math.ceil(g.h / CHUNK);
export const chunkCount = (g: Grid): number => chunksX(g) * chunksZ(g);
export const chunkOf = (g: Grid, tx: number, tz: number): number =>
  Math.floor(tz / CHUNK) * chunksX(g) + Math.floor(tx / CHUNK);

/** Tile range of chunk `c`: tiles tx0 ≤ tx < tx1, tz0 ≤ tz < tz1. */
export function chunkBounds(g: Grid, c: number): { tx0: number; tz0: number; tx1: number; tz1: number } {
  const tx0 = (c % chunksX(g)) * CHUNK, tz0 = Math.floor(c / chunksX(g)) * CHUNK;
  return { tx0, tz0, tx1: Math.min(g.w, tx0 + CHUNK), tz1: Math.min(g.h, tz0 + CHUNK) };
}

/** How many of a chunk's tiles are flooded: the chunk is rebuilt only when this changes (TECH.md). */
export function floodedInChunk(g: Grid, c: number, level: number): number {
  const b = chunkBounds(g, c);
  let n = 0;
  for (let tz = b.tz0; tz < b.tz1; tz++) for (let tx = b.tx0; tx < b.tx1; tx++) if (isFlooded(g, tx, tz, level)) n++;
  return n;
}
