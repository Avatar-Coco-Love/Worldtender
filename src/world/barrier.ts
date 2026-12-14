// § barrier: where a closed zone's natural barrier lies (D-063). A barrier tile is a tile of a closed zone with a
// straight neighbour in a zone that is open: the zone's edge as seen from where you can walk. A rockfall piles a few
// big boulders on each such tile (seeded, a stream per tile, so opening one zone never moves another's rocks).
// Pure: render/barrier-view.ts draws what this places, tests check it headless.
import { groundAt, isClosed, type Grid } from '../sim/grid';
import type { GameMap } from './map-load';
import { makeRng } from './noise';
import type { Placed } from './scatter';

export const BARRIER_SALT = 301;
/** Rockfall look (Claude-led, D-069): boulders per tile, size range (metres), how much the top one sits higher. */
export const ROCKFALL = { perTile: 3, size: [1.5, 3.1] as [number, number], stack: 0.55, sink: 0.12, variants: 3 };

const STRAIGHT: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Tiles on the edge of a closed zone that touch open ground (tile index tz * w + tx), in order. */
export function barrierTiles(g: Grid): number[] {
  const out: number[] = [];
  for (let tz = 0; tz < g.h; tz++) for (let tx = 0; tx < g.w; tx++) {
    if (!isClosed(g, tx, tz)) continue;
    const z = g.zone[tz * g.w + tx];
    if (STRAIGHT.some(([dx, dz]) => {
      const nx = tx + dx, nz = tz + dz;
      return nx >= 0 && nz >= 0 && nx < g.w && nz < g.h && g.zone[nz * g.w + nx] !== z && !isClosed(g, nx, nz);
    })) out.push(tz * g.w + tx);
  }
  return out;
}

/** The rockfall's boulders for every closed zone's edge right now (empty once every zone is open). */
export function placeBarrier(map: GameMap): Placed[] {
  const g = map.grid, out: Placed[] = [];
  for (const i of barrierTiles(g)) {
    const tx = i % g.w, tz = Math.floor(i / g.w);
    const rnd = makeRng(map.recipe.seed, BARRIER_SALT * 100000 + i);
    for (let k = 0; k < ROCKFALL.perTile; k++) {
      // Every draw happens for every boulder, so the pile on one tile never depends on another.
      const x = g.x0 + (tx + 0.15 + rnd() * 0.7) * g.tile, z = g.z0 + (tz + 0.15 + rnd() * 0.7) * g.tile;
      const t = rnd(), spin = rnd() * Math.PI * 2, tilt = rnd(), variant = Math.floor(rnd() * ROCKFALL.variants);
      const top = k === ROCKFALL.perTile - 1; // the last one rests on the others: a pile, not a row
      const size = ROCKFALL.size[0] + t * (ROCKFALL.size[1] - ROCKFALL.size[0]) * (top ? 0.7 : 1);
      const y = groundAt(g, x, z) - size * ROCKFALL.sink + (top ? size * ROCKFALL.stack : 0);
      out.push({ x, y, z, spin, tilt, size, variant });
    }
  }
  return out;
}
