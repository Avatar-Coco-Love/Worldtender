// § windows (M3 step 5c, systems/floors.md, D-085, D-089): the window part goes in a plain wall side of a finished
// piece, on either floor: a tile side along its outer wall that is not an opening (joined, free or with a door), has
// no window yet, and does not face another piece on the same floor. A window is stored on its piece in blueprint
// terms (`Building.windows`, a side and the tile along it, like an opening), so it moves and turns with the piece; it
// is paid for into `paid` and comes back with a take-down. It stays a wall for walking: looks only until M4 daylight.
import { openingsAt, SIDE_NAMES, SIDES, type OpeningDef } from './modules';
import type { Blueprint, Building, BuildConfig } from './build';

/** Why a window cannot go in a wall side ('' = it can): not a wall side of a finished piece, an opening, a window is
 * in it already, or it faces another piece. */
export type WindowWhy = '' | 'noWall' | 'opening' | 'hasWindow' | 'facesRoom';

/** A wall side on the map: its piece, the inside tile, the side it faces (0–3), the same side in blueprint terms, and
 * why a window cannot go there. */
export interface WallSide { id: number; tx: number; tz: number; side: number; def: OpeningDef; why: WindowWhy }

/** The blueprint id of the window part. */
export const WINDOW_PART = 'window';

const lv = (b: Building): number => b.level ?? 0;

/** Every tile side along a blueprint's outer walls, in blueprint terms (side, tile along it). */
function wallDefs(bp: Blueprint): OpeningDef[] {
  const out: OpeningDef[] = [];
  for (let s = 0; s < 4; s++) for (let at = 0; at < bp.size[s % 2 === 0 ? 0 : 1]; at++) out.push({ side: SIDE_NAMES[s], at });
  return out;
}

/** The piece on floor `level` (other than `not`) whose footprint holds tile (tx, tz), finished or not. */
function pieceAt(cfg: BuildConfig, buildings: Building[], tx: number, tz: number, level: number, not: number): Building | null {
  for (const b of buildings) {
    const bp = cfg.blueprints[b.type];
    if (!bp || b.id === not || lv(b) !== level) continue;
    const w = b.rot % 2 ? bp.size[1] : bp.size[0], d = b.rot % 2 ? bp.size[0] : bp.size[1];
    if (tx >= b.tx && tz >= b.tz && tx < b.tx + w && tz < b.tz + d) return b;
  }
  return null;
}

/** Every wall side of piece `b` on the map, each with why a window cannot go in it. */
export function wallSidesOf(cfg: BuildConfig, buildings: Building[], b: Building): WallSide[] {
  const bp = cfg.blueprints[b.type];
  if (!bp || bp.part || bp.field || bp.tap) return []; // a beacon or tap stands alone (build.ts standsAlone): no walls
  const defs = wallDefs(bp), at = openingsAt({ ...bp, openings: defs }, b.tx, b.tz, b.rot);
  const opens = new Set(openingsAt(bp, b.tx, b.tz, b.rot).map((o) => `${o.tx},${o.tz},${o.side}`));
  return at.map((e) => {
    const def = defs[e.index], [dx, dz] = SIDES[e.side];
    const why: WindowWhy = b.built < 1 ? 'noWall' : opens.has(`${e.tx},${e.tz},${e.side}`) ? 'opening'
      : (b.windows ?? []).some((w) => w.side === def.side && w.at === def.at) ? 'hasWindow'
      : pieceAt(cfg, buildings, e.tx + dx, e.tz + dz, lv(b), b.id) ? 'facesRoom' : '';
    return { id: b.id, tx: e.tx, tz: e.tz, side: e.side, def, why };
  });
}

/** The wall sides on floor `level` next to tile (tx, tz): the sides of that tile, seen from inside a piece or from
 * the tile outside it. Those that can take a window come first. Empty: no wall there. */
export function windowSides(cfg: BuildConfig, buildings: Building[], tx: number, tz: number, level = 0): WallSide[] {
  const out: WallSide[] = [];
  for (const b of buildings) {
    if (lv(b) !== level) continue;
    for (const s of wallSidesOf(cfg, buildings, b)) {
      const [dx, dz] = SIDES[s.side];
      if ((s.tx === tx && s.tz === tz) || (s.tx + dx === tx && s.tz + dz === tz)) out.push(s);
    }
  }
  return out.sort((a, c) => (a.why ? 1 : 0) - (c.why ? 1 : 0));
}

/** Why a window cannot go in side `def` of piece `b` ('noWall' when that is not one of its wall sides). */
export function windowWhy(cfg: BuildConfig, buildings: Building[], b: Building, def: OpeningDef): WindowWhy {
  return wallSidesOf(cfg, buildings, b).find((s) => s.def.side === def.side && s.def.at === def.at)?.why ?? 'noWall';
}
