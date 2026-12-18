// § build (M3 step 2, systems/build-mode.md): buildings on the 2 m tile grid. `placeAt` checks the site, takes the
// cost from the pack and sends the explorer to the site; any idle player within reach of an unfinished building
// builds it (`buildSeconds` in all), so walking away pauses it and coming back resumes it. `moveBuilding` is free
// and instant; `takeDown` refunds what was paid to the pack (refused when it will not fit). Footprints block
// walking through `grid.blocked` until finished; then sim/modules.ts walls them and joins them (M3 step 3). A door part
// (`placeDoor`) goes in a free opening at once and is paid for like a piece. Costs come from the pack, then nearby
// storage; a refund that will not fit in the pack goes to storage (sim/storage.ts, M3 step 4). Blueprints and numbers
// come in from data/blueprints.json (sim never imports data). M3 step 5b: the ladder part (`placeLadder`) goes on a
// tile of a finished ground room with a finished room over it, paid for and refunded with its room (systems/floors.md).
// Step 5c: the window part (`placeWindow`) goes in a plain wall side of a finished piece (sim/windows.ts), the same way.
// Build 46 (systems/slopes.md): a ground piece on a slope gets support legs (sim/slopes.ts); they cost extra, paid with
// the piece into `paid`; a move pays or refunds the difference.
import { cornerHeight, inMap, isClosed, isFlooded, type Grid } from './grid';
import { jointsOf, keepDoorOut, linksOf, openingsOf, syncWalls, type OpeningDef } from './modules';
import { baseNear, giveBack, payFrom, roomsOf } from './storage';
import { findPath, type MoveConfig } from './path';
import type { ResourceNode } from './gather';
import { floorOf, type Player } from './walk';
import { WINDOW_PART, windowWhy } from './windows';
import { syncSolids, type CrateDef, type SolidDef, type WallDims } from './solids';
import { addCost, supportFor, type SlopeConfig, type Support } from './slopes';
import { ladderOnObject, type ObjectConfig, type PlacedObject } from './objects';

export interface Blueprint {
  /** Footprint in tiles across (x) and deep (z) before turning. */
  size: [number, number];
  /** Units per resource id. */
  cost: Record<string, number>;
  /** Openings before turning (M3 step 3): where pieces join and doors go. */
  openings?: OpeningDef[];
  /** Openings (indices) that come with a door built in. */
  doors?: number[];
  /** A finished piece of this kind powers its whole link. */
  makesPower?: boolean;
  /** A part that goes into another piece (the door), not a piece of its own: `placeAt` refuses it. */
  part?: boolean;
  /** Power a finished piece of this kind gives its source link (M3 step 4), and power it draws. */
  output?: number;
  draw?: number;
  /** Units a finished room of this kind stores (storage room). */
  holds?: number;
  /** A beacon (M4 step 1b, sim/survival.ts): metres of its own suit-charge field. It needs no power and takes none,
   * stands on the ground floor only, holds no upper piece and takes no window or ladder. */
  field?: number;
  /** A room (Build 56, sim/objects.ts): objects can be placed on its floor. The Room (code id `shelter`) for now. */
  room?: boolean;
  /** A tap (M4 step 2b, Build 48, sim/survival.ts): water refills within this many metres of its footprint. Like a
   * beacon it stands alone (`standsAlone`). */
  tap?: number;
  /** Furniture the body bumps into (Build 52, sim/solids.ts): rectangles or circles, piece-local metres before turning. */
  solids?: SolidDef[];
  /** A storage room's crate slots (Build 52): solid while shown. */
  crates?: CrateDef;
}

/** A piece that stands alone, as a beacon or a tap: no power taken, not a base, no walls, ground floor only, holds
 * nothing up, takes no window or ladder. */
export const standsAlone = (bp: Blueprint | undefined): boolean => !!(bp?.field || bp?.tap);

export interface BuildConfig {
  blueprints: Record<string, Blueprint>;
  /** Sim seconds of work to finish a building. */
  buildSeconds: number;
  /** Slope bands and the support legs' cost (Build 46, sim/slopes.ts): past `fill` + `legMax` a site is too steep. */
  slopes: SlopeConfig;
  /** No footprint tile within this many metres of the spawn. */
  spawnClear: number;
  /** A player works on a building within this many metres of its footprint. */
  reach: number;
  /** Units the pack holds (the same as GatherConfig's): a take-down refund must fit. */
  packCapacity: number;
  /** A powered link reaches buildings within this many metres of its pieces (M3 step 4). */
  powerReach?: number;
  /** Floors a base may have (M3 step 5, systems/floors.md): 2 = the ground and one upper floor. Left out: 1. */
  levels?: number;
  /** Wall thickness, inset and doorway width as drawn (Build 52, sim/solids.ts). Left out: WALL_DEFAULT. */
  walls?: WallDims;
  /** Objects placed in rooms (Build 56, data/objects.json, sim/objects.ts). Left out: none. */
  objects?: ObjectConfig;
}

export interface Building {
  id: number;
  type: string;
  /** The footprint's lowest tile corner (x, z), after turning. */
  tx: number;
  tz: number;
  /** Quarter turns, 0–3. */
  rot: number;
  /** Work done, 0–1 (1 = finished). */
  built: number;
  /** What was taken from the pack, doors included (a take-down gives exactly this back). */
  paid: Record<string, number>;
  /** Openings (indices into the blueprint's list) that have a door in them. */
  doors: number[];
  /** What a storage room holds now, units per resource (M3 step 4). */
  store?: Record<string, number>;
  /** Floor (M3 step 5): 0 or left out = the ground, 1 = upper (stands on finished ground pieces of one link). */
  level?: number;
  /** The tile of this ground room's ladder up (M3 step 5b), if it has one. */
  ladder?: { tx: number; tz: number };
  /** Wall sides with a window in them (M3 step 5c), in blueprint terms like openings: they move and turn with it. */
  windows?: OpeningDef[];
  /** Objects placed in this room (Build 56, sim/objects.ts): room-local cells, so they move and turn with it. */
  objects?: PlacedObject[];
}

/** A building's floor (0 when left out, so older states read as ground). */
export const levelOf = (b: { level?: number }): number => b.level ?? 0;

/** Why a site is refused ('' = fine). The UI words each one. */
export type SiteProblem = '' | 'unknown' | 'outside' | 'closed' | 'water' | 'steep' | 'inTheWay' | 'spawn' | 'noSupport' | 'groundOnly';

export type BuildCommand =
  /** `level`: the floor (M3 step 5); left out = the ground. */
  | { type: 'placeAt'; player: string; blueprint: string; tx: number; tz: number; rot: number; level?: number }
  | { type: 'moveBuilding'; player: string; id: number; tx: number; tz: number; rot: number }
  | { type: 'takeDown'; player: string; id: number }
  /** Put a door part in opening `opening` of building `id` (free, not joined, no door yet). */
  | { type: 'placeDoor'; player: string; id: number; opening: number }
  /** Put a ladder part on tile (tx, tz) of ground room `id` (M3 step 5b; `ladderTarget` says where it may go). */
  | { type: 'placeLadder'; player: string; id: number; tx: number; tz: number }
  /** Put a window part in wall side `side`/`at` (blueprint terms) of piece `id` (M3 step 5c, sim/windows.ts). */
  | { type: 'placeWindow'; player: string; id: number; side: OpeningDef['side']; at: number };

export const BUILD_COMMANDS: readonly string[] = ['placeAt', 'moveBuilding', 'takeDown', 'placeDoor', 'placeLadder', 'placeWindow'];

/** The blueprint ids of the door part and the ladder part. */
export const DOOR = 'door';
export const LADDER_PART = 'ladder';

/** Why a ladder cannot go on a tile ('' = it can): not in a finished ground room, no finished room over the tile, or
 * the room has its ladder already. */
export type LadderWhy = '' | 'noRoom' | 'noRoomAbove' | 'hasLadder';

/** What build commands read and change. */
export interface BuildTarget {
  buildings: Building[];
  nextBuildingId: number;
  players: Player[];
  nodes: ResourceNode[];
  water: { level: number };
  /** Dev free build: no cost, finished at once. */
  freeBuild: boolean;
}

/** Footprint size in tiles after `rot` quarter turns. */
export function footprint(bp: Blueprint, rot: number): { w: number; d: number } {
  return rot % 2 ? { w: bp.size[1], d: bp.size[0] } : { w: bp.size[0], d: bp.size[1] };
}

/** The footprint's lowest corner when it is centred on tile (cx, cz) (odd sizes centre exactly). */
export function cornerFor(bp: Blueprint, rot: number, cx: number, cz: number): { tx: number; tz: number } {
  const f = footprint(bp, rot);
  return { tx: cx - Math.floor((f.w - 1) / 2), tz: cz - Math.floor((f.d - 1) / 2) };
}

/** Distance in metres from (x, z) to a footprint rectangle (0 inside). */
export function distToFootprint(g: Grid, tx: number, tz: number, w: number, d: number, x: number, z: number): number {
  const x0 = g.x0 + tx * g.tile, z0 = g.z0 + tz * g.tile, x1 = x0 + w * g.tile, z1 = z0 + d * g.tile;
  return Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
}

/** The building on floor `level` whose footprint holds tile (tx, tz), or null. */
export function buildingAtTile(cfg: BuildConfig, buildings: Building[], tx: number, tz: number, level = 0): Building | null {
  for (const b of buildings) {
    const bp = cfg.blueprints[b.type];
    if (!bp || levelOf(b) !== level) continue;
    const f = footprint(bp, b.rot);
    if (tx >= b.tx && tz >= b.tz && tx < b.tx + f.w && tz < b.tz + f.d) return b;
  }
  return null;
}

/** Where a ladder part goes for tile (tx, tz): the finished ground room holding it (id -1: none) and why not. */
export function ladderTarget(cfg: BuildConfig, buildings: Building[], tx: number, tz: number): { id: number; why: LadderWhy } {
  const b = buildingAtTile(cfg, buildings, tx, tz, 0), above = buildingAtTile(cfg, buildings, tx, tz, 1);
  if (!b || b.built < 1 || standsAlone(cfg.blueprints[b.type])) return { id: -1, why: 'noRoom' };
  return { id: b.id, why: b.ladder ? 'hasLadder' : !above || above.built < 1 ? 'noRoomAbove' : '' };
}

/** Corner heights across a footprint: the foundation fills from `min` up to `max`. */
export function footprintHeights(g: Grid, tx: number, tz: number, w: number, d: number): { min: number; max: number } {
  let min = Infinity, max = -Infinity;
  for (let z = tz; z <= tz + d; z++) for (let x = tx; x <= tx + w; x++) {
    const h = cornerHeight(g, x, z);
    if (h < min) min = h;
    if (h > max) max = h;
  }
  return { min, max };
}

/** Do two footprints (corner, size) share a tile? */
const overlap = (ax: number, az: number, aw: number, ad: number, bx: number, bz: number, bw: number, bd: number): boolean =>
  bx < ax + aw && ax < bx + bw && bz < az + ad && az < bz + bd;

/** The finished ground pieces a footprint stands on, or null unless every tile of it lies on one (M3 step 5). */
export function supportOf(cfg: BuildConfig, buildings: Building[], tx: number, tz: number, w: number, d: number): Building[] | null {
  const under = new Set<Building>();
  for (let z = tz; z < tz + d; z++) for (let x = tx; x < tx + w; x++) {
    const b = buildingAtTile(cfg, buildings, x, z, 0);
    if (!b || b.built < 1 || standsAlone(cfg.blueprints[b.type])) return null; // a beacon or tap holds nothing up
    under.add(b);
  }
  return [...under];
}

/** The pieces standing on building `b` (upper pieces over a ground piece's footprint, finished or not). */
export function standingOn(cfg: BuildConfig, buildings: Building[], b: Building): Building[] {
  const bp = cfg.blueprints[b.type];
  if (!bp) return [];
  const f = footprint(bp, b.rot);
  return buildings.filter((o) => {
    const ob = cfg.blueprints[o.type];
    if (!ob || levelOf(o) !== levelOf(b) + 1) return false;
    const of = footprint(ob, o.rot);
    return overlap(b.tx, b.tz, f.w, f.d, o.tx, o.tz, of.w, of.d);
  });
}

/** Can blueprint `type` stand with its lowest corner on tile (tx, tz) on floor `level`? `ignore`: a building being
 * moved. An upper piece (level 1) needs its whole footprint on finished ground pieces of one link; the ground under
 * it was checked when those were placed. */
export function siteProblem(t: BuildTarget, g: Grid, cfg: BuildConfig, spawn: { x: number; z: number } | null,
  type: string, tx: number, tz: number, rot: number, ignore = -1, level = 0): SiteProblem {
  const bp = cfg.blueprints[type];
  if (!bp || bp.part || level < 0 || level >= (cfg.levels ?? 1)) return 'unknown';
  const f = footprint(bp, rot);
  if (level > 0 && standsAlone(bp)) return 'groundOnly';
  if (level > 0) {
    const under = supportOf(cfg, t.buildings, tx, tz, f.w, f.d), links = under && linksOf(cfg, t.buildings);
    if (!under || new Set(under.map((b) => links!.get(b.id))).size !== 1) return 'noSupport';
    for (const b of t.buildings) {
      const o = cfg.blueprints[b.type];
      if (b.id === ignore || !o || levelOf(b) !== level) continue;
      const of = footprint(o, b.rot);
      if (overlap(tx, tz, f.w, f.d, b.tx, b.tz, of.w, of.d)) return 'inTheWay';
    }
    return '';
  }
  for (let z = tz; z < tz + f.d; z++) for (let x = tx; x < tx + f.w; x++) {
    if (!inMap(g, x, z)) return 'outside';
    if (isClosed(g, x, z)) return 'closed';
    if (isFlooded(g, x, z, t.water.level)) return 'water';
  }
  if (supportFor(g, cfg.slopes, tx, tz, f.w, f.d).steep) return 'steep';
  for (const b of t.buildings) {
    const o = cfg.blueprints[b.type];
    if (b.id === ignore || !o || levelOf(b) !== 0) continue;
    const of = footprint(o, b.rot);
    if (overlap(tx, tz, f.w, f.d, b.tx, b.tz, of.w, of.d)) return 'inTheWay';
  }
  const inside = (x: number, z: number): boolean => distToFootprint(g, tx, tz, f.w, f.d, x, z) === 0;
  if (t.nodes.some((n) => inside(n.x, n.z)) || t.players.some((p) => inside(p.x, p.z))) return 'inTheWay';
  if (spawn && distToFootprint(g, tx, tz, f.w, f.d, spawn.x, spawn.z) < cfg.spawnClear) return 'spawn';
  return '';
}

/** Resources a player still lacks for blueprint `type` (empty = can pay). `have`: what they can spend (the pack and
 * nearby storage, sim/storage.ts `available`); the pack alone when left out. */
export function missing(p: Player, cfg: BuildConfig, type: string, have0?: Record<string, number>,
  extra: Record<string, number> = {}): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, n] of Object.entries(addCost(cfg.blueprints[type]?.cost ?? {}, extra))) {
    const have = (have0 ?? p.pack)[k] ?? 0;
    if (have < n) out[k] = n - have;
  }
  return out;
}

/** The support a piece of `type` needs at (tx, tz, rot) on floor `level` (sim/slopes.ts); null for an upper piece
 * or a part (they stand on rooms, no legs). */
export function pieceSupport(g: Grid, cfg: BuildConfig, type: string, tx: number, tz: number, rot: number, level = 0): Support | null {
  const bp = cfg.blueprints[type];
  if (!bp || bp.part || level > 0) return null;
  const f = footprint(bp, rot);
  return supportFor(g, cfg.slopes, tx, tz, f.w, f.d);
}

/** Rewrite `grid.blocked` (unfinished footprints), `grid.walls` (finished pieces) and `grid.solids` (Build 52) from every building. */
export function syncBlocked(g: Grid, cfg: BuildConfig, buildings: Building[]): void {
  syncWalls(g, cfg, buildings);
  syncSolids(g, cfg, buildings);
}


const turn = (rot: number): number => ((Math.round(rot) % 4) + 4) % 4;

/** Apply a build command. Bad sites, unknown players or buildings and short packs change nothing but the note. */
export function applyBuild(t: BuildTarget, g: Grid, move: MoveConfig, cfg: BuildConfig,
  spawn: { x: number; z: number } | null, cmd: BuildCommand): void {
  const p = t.players.find((q) => q.id === cmd.player);
  if (!p) return;
  if (cmd.type === 'placeAt') {
    const rot = turn(cmd.rot), level = Math.round(cmd.level ?? 0);
    if (siteProblem(t, g, cfg, spawn, cmd.blueprint, cmd.tx, cmd.tz, rot, -1, level)) { p.note = 'badSite'; return; }
    const bp = cfg.blueprints[cmd.blueprint], legs = pieceSupport(g, cfg, cmd.blueprint, cmd.tx, cmd.tz, rot, level);
    const cost = t.freeBuild ? {} : addCost(bp.cost, legs?.extra ?? {});
    if (!payFrom(g, cfg, t.buildings, p, cost)) { p.note = 'short'; return; }
    // An upper piece comes without built-in doors: the ladder (step 5b) is its way in.
    const b: Building = { id: t.nextBuildingId++, type: cmd.blueprint, tx: cmd.tx, tz: cmd.tz, rot, built: t.freeBuild ? 1 : 0,
      paid: cost, doors: level ? [] : [...(bp.doors ?? [])] };
    if (level) b.level = level;
    t.buildings.push(b);
    if (!level) keepDoorOut(cfg, t.buildings, b);
    syncBlocked(g, cfg, t.buildings);
    p.note = '';
    if (b.built < 1) goBuild(p, g, move, cfg, t.water.level, b);
    return;
  }
  const b = t.buildings.find((q) => q.id === cmd.id);
  if (!b) return;
  if (cmd.type === 'placeDoor') {
    const free = openingsOf(cfg, b).some((o) => o.index === cmd.opening) && !b.doors.includes(cmd.opening) &&
      !jointsOf(cfg, t.buildings, false).get(b.id)?.has(cmd.opening);
    if (!free || levelOf(b) || !cfg.blueprints[DOOR]) { p.note = 'badSite'; return; }
    const cost = t.freeBuild ? {} : { ...cfg.blueprints[DOOR].cost };
    if (!payFrom(g, cfg, t.buildings, p, cost)) { p.note = 'short'; return; }
    for (const [k, n] of Object.entries(cost)) b.paid[k] = (b.paid[k] ?? 0) + n;
    b.doors.push(cmd.opening);
    syncBlocked(g, cfg, t.buildings);
    p.note = '';
    return;
  }
  if (cmd.type === 'placeLadder') {
    const at = ladderTarget(cfg, t.buildings, cmd.tx, cmd.tz);
    if (at.why || at.id !== b.id || !cfg.blueprints[LADDER_PART] || ladderOnObject(g, cfg, b, cmd.tx, cmd.tz)) { p.note = 'badSite'; return; }
    const cost = t.freeBuild ? {} : { ...cfg.blueprints[LADDER_PART].cost };
    if (!payFrom(g, cfg, t.buildings, p, cost)) { p.note = 'short'; return; }
    for (const [k, n] of Object.entries(cost)) b.paid[k] = (b.paid[k] ?? 0) + n;
    b.ladder = { tx: cmd.tx, tz: cmd.tz };
    syncBlocked(g, cfg, t.buildings);
    p.note = '';
    return;
  }
  if (cmd.type === 'placeWindow') {
    const def = { side: cmd.side, at: cmd.at };
    if (windowWhy(cfg, t.buildings, b, def) || !cfg.blueprints[WINDOW_PART]) { p.note = 'badSite'; return; }
    const cost = t.freeBuild ? {} : { ...cfg.blueprints[WINDOW_PART].cost };
    if (!payFrom(g, cfg, t.buildings, p, cost)) { p.note = 'short'; return; }
    for (const [k, n] of Object.entries(cost)) b.paid[k] = (b.paid[k] ?? 0) + n;
    (b.windows ??= []).push(def);
    p.note = '';
    return;
  }
  // § locks (M3 step 5): a piece with something standing on it cannot be moved or taken down.
  if (standingOn(cfg, t.buildings, b).length) { p.note = 'onTop'; return; }
  if (cmd.type === 'moveBuilding') {
    const rot = turn(cmd.rot);
    if (siteProblem(t, g, cfg, spawn, b.type, cmd.tx, cmd.tz, rot, b.id, levelOf(b))) { p.note = 'badSite'; return; }
    if (!t.freeBuild && !payLegDifference(t, g, cfg, p, b, cmd.tx, cmd.tz, rot)) return;
    if (b.ladder) { // the ladder keeps its place in the room (held inside a turned footprint)
      const f = footprint(cfg.blueprints[b.type], rot);
      b.ladder = { tx: cmd.tx + Math.min(b.ladder.tx - b.tx, f.w - 1), tz: cmd.tz + Math.min(b.ladder.tz - b.tz, f.d - 1) };
    }
    b.tx = cmd.tx; b.tz = cmd.tz; b.rot = rot;
    if (!levelOf(b)) keepDoorOut(cfg, t.buildings, b);
    syncBlocked(g, cfg, t.buildings);
    return;
  }
  // § take down: what was paid (its objects' first) and what a storage room holds go to the pack, the rest to the
  // link's other rooms.
  const back: Record<string, number> = {};
  for (const o of b.objects ?? []) for (const [k, n] of Object.entries(o.paid)) back[k] = (back[k] ?? 0) + n;
  for (const [k, n] of Object.entries(b.paid)) back[k] = (back[k] ?? 0) + n;
  for (const [k, n] of Object.entries(b.store ?? {})) back[k] = (back[k] ?? 0) + n;
  let rooms = roomsOf(cfg, t.buildings, b.id).filter((r) => r !== b); // its own link's other rooms, else the nearby base's
  const near = rooms.length ? null : baseNear(g, cfg, t.buildings, p);
  if (near && near !== b) rooms = roomsOf(cfg, t.buildings, near.id).filter((r) => r !== b);
  if (!giveBack(cfg, p, cfg.packCapacity, rooms, back)) { p.note = 'full'; return; }
  t.buildings.splice(t.buildings.indexOf(b), 1);
  syncBlocked(g, cfg, t.buildings);
}

/** § move support: more legs at the new spot pay the difference, fewer give it back (never more than was paid).
 * False (with the note set) when the pack and storage are short or the refund will not fit: the piece stays. */
function payLegDifference(t: BuildTarget, g: Grid, cfg: BuildConfig, p: Player, b: Building, tx: number, tz: number, rot: number): boolean {
  const was = pieceSupport(g, cfg, b.type, b.tx, b.tz, b.rot, levelOf(b))?.extra ?? {};
  const now = pieceSupport(g, cfg, b.type, tx, tz, rot, levelOf(b))?.extra ?? {};
  const pay: Record<string, number> = {}, back: Record<string, number> = {};
  for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) {
    const d = (now[k] ?? 0) - (was[k] ?? 0);
    if (d > 0) pay[k] = d;
    else if (d < 0 && Math.min(-d, b.paid[k] ?? 0) > 0) back[k] = Math.min(-d, b.paid[k] ?? 0);
  }
  if (Object.keys(pay).length && !payFrom(g, cfg, t.buildings, p, pay)) { p.note = 'short'; return false; }
  if (Object.keys(back).length && !giveBack(cfg, p, cfg.packCapacity, roomsOf(cfg, t.buildings, b.id).filter((r) => r !== b), back)) {
    p.note = 'full';
    return false;
  }
  for (const [k, n] of Object.entries(pay)) b.paid[k] = (b.paid[k] ?? 0) + n;
  for (const [k, n] of Object.entries(back)) { b.paid[k] -= n; if (!b.paid[k]) delete b.paid[k]; }
  return true;
}

/** Send a player to just outside a building's footprint (the route ends at the nearest tile it can stand on). */
function goBuild(p: Player, g: Grid, move: MoveConfig, cfg: BuildConfig, level: number, b: Building): void {
  const f = footprint(cfg.blueprints[b.type], b.rot);
  p.gather = null;
  p.dir = { x: 0, z: 0 };
  if (distToFootprint(g, b.tx, b.tz, f.w, f.d, p.x, p.z) <= cfg.reach) { p.path = []; p.target = null; return; }
  // as close to the site as can be reached, however long the walk (D-106: no stopping short of a build site)
  const r = findPath(g, { ...move, stopShort: 1e6 }, level, p.x, p.z, g.x0 + (b.tx + f.w / 2) * g.tile,
    g.z0 + (b.tz + f.d / 2) * g.tile, floorOf(p));
  p.path = r.points;
  p.target = r.points.length ? r.points[r.points.length - 1] : null;
}

/** The unfinished building a player is working on right now (idle and within reach), or null. */
export function buildingWorkedBy(p: Player, g: Grid, cfg: BuildConfig, buildings: Building[]): Building | null {
  if (p.path.length || p.climb || p.dir.x !== 0 || p.dir.z !== 0 || p.gather) return null;
  let best: Building | null = null, bd = Infinity;
  for (const b of buildings) {
    const bp = cfg.blueprints[b.type];
    if (b.built >= 1 || !bp) continue;
    const f = footprint(bp, b.rot), d = distToFootprint(g, b.tx, b.tz, f.w, f.d, p.x, p.z);
    if (d <= cfg.reach && d < bd) { bd = d; best = b; }
  }
  return best;
}

/** One tick of building: each idle player near an unfinished building works on it, facing it. */
export function stepBuild(t: BuildTarget, g: Grid, cfg: BuildConfig, dt: number): void {
  for (const p of t.players) {
    const b = buildingWorkedBy(p, g, cfg, t.buildings);
    if (!b) continue;
    const f = footprint(cfg.blueprints[b.type], b.rot);
    p.heading = Math.atan2(g.x0 + (b.tx + f.w / 2) * g.tile - p.x, g.z0 + (b.tz + f.d / 2) * g.tile - p.z);
    b.built = Math.min(1, b.built + dt / cfg.buildSeconds + 1e-9);
    if (b.built >= 1) { b.built = 1; p.note = 'built'; syncBlocked(g, cfg, t.buildings); } // now walled, walkable inside
  }
}
