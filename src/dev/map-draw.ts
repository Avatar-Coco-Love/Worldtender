// § map draw (dev T3, systems/map.md step 4): the grid as a flat picture, one pixel per tile, for the Map tab.
// Pure: paints into an RGBA byte array, so tests run it in Node. Flooded tiles are shaded blue on every layer but
// Depth, which shows the water itself. Closed zones are darkened on the Zone layer; the Seen layer shows the map as
// the player has it (D-062). Colours are dev-only picks (Claude-led, D-068, D-069).
import { CHUNK, chunkOf, isClosed, isFlooded, tileCentre, tileHeight, type Grid } from '../sim/grid';
import { isSeen } from '../sim/reveal';
import { tileWalkCost, type MoveConfig } from '../sim/path';
import type { GameMap } from '../world/map-load';

export type Layer = 'height' | 'biome' | 'zone' | 'depth' | 'walk' | 'seen';
export const LAYERS: { id: Layer; label: string }[] = [
  { id: 'height', label: 'Height' }, { id: 'biome', label: 'Biome' }, { id: 'zone', label: 'Zone' },
  { id: 'depth', label: 'Depth' }, { id: 'walk', label: 'Walk' }, { id: 'seen', label: 'Seen' },
];

type RGB = [number, number, number];
const hex = (h: number): RGB => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
export const MAP_COLOURS = {
  biome: { sand: hex(0xd8c08a), salt: hex(0xeeeae0), rock: hex(0x7d6e60), silt: hex(0x6f7a5a) } as Record<string, RGB>,
  unknown: hex(0xcc33cc),
  zones: [hex(0x3a4350), hex(0xe9b44c), hex(0x5fa8d3), hex(0x9bc76a), hex(0xd9748a), hex(0xb48ee0)],
  low: hex(0x1c2430), high: hex(0xf3ead8),
  shallow: hex(0x7fc4e8), deep: hex(0x0b2f5a), flood: hex(0x2f6f9f),
  easy: hex(0x5fbf6a), hard: hex(0xd9534f), blocked: hex(0x20252c),
  unseen: hex(0x14181e), closed: hex(0x101317),
};
/** How strongly a closed zone is darkened on the Zone layer. */
export const CLOSED_SHADE = 0.6;
/** Depth at which the Depth layer reaches its darkest blue (metres). */
export const DEPTH_FULL = 8;
/** How strongly flooded tiles are tinted on the other layers. */
export const FLOOD_TINT = 0.45;

const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const unit = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Lowest and highest tile heights (the Height layer's scale). */
export function tileRange(g: Grid): { min: number; max: number } {
  let min = Infinity, max = -Infinity;
  for (let tz = 0; tz < g.h; tz++) for (let tx = 0; tx < g.w; tx++) {
    const v = tileHeight(g, tx, tz);
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return { min, max };
}

/** Paint `layer` at water `level` into `out` (RGBA, w × h pixels, row by row). `seen`: the player's seen grid. */
export function paintLayer(out: Uint8ClampedArray, map: GameMap, layer: Layer, level: number, move: MoveConfig,
  range = tileRange(map.grid), seen: Uint8Array = new Uint8Array(0)): void {
  const g = map.grid, span = Math.max(1e-6, range.max - range.min), names = map.recipe.biomes, C = MAP_COLOURS;
  for (let tz = 0, i = 0; tz < g.h; tz++) for (let tx = 0; tx < g.w; tx++, i++) {
    const h = tileHeight(g, tx, tz), wet = isFlooded(g, tx, tz, level);
    const grey = mix(C.low, C.high, (h - range.min) / span);
    let c: RGB;
    if (layer === 'height') c = grey;
    else if (layer === 'biome') c = C.biome[names[g.biome[i]]] ?? C.unknown;
    else if (layer === 'zone') c = isClosed(g, tx, tz) ? mix(C.zones[g.zone[i] % C.zones.length], C.closed, CLOSED_SHADE) : C.zones[g.zone[i] % C.zones.length];
    else if (layer === 'seen') c = isSeen(seen, g, tx, tz) ? grey : C.unseen;
    else if (layer === 'depth') c = wet ? mix(C.shallow, C.deep, unit((level - h) / DEPTH_FULL)) : mix(C.low, grey, 0.5);
    else {
      const k = tileWalkCost(g, move, level, tx, tz);
      c = Number.isFinite(k) ? mix(C.easy, C.hard, unit((k - 1) / Math.max(1e-6, move.slopeWeight))) : C.blocked;
    }
    if (wet && layer !== 'depth' && !(layer === 'seen' && c === C.unseen)) c = mix(c, C.flood, FLOOD_TINT);
    out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = 255;
  }
}

/** The tile inspector's lines for tile (tx, tz) at water `level`. */
export function tileInfo(map: GameMap, move: MoveConfig, level: number, tx: number, tz: number,
  seen: Uint8Array = new Uint8Array(0)): [string, string][] {
  const g = map.grid, i = tz * g.w + tx, h = tileHeight(g, tx, tz), at = tileCentre(g, tx, tz);
  const zone = g.zone[i] ? map.recipe.zones[g.zone[i] - 1] : null;
  const cost = tileWalkCost(g, move, level, tx, tz), c = chunkOf(g, tx, tz);
  return [
    ['Tile', `${tx}, ${tz}`],
    ['World', `${at.x.toFixed(0)}, ${at.z.toFixed(0)} m`],
    ['Height', `${h.toFixed(2)} m`],
    ['Biome', map.recipe.biomes[g.biome[i]] ?? '?'],
    ['Zone', zone ? `${zone.name}${isClosed(g, tx, tz) ? ' (closed)' : ''}` : 'none'],
    ['Seen', isSeen(seen, g, tx, tz) ? 'yes' : 'no'],
    ['Flooded', isFlooded(g, tx, tz, level) ? 'yes' : 'no'],
    ['Depth', `${Math.max(0, level - h).toFixed(2)} m`],
    ['Walk cost', Number.isFinite(cost) ? `×${cost.toFixed(2)}` : 'blocked'],
    ['Chunk', `${c} (${Math.floor(tx / CHUNK)}, ${Math.floor(tz / CHUNK)})`],
  ];
}
