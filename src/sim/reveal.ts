// § reveal: the map fills in as you walk (D-062). Each player keeps a bit grid of the tiles they have seen (one bit
// per tile, row by row; co-op rule: per player). The land itself is always drawn; only the map and finds wait on
// it. The Map tab's Seen layer and the dev "Reveal all" cheat (T4) read and write this same grid.
import { tileCentre, tileOf, type Grid } from './grid';

/** Bytes a seen grid needs for this map. */
export const seenBytes = (g: Grid): number => Math.ceil((g.w * g.h) / 8);

/** A player's seen grid, made the right size for this map if it is not yet (a new player starts with none). */
export function seenGrid(p: { seen: Uint8Array }, g: Grid): Uint8Array {
  if (p.seen.length !== seenBytes(g)) p.seen = new Uint8Array(seenBytes(g));
  return p.seen;
}

/** Has tile (tx, tz) been seen? A grid of the wrong size has seen nothing. */
export function isSeen(seen: Uint8Array, g: Grid, tx: number, tz: number): boolean {
  const i = tz * g.w + tx;
  return seen.length === seenBytes(g) && (seen[i >> 3] & (1 << (i & 7))) !== 0;
}

/** Tiles seen (a count of set bits). */
export function seenCount(seen: Uint8Array): number {
  let n = 0;
  for (let v of seen) while (v) { v &= v - 1; n++; }
  return n;
}

/** Mark every tile whose centre is within `radius` metres of (x, z) as seen. Returns how many were new. */
export function revealAround(p: { seen: Uint8Array }, g: Grid, x: number, z: number, radius: number): number {
  const seen = seenGrid(p, g), r = Math.max(0, radius), c = tileOf(g, x, z), span = Math.ceil(r / g.tile) + 1;
  let added = 0;
  for (let tz = Math.max(0, c.tz - span); tz <= Math.min(g.h - 1, c.tz + span); tz++) {
    for (let tx = Math.max(0, c.tx - span); tx <= Math.min(g.w - 1, c.tx + span); tx++) {
      const at = tileCentre(g, tx, tz);
      if (Math.hypot(at.x - x, at.z - z) > r && !(tx === c.tx && tz === c.tz)) continue;
      const i = tz * g.w + tx, bit = 1 << (i & 7);
      if (seen[i >> 3] & bit) continue;
      seen[i >> 3] |= bit;
      added++;
    }
  }
  return added;
}

/** Every tile seen (the dev "Reveal all" cheat). Returns how many were new. */
export function revealAll(p: { seen: Uint8Array }, g: Grid): number {
  const seen = seenGrid(p, g), before = seenCount(seen), n = g.w * g.h;
  seen.fill(255);
  if (n % 8) seen[seen.length - 1] = (1 << (n % 8)) - 1; // no bits past the last tile
  return n - before;
}
