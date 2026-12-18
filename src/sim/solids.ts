// § solids (Build 52, D-123; B-045, B-046): what the explorer's body bumps into inside a base. Walls are drawn inset
// from a piece's edge (`walls.margin`, `walls.thick` in data/blueprints.json, the numbers the view draws them with), a
// doorway leaves two posts, and each room's furniture (`solids`, piece-local metres before turning) and storage crates
// (`crates`, shown as the room fills) stand on its floor. All are axis-aligned rectangles or circles in world metres,
// per floor, indexed by tile. The explorer is a circle of `bodyRadius` (data/movement.json): held-direction walking
// pushes the body out of solids and slides along them (sim/walk.ts); routes keep the body clear (sim/path.ts).
// A room's ladder tile is kept clear: furniture and crates that overlap it are left out (and not drawn). Build 56: each
// object placed in a room (sim/objects.ts) is a solid rectangle, its footprint.
import { inMap, type Grid } from './grid';
import { jointsOf, SIDE_NAMES } from './modules';
import type { Blueprint, Building, BuildConfig } from './build';
import { objectRect } from './objects';

/** A solid in blueprint data, piece-local metres before turning (+z the front): a rectangle (w × d) or a circle (r).
 * `look` and `h` are for the view only (what is drawn there and how tall). */
export interface SolidDef { x: number; z: number; w?: number; d?: number; r?: number; look?: string; h?: number }
/** Storage crates (blueprint data): crate side, extra margin for their slight turn, and each slot (x, z). */
export interface CrateDef { size: number; pad: number; at: [number, number][] }
/** Wall numbers shared with the view: thickness, inset from the piece's edge, doorway width (metres). */
export interface WallDims { thick: number; margin: number; door: number }
export const WALL_DEFAULT: WallDims = { thick: 0.2, margin: 0.1, door: 1.25 };

/** What fills one tile of a wall: a panel, a doorway, nothing (joined) or a window. */
export type WallFill = 'wall' | 'door' | 'open' | 'window';

/** A solid in world metres: a rectangle (x0..x1, z0..z1) or, with `r`, a circle centred (x0, z0). */
export interface Shape { x0: number; z0: number; x1: number; z1: number; r?: number }

/** Solids by floor and tile: a shape is listed in every tile within `PAD` of it, so a body of radius ≤ PAD finds every
 * shape it can touch in the tile its centre is in. */
export interface SolidIndex {
  key: string;
  shapes: Shape[];
  byTile: Map<number, number[]>;
  /** Per floor and tile: the clear point nearest the tile's centre for a body of radius `freeR` (null: none). */
  free: Map<number, { x: number; z: number } | null>;
  freeR: number;
}
export const PAD = 0.5;
const EPS = 1e-6;

const lv = (b: Building): number => b.level ?? 0;

// § fills: per side (0 = +z, 1 = +x, 2 = −z, 3 = −x before turning) and tile along it (x for sides 0/2, z for 1/3).
/** Wall fills of a piece: joined (in `joined`) → open, a door in it → doorway, else a wall; then its windows. */
export function fillsOf(bp: Blueprint, b: Building, joined: Map<number, number> | undefined): WallFill[][] {
  const fills: WallFill[][] = [0, 1, 2, 3].map((s) => Array<WallFill>(s % 2 === 0 ? bp.size[0] : bp.size[1]).fill('wall'));
  (bp.openings ?? []).forEach((o, i) => {
    const s = SIDE_NAMES.indexOf(o.side);
    fills[s][o.at] = joined?.has(i) ? 'open' : b.doors.includes(i) ? 'door' : 'wall';
  });
  for (const w of b.windows ?? []) {
    const s = SIDE_NAMES.indexOf(w.side);
    if (fills[s]?.[w.at] === 'wall') fills[s][w.at] = 'window';
  }
  return fills;
}

/** Local rectangles [x0, z0, x1, z1] (piece centre, before turning) of a piece's walls as drawn: each wall tile a slab
 * `margin`..`margin + thick` in from the edge, ends held `margin` in; a doorway keeps a post at each end. */
export function wallRects(bp: Blueprint, fills: WallFill[][], dims: WallDims, tile: number): [number, number, number, number][] {
  const W = bp.size[0] * tile, D = bp.size[1] * tile, out: [number, number, number, number][] = [];
  for (let s = 0; s < 4; s++) {
    const along = s % 2 === 0 ? W : D, across = s % 2 === 0 ? D : W, lo = -along / 2 + dims.margin;
    const outer = across / 2 - dims.margin, inner = outer - dims.thick, sign = s === 0 || s === 1 ? 1 : -1;
    const put = (a: number, b: number): void => {
      if (b - a <= EPS) return;
      const c0 = sign > 0 ? inner : -outer, c1 = sign > 0 ? outer : -inner;
      out.push(s % 2 === 0 ? [a, c0, b, c1] : [c0, a, c1, b]);
    };
    fills[s].forEach((f, k) => {
      const a = Math.max(lo, -along / 2 + k * tile), b = Math.min(-lo, -along / 2 + (k + 1) * tile);
      if (f === 'wall' || f === 'window') put(a, b);
      else if (f === 'door') { const post = (b - a - dims.door) / 2; put(a, a + post); put(b - post, b); }
    });
  }
  return out;
}

/** Turn a local offset by `rot` quarter turns (sim/modules.ts: side s → s + rot; the view turns models the same way). */
function turn(dx: number, dz: number, rot: number): [number, number] {
  let x = dx, z = dz;
  for (let i = 0; i < rot; i++) [x, z] = [z, -x];
  return [x, z];
}

/** World rectangle of a local one on piece `b`. */
function worldRect(g: Grid, bp: Blueprint, b: Building, r: [number, number, number, number]): Shape {
  const odd = b.rot % 2 === 1, w = odd ? bp.size[1] : bp.size[0], d = odd ? bp.size[0] : bp.size[1];
  const cx = g.x0 + (b.tx + w / 2) * g.tile, cz = g.z0 + (b.tz + d / 2) * g.tile;
  const [ax, az] = turn(r[0], r[1], b.rot), [bx, bz] = turn(r[2], r[3], b.rot);
  return { x0: cx + Math.min(ax, bx), z0: cz + Math.min(az, bz), x1: cx + Math.max(ax, bx), z1: cz + Math.max(az, bz) };
}

/** World shape of a furniture solid on piece `b`. */
function solidShape(g: Grid, bp: Blueprint, b: Building, s: SolidDef): Shape {
  if (s.r !== undefined) {
    const c = worldRect(g, bp, b, [s.x, s.z, s.x, s.z]);
    return { x0: c.x0, z0: c.z0, x1: c.x0, z1: c.z0, r: s.r };
  }
  const hw = (s.w ?? 0) / 2, hd = (s.d ?? 0) / 2;
  return worldRect(g, bp, b, [s.x - hw, s.z - hd, s.x + hw, s.z + hd]);
}

/** Bounds of a shape (a circle's square). */
const bounds = (s: Shape): [number, number, number, number] =>
  s.r === undefined ? [s.x0, s.z0, s.x1, s.z1] : [s.x0 - s.r, s.z0 - s.r, s.x0 + s.r, s.z0 + s.r];

/** Crates a storage room shows: one per slot's share of what it holds, rounded up (the view shows the same). */
export function cratesShown(bp: Blueprint, b: Building): number {
  const held = Object.values(b.store ?? {}).reduce((a, n) => a + n, 0), slots = bp.crates?.at.length ?? 0;
  return bp.holds ? Math.min(slots, Math.ceil((held / bp.holds) * slots)) : 0;
}

/** Ladder tiles of finished ground rooms: kept clear on both floors. */
function ladderTiles(buildings: Building[]): { tx: number; tz: number }[] {
  return buildings.filter((b) => b.ladder && b.built >= 1 && !lv(b)).map((b) => b.ladder!);
}

/** The furniture solids and crate slots of piece `b` left out because they overlap a ladder tile (the view leaves
 * them out too). */
export function solidSkips(g: Grid, cfg: BuildConfig, buildings: Building[], b: Building): { solids: Set<number>; crates: Set<number> } {
  const bp = cfg.blueprints[b.type], out = { solids: new Set<number>(), crates: new Set<number>() };
  if (!bp) return out;
  const ladders = ladderTiles(buildings);
  const hits = (s: Shape): boolean => {
    const [x0, z0, x1, z1] = bounds(s);
    return ladders.some((l) => {
      const lx = g.x0 + l.tx * g.tile, lz = g.z0 + l.tz * g.tile;
      return x0 < lx + g.tile - EPS && lx < x1 - EPS && z0 < lz + g.tile - EPS && lz < z1 - EPS;
    });
  };
  (bp.solids ?? []).forEach((s, i) => { if (hits(solidShape(g, bp, b, s))) out.solids.add(i); });
  bp.crates?.at.forEach(([x, z], i) => { if (hits(crateShape(g, bp, b, x, z))) out.crates.add(i); });
  return out;
}

function crateShape(g: Grid, bp: Blueprint, b: Building, x: number, z: number): Shape {
  const h = bp.crates!.size / 2 + bp.crates!.pad;
  return worldRect(g, bp, b, [x - h, z - h, x + h, z + h]);
}

// § sync: rebuilt when a finished piece, its doors, windows, ladder or crates change.
/** Keep `g.solids` in step with the buildings (cheap when nothing changed: called every tick). */
export function syncSolids(g: Grid, cfg: BuildConfig, buildings: Building[]): void {
  let key = `${g.tile}`;
  for (const b of buildings) {
    const bp = cfg.blueprints[b.type];
    if (!bp) continue;
    key += `|${b.id},${b.type},${b.tx},${b.tz},${b.rot},${b.built >= 1 ? 1 : 0},${lv(b)},${b.doors.join('.')},` +
      `${(b.windows ?? []).map((w) => w.side + w.at).join('.')},${b.ladder ? `${b.ladder.tx}.${b.ladder.tz}` : ''},${cratesShown(bp, b)},` +
      (b.objects ?? []).map((o) => `${o.kind}.${o.cx}.${o.cz}.${o.rot}`).join(';');
  }
  if (g.solids?.key === key) return;
  const shapes: Shape[] = [], joints = jointsOf(cfg, buildings, false), dims = cfg.walls ?? WALL_DEFAULT, floors: number[] = [];
  for (const b of buildings) {
    const bp = cfg.blueprints[b.type];
    if (!bp || b.built < 1) continue;
    const add = (s: Shape): void => { shapes.push(s); floors.push(lv(b)); };
    if (!bp.field && !bp.tap && !bp.part) for (const r of wallRects(bp, fillsOf(bp, b, joints.get(b.id)), dims, g.tile)) add(worldRect(g, bp, b, r));
    const skip = solidSkips(g, cfg, buildings, b);
    (bp.solids ?? []).forEach((s, i) => { if (!skip.solids.has(i)) add(solidShape(g, bp, b, s)); });
    const n = cratesShown(bp, b);
    bp.crates?.at.forEach(([x, z], i) => { if (i < n && !skip.crates.has(i)) add(crateShape(g, bp, b, x, z)); });
    for (const o of b.objects ?? []) { const r = objectRect(g, cfg, b, o); if (r) add(r); } // placed objects (Build 56)
  }
  const byTile = new Map<number, number[]>(), n = g.w * g.h;
  shapes.forEach((s, i) => {
    const [x0, z0, x1, z1] = bounds(s);
    const tx0 = Math.floor((x0 - PAD - g.x0) / g.tile), tx1 = Math.floor((x1 + PAD - g.x0) / g.tile);
    const tz0 = Math.floor((z0 - PAD - g.z0) / g.tile), tz1 = Math.floor((z1 + PAD - g.z0) / g.tile);
    for (let tz = tz0; tz <= tz1; tz++) for (let tx = tx0; tx <= tx1; tx++) {
      if (!inMap(g, tx, tz)) continue;
      const k = floors[i] * n + tz * g.w + tx, list = byTile.get(k);
      if (list) list.push(i); else byTile.set(k, [i]);
    }
  });
  g.solids = { key, shapes, byTile, free: new Map(), freeR: -1 };
}

// § queries
/** Signed distance from (px, pz) to a shape (negative inside) and the way out (unit normal). */
export function shapeDistance(s: Shape, px: number, pz: number): { d: number; nx: number; nz: number } {
  if (s.r !== undefined) {
    const dx = px - s.x0, dz = pz - s.z0, l = Math.hypot(dx, dz);
    return l > EPS ? { d: l - s.r, nx: dx / l, nz: dz / l } : { d: -s.r, nx: 1, nz: 0 };
  }
  const cx = Math.min(s.x1, Math.max(s.x0, px)), cz = Math.min(s.z1, Math.max(s.z0, pz));
  const dx = px - cx, dz = pz - cz, l = Math.hypot(dx, dz);
  if (l > EPS) return { d: l, nx: dx / l, nz: dz / l };
  const exits: [number, number, number][] = [[px - s.x0, -1, 0], [s.x1 - px, 1, 0], [pz - s.z0, 0, -1], [s.z1 - pz, 0, 1]];
  const e = exits.reduce((a, b) => (b[0] < a[0] ? b : a));
  return { d: -e[0], nx: e[1], nz: e[2] };
}

/** Shapes that a body centred in tile (tx, tz) on floor `floor` may touch. */
function near(g: Grid, floor: number, tx: number, tz: number): number[] {
  if (!g.solids || !inMap(g, tx, tz)) return [];
  return g.solids.byTile.get(floor * g.w * g.h + tz * g.w + tx) ?? [];
}
const tileAt = (g: Grid, v: number, o: number): number => Math.floor((v - o) / g.tile);

/** Does any solid list tile (tx, tz) on floor `floor` (are there solids within PAD of it)? */
export const touched = (g: Grid, floor: number, tx: number, tz: number): boolean => near(g, floor, tx, tz).length > 0;

/** How deep a body of radius `r` at (x, z) sits in the solids (0: clear). */
export function depthAt(g: Grid, floor: number, x: number, z: number, r: number): number {
  let worst = 0;
  for (const i of near(g, floor, tileAt(g, x, g.x0), tileAt(g, z, g.z0))) worst = Math.max(worst, r - shapeDistance(g.solids!.shapes[i], x, z).d);
  return worst;
}

/** Push a body of radius `r` at (x, z) out of the solids it overlaps (a few passes; corners resolve smoothly). */
export function pushOut(g: Grid, floor: number, x: number, z: number, r: number): { x: number; z: number } {
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (const i of near(g, floor, tileAt(g, x, g.x0), tileAt(g, z, g.z0))) {
      const q = shapeDistance(g.solids!.shapes[i], x, z);
      if (q.d < r - EPS) { x += q.nx * (r - q.d); z += q.nz * (r - q.d); moved = true; }
    }
    if (!moved) break;
  }
  return { x, z };
}

/** Distance from segment a → b to a shape (0 when it crosses a rectangle). */
function segmentDistance(s: Shape, ax: number, az: number, bx: number, bz: number): number {
  const toSeg = (px: number, pz: number): number => {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
    return Math.hypot(ax + dx * t - px, az + dz * t - pz);
  };
  if (s.r !== undefined) return toSeg(s.x0, s.z0) - s.r;
  // Liang–Barsky: does the segment cross the rectangle?
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  const clip = (p: number, q: number): boolean => {
    if (Math.abs(p) < 1e-12) return q >= 0;
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    return true;
  };
  if (clip(-dx, ax - s.x0) && clip(dx, s.x1 - ax) && clip(-dz, az - s.z0) && clip(dz, s.z1 - az)) return 0;
  return Math.min(shapeDistance(s, ax, az).d, shapeDistance(s, bx, bz).d,
    toSeg(s.x0, s.z0), toSeg(s.x1, s.z0), toSeg(s.x0, s.z1), toSeg(s.x1, s.z1));
}

/** Can a body of radius `r` walk the straight line a → b on floor `floor` without touching a solid? Solids it already
 * overlaps at a are ignored (it may walk out of them). */
export function segmentClear(g: Grid, floor: number, ax: number, az: number, bx: number, bz: number, r: number): boolean {
  if (!g.solids || !g.solids.shapes.length) return true;
  const tx0 = tileAt(g, Math.min(ax, bx), g.x0), tx1 = tileAt(g, Math.max(ax, bx), g.x0);
  const tz0 = tileAt(g, Math.min(az, bz), g.z0), tz1 = tileAt(g, Math.max(az, bz), g.z0);
  const seen = new Set<number>();
  for (let tz = tz0; tz <= tz1; tz++) for (let tx = tx0; tx <= tx1; tx++) for (const i of near(g, floor, tx, tz)) {
    if (seen.has(i)) continue;
    seen.add(i);
    const s = g.solids.shapes[i];
    if (shapeDistance(s, ax, az).d < r - EPS) continue;
    if (segmentDistance(s, ax, az, bx, bz) < r - EPS) return false;
  }
  return true;
}

/** Sample points of tile (tx, tz) (a 9 × 9 grid held 0.05 tile inside), nearest `(x, z)` first. */
function samples(g: Grid, tx: number, tz: number, x: number, z: number): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++)
    out.push({ x: g.x0 + (tx + 0.05 + (i * 0.9) / 8) * g.tile, z: g.z0 + (tz + 0.05 + (j * 0.9) / 8) * g.tile });
  return out.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
}

/** Where a body of radius `r` stands in tile (tx, tz) on floor `floor`: the centre when clear, else the clear point
 * nearest it, null when none (cached until the solids change). */
export function freePoint(g: Grid, floor: number, tx: number, tz: number, r: number): { x: number; z: number } | null {
  const cx = g.x0 + (tx + 0.5) * g.tile, cz = g.z0 + (tz + 0.5) * g.tile;
  if (!g.solids || !touched(g, floor, tx, tz)) return { x: cx, z: cz };
  const S = g.solids, k = floor * g.w * g.h + tz * g.w + tx;
  if (S.freeR !== r) { S.free.clear(); S.freeR = r; }
  if (S.free.has(k)) return S.free.get(k)!;
  const p = depthAt(g, floor, cx, cz, r) <= EPS ? { x: cx, z: cz } : samples(g, tx, tz, cx, cz).find((q) => depthAt(g, floor, q.x, q.z, r) <= EPS) ?? null;
  S.free.set(k, p);
  return p;
}

/** The clear spot nearest (x, z) in its tile that a body of radius `r` walks to in a straight line from the tile's
 * free point (a tap inside a crate ends beside it); (x, z) itself when clear; null when the tile has no free point. */
export function nearestClear(g: Grid, floor: number, x: number, z: number, r: number): { x: number; z: number } | null {
  const tx = tileAt(g, x, g.x0), tz = tileAt(g, z, g.z0);
  if (!g.solids || !touched(g, floor, tx, tz)) return { x, z };
  const f = freePoint(g, floor, tx, tz, r);
  if (!f) return null;
  const ok = (q: { x: number; z: number }): boolean => tileAt(g, q.x, g.x0) === tx && tileAt(g, q.z, g.z0) === tz &&
    depthAt(g, floor, q.x, q.z, r) <= EPS && segmentClear(g, floor, f.x, f.z, q.x, q.z, r);
  if (ok({ x, z })) return { x, z };
  const pushed = pushOut(g, floor, x, z, r);
  const best = samples(g, tx, tz, x, z).find(ok) ?? f;
  return ok(pushed) && Math.hypot(pushed.x - x, pushed.z - z) <= Math.hypot(best.x - x, best.z - z) ? pushed : best;
}
