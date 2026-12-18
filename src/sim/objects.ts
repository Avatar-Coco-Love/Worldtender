// § objects (Build 56, systems/base-freedom.md, D-128): furniture and machines placed inside a finished room (a
// blueprint with `room`), on a grid of `cell`-metre cells over the floor inside the walls (10 × 10 in a 3 × 3 room).
// Cells are room-local, before the room's turn, so moving or turning a room carries its objects along. An object
// keeps clear of a lane inside every opening and of the room's ladder tile, overlaps no other object, and leaves a
// walkable path (2 × 2 free cells: the body's width) joining every lane, the ladder and a spot beside each object
// (a flood fill). Each is a solid rectangle (sim/solids.ts). Standing within `reach` metres of a finished one on the
// same floor uses it: water and food refill (sim/survival.ts), the Ration is made at a food store. Placing pays from
// the pack, then nearby storage; an object finishes `seconds` later (free and at once in a free world); taking it
// down refunds what was paid. Numbers and kinds come from data/objects.json (`BuildConfig.objects`).
import { giveBack, payFrom, pieceAt, roomsOf } from './storage';
import { footprint, levelOf, type BuildConfig, type Building } from './build';
import { syncSolids, type Shape } from './solids';
import { SIDE_NAMES } from './modules';
import type { Grid } from './grid';
import type { Player } from './walk';

/** What an object does: refills water or food, the bed (rest), the lamp (light). */
export type ObjectDoes = 'water' | 'food' | 'rest' | 'light';
export interface ObjectDef { label: string; cells: [number, number]; cost: Record<string, number>; does?: ObjectDoes; draw?: number; h?: number }
/** A preferred spot (Random base's kit). */
export interface KitSpot { kind: string; cx: number; cz: number; rot: number }
export interface ObjectConfig {
  cell: number; reach: number; seconds: number; lane: { w: number; d: number };
  kinds: Record<string, ObjectDef>; kit?: KitSpot[];
}
/** A placed object: kind, lowest cell (after its own turn), quarter turns in the room's frame, work done, what was paid. */
export interface PlacedObject { id: number; kind: string; cx: number; cz: number; rot: number; built: number; paid: Record<string, number> }

/** Why an object cannot go somewhere ('' = it can). The UI words each one. */
export type ObjectWhy = '' | 'unknown' | 'noRoom' | 'outside' | 'overlap' | 'lane' | 'ladder' | 'cutOff';

export type ObjectCommand =
  | { type: 'placeObject'; player: string; host: number; kind: string; cx: number; cz: number; rot: number }
  | { type: 'takeObject'; player: string; id: number };
export const OBJECT_COMMANDS: readonly string[] = ['placeObject', 'takeObject'];

const EPS = 1e-6;
const turnOf = (r: number): number => ((Math.round(r) % 4) + 4) % 4;

/** An object's footprint in cells after `rot` quarter turns. */
export function objectSize(def: ObjectDef, rot: number): { w: number; d: number } {
  return rot % 2 ? { w: def.cells[1], d: def.cells[0] } : { w: def.cells[0], d: def.cells[1] };
}

/** The cell grid of a room piece (null: not a room, or no objects config): cells across and deep, cell size, and its
 * corner in room-local metres (centred). */
export function roomGrid(cfg: BuildConfig, b: Building): { nx: number; nz: number; cell: number; x0: number; z0: number } | null {
  const bp = cfg.blueprints[b.type], oc = cfg.objects;
  if (!bp?.room || !oc) return null;
  const tile = 2, inset = 2 * ((cfg.walls?.margin ?? 0.1) + (cfg.walls?.thick ?? 0.2));
  const nx = Math.floor((bp.size[0] * tile - inset) / oc.cell + EPS), nz = Math.floor((bp.size[1] * tile - inset) / oc.cell + EPS);
  return { nx, nz, cell: oc.cell, x0: (-nx * oc.cell) / 2, z0: (-nz * oc.cell) / 2 };
}

/** Turn a room-local offset into the world's frame by `rot` quarter turns (as sim/solids.ts and the view do). */
export function turnLocal(dx: number, dz: number, rot: number): [number, number] {
  let x = dx, z = dz;
  for (let i = 0; i < rot; i++) [x, z] = [z, -x];
  return [x, z];
}

/** World centre of a room piece. */
function centreOf(g: Grid, cfg: BuildConfig, b: Building): { x: number; z: number } {
  const f = footprint(cfg.blueprints[b.type], b.rot);
  return { x: g.x0 + (b.tx + f.w / 2) * g.tile, z: g.z0 + (b.tz + f.d / 2) * g.tile };
}

/** Room-local rectangle [x0, z0, x1, z1] (metres, before the room's turn) of cells (cx, cz, w, d). */
export function cellRect(rg: { cell: number; x0: number; z0: number }, cx: number, cz: number, w: number, d: number): [number, number, number, number] {
  return [rg.x0 + cx * rg.cell, rg.z0 + cz * rg.cell, rg.x0 + (cx + w) * rg.cell, rg.z0 + (cz + d) * rg.cell];
}

/** World rectangle of a room-local one on room `b`. */
export function worldOf(g: Grid, cfg: BuildConfig, b: Building, r: [number, number, number, number]): Shape {
  const c = centreOf(g, cfg, b), [ax, az] = turnLocal(r[0], r[1], b.rot), [bx, bz] = turnLocal(r[2], r[3], b.rot);
  return { x0: c.x + Math.min(ax, bx), z0: c.z + Math.min(az, bz), x1: c.x + Math.max(ax, bx), z1: c.z + Math.max(az, bz) };
}

/** World rectangle of a placed object (its footprint). */
export function objectRect(g: Grid, cfg: BuildConfig, b: Building, o: PlacedObject): Shape | null {
  const rg = roomGrid(cfg, b), def = cfg.objects?.kinds[o.kind];
  if (!rg || !def) return null;
  const s = objectSize(def, o.rot);
  return worldOf(g, cfg, b, cellRect(rg, o.cx, o.cz, s.w, s.d));
}

// § keep clear: lanes inside the openings and the ladder tile, as cell masks of the room's grid.
/** Cells kept clear: `lanes[i]` per opening, `ladder` (may be empty). Cells overlapped by more than EPS count. */
export function clearCells(g: Grid, cfg: BuildConfig, b: Building): { lanes: Set<number>[]; ladder: Set<number> } {
  const rg = roomGrid(cfg, b)!, bp = cfg.blueprints[b.type], oc = cfg.objects!, tile = g.tile;
  const mark = (r: [number, number, number, number]): Set<number> => {
    const out = new Set<number>();
    for (let z = 0; z < rg.nz; z++) for (let x = 0; x < rg.nx; x++) {
      const [a, c, e, f] = cellRect(rg, x, z, 1, 1);
      if (Math.min(e, r[2]) - Math.max(a, r[0]) > EPS && Math.min(f, r[3]) - Math.max(c, r[1]) > EPS) out.add(z * rg.nx + x);
    }
    return out;
  };
  const W = bp.size[0] * tile, D = bp.size[1] * tile, gx = -rg.x0, gz = -rg.z0, hw = oc.lane.w / 2, d = oc.lane.d;
  const lanes = (bp.openings ?? []).map((o) => {
    const s = SIDE_NAMES.indexOf(o.side), along = (s % 2 === 0 ? -W / 2 : -D / 2) + (o.at + 0.5) * tile;
    if (s === 0) return mark([along - hw, gz - d, along + hw, gz]);
    if (s === 2) return mark([along - hw, -gz, along + hw, -gz + d]);
    if (s === 1) return mark([gx - d, along - hw, gx, along + hw]);
    return mark([-gx, along - hw, -gx + d, along + hw]);
  });
  let ladder = new Set<number>();
  if (b.ladder && !levelOf(b)) { // the ladder tile in room-local metres (turned back)
    const c = centreOf(g, cfg, b), back = (4 - b.rot) % 4;
    const [ax, az] = turnLocal(g.x0 + b.ladder.tx * tile - c.x, g.z0 + b.ladder.tz * tile - c.z, back);
    const [bx, bz] = turnLocal(g.x0 + (b.ladder.tx + 1) * tile - c.x, g.z0 + (b.ladder.tz + 1) * tile - c.z, back);
    ladder = mark([Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz)]);
  }
  return { lanes, ladder };
}

/** Why `kind` cannot stand at cell (cx, cz) turned `rot` in room `b` ('' = it can). `ignore`: an object being moved. */
export function objectWhy(g: Grid, cfg: BuildConfig, b: Building | undefined, kind: string, cx: number, cz: number, rot: number,
  ignore = -1): ObjectWhy {
  const def = cfg.objects?.kinds[kind];
  if (!def) return 'unknown';
  const rg = b && b.built >= 1 ? roomGrid(cfg, b) : null;
  if (!b || !rg) return 'noRoom';
  const s = objectSize(def, turnOf(rot));
  if (cx < 0 || cz < 0 || cx + s.w > rg.nx || cz + s.d > rg.nz) return 'outside';
  const occ = new Uint8Array(rg.nx * rg.nz), mine: number[] = [];
  const fill = (o: { cx: number; cz: number }, w: number, d: number, out?: number[]): boolean => {
    let hit = false;
    for (let z = o.cz; z < o.cz + d; z++) for (let x = o.cx; x < o.cx + w; x++) {
      const k = z * rg.nx + x;
      if (occ[k]) hit = true;
      occ[k] = 1;
      out?.push(k);
    }
    return hit;
  };
  const others = (b.objects ?? []).filter((o) => o.id !== ignore && cfg.objects!.kinds[o.kind]);
  for (const o of others) { const os = objectSize(cfg.objects!.kinds[o.kind], o.rot); fill(o, os.w, os.d); }
  if (fill({ cx, cz }, s.w, s.d, mine)) return 'overlap';
  const clear = clearCells(g, cfg, b);
  if (clear.lanes.some((l) => mine.some((k) => l.has(k)))) return 'lane';
  if (mine.some((k) => clear.ladder.has(k))) return 'ladder';
  // § walkable: 2 × 2 blocks of free cells, joined one cell at a time, from the first lane (or any free block)
  const bw = rg.nx - 1, bd = rg.nz - 1, free = (x: number, z: number): boolean =>
    x >= 0 && z >= 0 && x < bw && z < bd && !occ[z * rg.nx + x] && !occ[z * rg.nx + x + 1] && !occ[(z + 1) * rg.nx + x] && !occ[(z + 1) * rg.nx + x + 1];
  const blocksIn = (cells: Set<number>): number[] => {
    const out: number[] = [];
    for (let z = 0; z < bd; z++) for (let x = 0; x < bw; x++)
      if (free(x, z) && [0, 1, rg.nx, rg.nx + 1].some((o) => cells.has(z * rg.nx + x + o))) out.push(z * bw + x);
    return out;
  };
  const starts = clear.lanes.length ? blocksIn(clear.lanes[0]) : [];
  if (!starts.length) for (let k = 0; k < bw * bd && !starts.length; k++) if (free(k % bw, Math.floor(k / bw))) starts.push(k);
  const seen = new Uint8Array(bw * bd), todo = [...starts];
  for (const k of starts) seen[k] = 1;
  while (todo.length) {
    const k = todo.pop()!, x = k % bw, z = Math.floor(k / bw);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz, n = nz * bw + nx;
      if (free(nx, nz) && !seen[n]) { seen[n] = 1; todo.push(n); }
    }
  }
  const reached = (cells: Set<number>): boolean => !cells.size || blocksIn(cells).some((k) => seen[k]);
  if (!clear.lanes.every(reached) || !reached(clear.ladder)) return 'cutOff';
  for (const o of [...others, { kind, cx, cz, rot: turnOf(rot) }]) { // a free block touching each object
    const os = objectSize(cfg.objects!.kinds[o.kind], o.rot), ring = new Set<number>();
    for (let z = o.cz - 1; z <= o.cz + os.d; z++) for (let x = o.cx - 1; x <= o.cx + os.w; x++)
      if (x >= 0 && z >= 0 && x < rg.nx && z < rg.nz && !occ[z * rg.nx + x]) ring.add(z * rg.nx + x);
    if (!blocksIn(ring).some((k) => seen[k])) return 'cutOff';
  }
  return '';
}

/** Would a ladder on tile (tx, tz) stand on an object placed in room `b`? (placeLadder refuses it.) */
export function ladderOnObject(g: Grid, cfg: BuildConfig, b: Building, tx: number, tz: number): boolean {
  const rg = roomGrid(cfg, b);
  if (!b.objects?.length || !rg) return false;
  const cells = clearCells(g, cfg, { ...b, ladder: { tx, tz } }).ladder;
  return b.objects.some((o) => {
    const s = objectSize(cfg.objects!.kinds[o.kind], o.rot);
    for (let z = o.cz; z < o.cz + s.d; z++) for (let x = o.cx; x < o.cx + s.w; x++) if (cells.has(z * rg.nx + x)) return true;
    return false;
  });
}

/** The finished room `p` stands in on its floor (null: none, or not a room). */
export function roomAt(g: Grid, cfg: BuildConfig, buildings: Building[], p: { x: number; z: number; level?: number }): Building | null {
  const b = pieceAt(g, cfg, buildings, p.x, p.z, p.level ?? 0);
  return b && roomGrid(cfg, b) ? b : null;
}

/** The room holding object `id` and the object, or null. */
export function objectById(buildings: Building[], id: number): { b: Building; o: PlacedObject } | null {
  for (const b of buildings) for (const o of b.objects ?? []) if (o.id === id) return { b, o };
  return null;
}

/** What object commands read and change. */
export interface ObjectTarget { buildings: Building[]; nextBuildingId: number; players: Player[]; freeBuild: boolean }

/** Put an object in room `host` with no checks on the player (Random base, and `placeObject` once those pass). */
export function putObject(t: ObjectTarget, g: Grid, cfg: BuildConfig, host: Building, kind: string, cx: number, cz: number, rot: number,
  paid: Record<string, number>): PlacedObject {
  const o: PlacedObject = { id: t.nextBuildingId++, kind, cx, cz, rot: turnOf(rot), built: t.freeBuild ? 1 : 0, paid };
  (host.objects ??= []).push(o);
  syncSolids(g, cfg, t.buildings);
  return o;
}

/** Apply an object command. Placing needs the player inside the finished room on its floor; bad spots, short packs
 * and refunds that will not fit change nothing but the note. */
export function applyObject(t: ObjectTarget, g: Grid, cfg: BuildConfig, cmd: ObjectCommand): boolean {
  const p = t.players.find((q) => q.id === cmd.player);
  if (!p || !cfg.objects) return false;
  if (cmd.type === 'placeObject') {
    const host = t.buildings.find((b) => b.id === cmd.host), def = cfg.objects.kinds[cmd.kind];
    if (!host || !def || roomAt(g, cfg, t.buildings, p)?.id !== host.id ||
      objectWhy(g, cfg, host, cmd.kind, cmd.cx, cmd.cz, cmd.rot)) { p.note = 'badSite'; return false; }
    const cost = t.freeBuild ? {} : { ...def.cost };
    if (!payFrom(g, cfg, t.buildings, p, cost)) { p.note = 'short'; return false; }
    putObject(t, g, cfg, host, cmd.kind, cmd.cx, cmd.cz, cmd.rot, cost);
    p.note = '';
    return true;
  }
  const at = objectById(t.buildings, cmd.id);
  if (!at) return false;
  if (!giveBack(cfg, p, cfg.packCapacity, roomsOf(cfg, t.buildings, at.b.id), { ...at.o.paid })) { p.note = 'full'; return false; }
  at.b.objects!.splice(at.b.objects!.indexOf(at.o), 1);
  if (!at.b.objects!.length) delete at.b.objects;
  syncSolids(g, cfg, t.buildings);
  return true;
}

/** One tick: unfinished objects finish `seconds` after they were placed. */
export function stepObjects(t: { buildings: Building[] }, cfg: BuildConfig, dt: number): void {
  const s = cfg.objects?.seconds ?? 0;
  for (const b of t.buildings) for (const o of b.objects ?? []) if (o.built < 1) o.built = s > 0 ? Math.min(1, o.built + dt / s + 1e-9) : 1;
}

/** The nearest finished object that does `does` within `reach` of `p` (same floor, in a finished room), or null. */
export function objectNear(t: { buildings: Building[] }, g: Grid, cfg: BuildConfig, p: { x: number; z: number; level?: number },
  does: ObjectDoes): { b: Building; o: PlacedObject } | null {
  const oc = cfg.objects;
  if (!oc) return null;
  let best: { b: Building; o: PlacedObject } | null = null, bd = Infinity;
  for (const b of t.buildings) {
    if (b.built < 1 || levelOf(b) !== (p.level ?? 0)) continue;
    for (const o of b.objects ?? []) {
      if (o.built < 1 || oc.kinds[o.kind]?.does !== does) continue;
      const r = objectRect(g, cfg, b, o)!, d = Math.hypot(Math.max(r.x0 - p.x, 0, p.x - r.x1), Math.max(r.z0 - p.z, 0, p.z - r.z1));
      if (d <= oc.reach + 1e-9 && d < bd) { bd = d; best = { b, o }; }
    }
  }
  return best;
}

/** Random base's kit (free world): each kind at its preferred spot, else the first legal spot (turns 0 and 1, cells
 * in order). Returns the objects placed. */
export function furnish(t: ObjectTarget, g: Grid, cfg: BuildConfig, host: Building, kit: KitSpot[]): number {
  let n = 0;
  for (const k of kit) {
    const def = cfg.objects?.kinds[k.kind], rg = roomGrid(cfg, host);
    if (!def || !rg) continue;
    let spot: KitSpot | null = objectWhy(g, cfg, host, k.kind, k.cx, k.cz, k.rot) ? null : k;
    for (let r = 0; r < 2 && !spot; r++) for (let z = 0; z < rg.nz && !spot; z++) for (let x = 0; x < rg.nx && !spot; x++)
      if (!objectWhy(g, cfg, host, k.kind, x, z, r)) spot = { kind: k.kind, cx: x, cz: z, rot: r };
    if (spot) { putObject(t, g, cfg, host, k.kind, spot.cx, spot.cz, spot.rot, {}); n++; }
  }
  return n;
}
