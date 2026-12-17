// § path: A* on the tile grid (D-060). 8 neighbours, no corner cutting, cost = distance × (1 + slope penalty),
// a rise over `maxStep` per tile blocks, deep water blocks. The search is capped so a far tap never stalls a frame;
// when the goal cannot be reached it walks to the nearest reachable tile it found. Then line-of-sight smoothing.
// M3 step 5b (systems/floors.md): every query takes a floor (0 ground, 1 upper; left out = ground). The upper floor is
// flat, stands only on finished upper pieces and has its own walls; the search moves between floors on a ladder tile
// for `climbSeconds` of walking. A point on the upper floor carries `level: 1`.
// Build 41 (D-106, B-031): a straight line is walked whenever it can be; a tap just over a ledge's edge (within
// `tapSlack`) ends below it when that saves more than `stopShort` metres of walk per metre short; an unreachable tap
// (a pond, a closed zone) ends at the best place by the same score, the near bank and not the far one; smoothing
// jumps to the farthest point in sight, not the last before the first it loses.
// Build 52 (D-123, B-045, B-046): the walker has a body (`bodyRadius`); a route's points are each tile's free point
// (sim/solids.ts), a step between tiles near solids needs a clear line between them, smoothing never cuts a line the
// body would rub, and a tap inside a solid ends at the nearest clear spot.
import { INDOOR, inMap, isClosed, LADDER, tileCentre, tileHeight, tileOf, type Grid } from './grid';
import { freePoint, nearestClear, segmentClear, touched } from './solids';

/** Walking numbers, from `src/data/movement.json` (sim never imports data; the caller passes them in). */
export interface MoveConfig {
  /** Walking speed, m/s (D-064). */
  walkSpeed: number;
  /** A rise up to this many metres per tile costs nothing extra. */
  slopeFrom: number;
  /** A rise over this many metres per tile blocks. */
  maxStep: number;
  /** Extra cost at the steepest walkable rise (cost × (1 + slopeWeight)). */
  slopeWeight: number;
  /** Water deeper than this over a tile blocks it (metres). */
  maxWade: number;
  /** Most tiles one search may expand. */
  searchCap: number;
  /** The map fills in around the walker out to this many metres (D-062). */
  revealRadius: number;
  /** Seconds a ladder climb takes (M3 step 5b); the search counts it as that long a walk. Left out: 1. */
  climbSeconds?: number;
  /** Walking speed multiplier while the game is in development (owner, D-105). Left out: 1. */
  speedBoost?: number;
  /** Metres of detour worth walking per metre closer to a tapped spot (D-106). Left out: 4. */
  stopShort?: number;
  /** A tile this close to a tapped spot (metres) may end the walk in place of the tapped tile (D-106). Left out: 0.75. */
  tapSlack?: number;
  /** The explorer's body: a circle of this radius in metres (Build 52, D-123) kept clear of solids. Left out: 0. */
  bodyRadius?: number;
}

/** Metres per second a player walks: `walkSpeed` × the development boost (a dev override per player wins). */
export const walkSpeedOf = (cfg: MoveConfig, boost?: number): number => cfg.walkSpeed * Math.max(0, boost ?? cfg.speedBoost ?? 1);

/** A point on a route: world metres, and the floor when it is not the ground (a change of floor is a climb). */
export interface PathPoint { x: number; z: number; level?: number }

export interface PathResult {
  /** World points to walk through, in order (the start is not included). Empty when already there. */
  points: PathPoint[];
  /** True when the goal tile itself was reached (otherwise the walk ends at the nearest reachable tile). */
  reached: boolean;
  /** Tiles expanded: never more than the cap. */
  expanded: number;
}

const SQRT2 = Math.SQRT2;
const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Can the walker stand on this tile at this water level? Not in a zone still closed behind its barrier (D-063), not
 * under a building (M3 step 2). On the upper floor: only on a finished upper piece's floor (M3 step 5b). */
export function standable(g: Grid, cfg: MoveConfig, level: number, tx: number, tz: number, floor = 0): boolean {
  if (floor > 0) return inMap(g, tx, tz) && (g.upper.floor[tz * g.w + tx] & 1) === 1;
  return inMap(g, tx, tz) && !isClosed(g, tx, tz) && g.blocked[tz * g.w + tx] !== 1 && level - tileHeight(g, tx, tz) <= cfg.maxWade;
}

/** Does a ladder join the floors on tile (tx, tz)? */
export const ladderAt = (g: Grid, tx: number, tz: number): boolean => inMap(g, tx, tz) && (g.upper.floor[tz * g.w + tx] & LADDER) !== 0;

/** Rise in metres per tile between two neighbouring tiles (for a diagonal, per tile of distance). The upper floor
 * is flat, and so is a step between two finished ground floors (B-047: the ground under a room on a slope blocked
 * walking across its flat floor). */
function risePerTile(g: Grid, ax: number, az: number, bx: number, bz: number, floor = 0): number {
  if (floor > 0 || (g.blocked[az * g.w + ax] === INDOOR && g.blocked[bz * g.w + bx] === INDOOR)) return 0;
  const d = ax !== bx && az !== bz ? SQRT2 : 1;
  return Math.abs(tileHeight(g, bx, bz) - tileHeight(g, ax, az)) / d;
}

/** Is the edge between straight neighbours a and b walled (M3 step 3: a building's wall)? */
export function walled(g: Grid, ax: number, az: number, bx: number, bz: number, floor = 0): boolean {
  const side = bz > az ? 1 : bx > ax ? 2 : bz < az ? 4 : 8;
  return ((floor > 0 ? g.upper.walls : g.walls)[az * g.w + ax] & side) !== 0;
}

/** Is a wall between tile a and tile b on floor `floor` (D-106's tap slack must not reach through one, B-039)? Straight
 * neighbours: the edge's wall; diagonal ones: both corner routes walled; the same tile: no; farther apart or another
 * floor (`floor` < 0): yes. */
export function wallBetween(g: Grid, ax: number, az: number, bx: number, bz: number, floor = 0): boolean {
  if (floor < 0) return true;
  if (ax === bx && az === bz) return false;
  if (Math.abs(ax - bx) > 1 || Math.abs(az - bz) > 1) return true;
  if (ax === bx || az === bz) return walled(g, ax, az, bx, bz, floor);
  return (walled(g, ax, az, bx, az, floor) || walled(g, bx, az, bx, bz, floor)) &&
    (walled(g, ax, az, ax, bz, floor) || walled(g, ax, bz, bx, bz, floor));
}

/** One step between straight neighbours: both standable, no wall between, and the rise within `maxStep`. */
function straightOk(g: Grid, cfg: MoveConfig, level: number, ax: number, az: number, bx: number, bz: number, floor: number): boolean {
  return standable(g, cfg, level, bx, bz, floor) && !walled(g, ax, az, bx, bz, floor) && risePerTile(g, ax, az, bx, bz, floor) <= cfg.maxStep;
}

/** A step to any of the 8 neighbours on floor `floor`. A diagonal also needs both side tiles open from both ends (no
 * corner cutting). */
export function canStep(g: Grid, cfg: MoveConfig, level: number, ax: number, az: number, bx: number, bz: number, floor = 0): boolean {
  if (ax === bx || az === bz) return straightOk(g, cfg, level, ax, az, bx, bz, floor);
  return standable(g, cfg, level, bx, bz, floor) && risePerTile(g, ax, az, bx, bz, floor) <= cfg.maxStep &&
    straightOk(g, cfg, level, ax, az, bx, az, floor) && straightOk(g, cfg, level, bx, az, bx, bz, floor) &&
    straightOk(g, cfg, level, ax, az, ax, bz, floor) && straightOk(g, cfg, level, ax, bz, bx, bz, floor);
}

/** Body radius (metres) for routes. */
export const bodyOf = (cfg: MoveConfig): number => cfg.bodyRadius ?? 0;

/** Where a route passes through tile (tx, tz) on floor `floor`: its free point (the centre unless solids crowd it). */
export function tilePoint(g: Grid, cfg: MoveConfig, floor: number, tx: number, tz: number): { x: number; z: number } {
  return freePoint(g, floor, tx, tz, bodyOf(cfg)) ?? tileCentre(g, tx, tz);
}

/** Can the body step between neighbouring tiles a and b (Build 52)? Away from solids, yes; near them, both tiles need
 * a free point and a clear line between the two. */
export function bodyStep(g: Grid, cfg: MoveConfig, floor: number, ax: number, az: number, bx: number, bz: number): boolean {
  if (!g.solids || (!touched(g, floor, ax, az) && !touched(g, floor, bx, bz))) return true;
  const r = bodyOf(cfg), a = freePoint(g, floor, ax, az, r), b = freePoint(g, floor, bx, bz, r);
  return !!a && !!b && segmentClear(g, floor, a.x, a.z, b.x, b.z, r);
}

/** Cost of a step in metres, slope penalty included (assumes canStep). */
export function stepCost(g: Grid, cfg: MoveConfig, ax: number, az: number, bx: number, bz: number, floor = 0): number {
  const dist = (ax !== bx && az !== bz ? SQRT2 : 1) * g.tile;
  const over = Math.max(0, risePerTile(g, ax, az, bx, bz, floor) - cfg.slopeFrom) / Math.max(1e-6, cfg.maxStep - cfg.slopeFrom);
  return dist * (1 + cfg.slopeWeight * Math.min(1, over));
}

/** Walk cost of a tile for the Map tab: the mean cost factor (1 = flat) of the straight steps out of it that are
 * open. Infinity when the tile cannot be stood on (deep water, off the map) or no straight step leaves it. */
export function tileWalkCost(g: Grid, cfg: MoveConfig, level: number, tx: number, tz: number): number {
  if (!standable(g, cfg, level, tx, tz)) return Infinity;
  let sum = 0, open = 0;
  for (let i = 0; i < 4; i++) {
    const [dx, dz] = DIRS[i];
    if (!canStep(g, cfg, level, tx, tz, tx + dx, tz + dz)) continue;
    sum += stepCost(g, cfg, tx, tz, tx + dx, tz + dz) / g.tile;
    open++;
  }
  return open ? sum / open : Infinity;
}

// § heap: a binary min-heap of tile indices keyed by f.
class Heap {
  items: number[] = [];
  keys: number[] = [];
  push(i: number, k: number): void {
    const it = this.items, ks = this.keys;
    let n = it.length;
    it.push(i); ks.push(k);
    while (n > 0) {
      const p = (n - 1) >> 1;
      if (ks[p] <= k) break;
      it[n] = it[p]; ks[n] = ks[p]; n = p;
    }
    it[n] = i; ks[n] = k;
  }
  pop(): number {
    const it = this.items, ks = this.keys;
    const top = it[0], last = it.pop()!, lk = ks.pop()!;
    const len = it.length;
    if (len > 0) {
      let n = 0;
      for (;;) {
        let c = 2 * n + 1;
        if (c >= len) break;
        if (c + 1 < len && ks[c + 1] < ks[c]) c++;
        if (ks[c] >= lk) break;
        it[n] = it[c]; ks[n] = ks[c]; n = c;
      }
      it[n] = last; ks[n] = lk;
    }
    return top;
  }
  get size(): number { return this.items.length; }
}

/** Octile distance in metres: never more than the true cost, so A* stays exact. */
function octile(g: Grid, ax: number, az: number, bx: number, bz: number): number {
  const dx = Math.abs(ax - bx), dz = Math.abs(az - bz);
  return (Math.max(dx, dz) + (SQRT2 - 1) * Math.min(dx, dz)) * g.tile;
}

/** Metres of walking a ladder climb counts as in the search. */
export const climbCost = (cfg: MoveConfig): number => (cfg.climbSeconds ?? 1) * walkSpeedOf(cfg);

/** Distance in metres from world point (px, pz) to the nearest point of tile (tx, tz). */
function toTile(g: Grid, tx: number, tz: number, px: number, pz: number): number {
  const x0 = g.x0 + tx * g.tile, z0 = g.z0 + tz * g.tile;
  return Math.hypot(Math.max(x0 - px, 0, px - x0 - g.tile), Math.max(z0 - pz, 0, pz - z0 - g.tile));
}

/** A* from tile (sx, sz) on floor `sf` to tile (gx, gz) on floor `gf`. Returns the route (start included) as indices
 * `floor * w * h + tile` (on the ground, plain tile indices) and whether it ends on the goal tile. Where to end is
 * scored as walk + `stopShort` × distance to `aim` (the tapped point; left out: the goal tile's centre), D-106: once
 * the goal tile is reached, a tile within `tapSlack` of the aim wins if it scores lower (a tap just over a ledge's
 * edge); when it is not reached (a pond, a closed zone, the cap), the best-scoring tile searched (the near bank,
 * not the far one). A caller that must get as close as it can whatever the walk (a build site) passes a huge
 * `stopShort`. */
export function searchTiles(
  g: Grid, cfg: MoveConfig, level: number, sx: number, sz: number, gx: number, gz: number, sf = 0, gf = sf,
  aim: { x: number; z: number } = tileCentre(g, gx, gz),
): { tiles: number[]; reached: boolean; expanded: number } {
  const w = g.w, n = w * g.h, floors = sf > 0 || gf > 0 ? 2 : 1, climb = climbCost(cfg);
  const cost = new Float64Array(n * floors).fill(Infinity);
  const from = new Int32Array(n * floors).fill(-1);
  const closed = new Uint8Array(n * floors);
  const start = sf * n + sz * w + sx, goal = gf * n + gz * w + gx;
  const est = (x: number, z: number, f: number): number => octile(g, x, z, gx, gz) + (f !== gf ? climb : 0);
  cost[start] = 0;
  const open = new Heap();
  open.push(start, est(sx, sz, sf));
  const short = cfg.stopShort ?? 4, slack = cfg.tapSlack ?? 0.75;
  const d0 = toTile(g, sx, sz, aim.x, aim.z) + (sf !== gf ? climb : 0);
  const startNear = d0 <= slack && !wallBetween(g, sx, sz, gx, gz, sf === gf ? sf : -1);
  let best = start, bestS = short * d0, near = startNear ? start : -1, nearS = near < 0 ? Infinity : bestS, expanded = 0;
  const relax = (cur: number, ni: number, c: number, h: number): void => {
    if (c < cost[ni]) { cost[ni] = c; from[ni] = cur; open.push(ni, c + h); }
  };
  while (open.size > 0 && expanded < cfg.searchCap) {
    const cur = open.pop();
    if (closed[cur]) continue;
    closed[cur] = 1;
    expanded++;
    const f = cur >= n ? 1 : 0, t = cur - f * n, cx = t % w, cz = (t - cx) / w;
    // the goal tile counts as no distance (its tapped point is inside it); ties keep the earlier, cheaper tile
    const d = cur === goal ? 0 : toTile(g, cx, cz, aim.x, aim.z) + (f !== gf ? climb : 0), sc = cost[cur] + short * d;
    if (sc < bestS) { best = cur; bestS = sc; }
    // B-039: a tile past a wall from the tapped tile is not "near" it (a tap just inside a room's back wall walked
    // to the outside of that wall instead of round to the door)
    if (d <= slack && sc < nearS && !wallBetween(g, cx, cz, gx, gz, f === gf ? f : -1)) { near = cur; nearS = sc; }
    if (cur === goal) { best = near; break; }
    for (const [dx, dz] of DIRS) {
      const nx = cx + dx, nz = cz + dz, ni = f * n + nz * w + nx;
      if (!inMap(g, nx, nz) || closed[ni] || !canStep(g, cfg, level, cx, cz, nx, nz, f) || !bodyStep(g, cfg, f, cx, cz, nx, nz)) continue;
      relax(cur, ni, cost[cur] + stepCost(g, cfg, cx, cz, nx, nz, f), est(nx, nz, f));
    }
    // § climb: a ladder tile joins the same tile on the other floor
    if (floors > 1 && (g.upper.floor[t] & LADDER) && !closed[(1 - f) * n + t]) relax(cur, (1 - f) * n + t, cost[cur] + climb, est(cx, cz, 1 - f));
  }
  const tiles: number[] = [];
  for (let i = best; i !== -1; i = from[i]) tiles.push(i);
  tiles.reverse();
  return { tiles, reached: best === goal, expanded };
}

/** Is the straight line a → b on floor `floor` walkable (every tile it crosses is a legal step from the one before, and
 * the body clears every solid)? */
export function lineWalkable(g: Grid, cfg: MoveConfig, level: number, ax: number, az: number, bx: number, bz: number, floor = 0): boolean {
  const len = Math.hypot(bx - ax, bz - az);
  const steps = Math.max(1, Math.ceil(len / (g.tile * 0.2)));
  let { tx, tz } = tileOf(g, ax, az);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const n = tileOf(g, ax + (bx - ax) * t, az + (bz - az) * t);
    if (n.tx === tx && n.tz === tz) continue;
    if (Math.abs(n.tx - tx) > 1 || Math.abs(n.tz - tz) > 1 || !canStep(g, cfg, level, tx, tz, n.tx, n.tz, floor)) return false;
    tx = n.tx; tz = n.tz;
  }
  return segmentClear(g, floor, ax, az, bx, bz, bodyOf(cfg)); // Build 52: the body clear of every solid on the way
}

/** Most raw points smoothing looks ahead from each kept point (bounds the line checks on a long route). */
const LOOK_AHEAD = 24;

/** The route from world (x, z) on floor `from` to world (toX, toZ) on floor `to` (D-060, D-106): one straight line
 * when it walks; else A*, ending on the goal tile or, past a long detour, short of it; then the corners dropped where
 * a straight line walks. A change of floor is a point on the ladder tile with the new `level` (a climb). */
export function findPath(g: Grid, cfg: MoveConfig, level: number, x: number, z: number, toX: number, toZ: number,
  from = 0, to = from): PathResult {
  const s = tileOf(g, x, z), n = g.w * g.h;
  // The goal held inside the map: tileOf clamps an outside point to an edge tile, which must not walk off it (B-016).
  const edge = g.tile * 0.01;
  const goal = {
    x: Math.min(g.x0 + g.w * g.tile - edge, Math.max(g.x0 + edge, toX)),
    z: Math.min(g.z0 + g.h * g.tile - edge, Math.max(g.z0 + edge, toZ)),
  };
  const e = tileOf(g, goal.x, goal.z);
  const clear = nearestClear(g, to, goal.x, goal.z, bodyOf(cfg)); // a tap inside a solid ends beside it
  if (clear) { goal.x = clear.x; goal.z = clear.z; }
  const at: PathPoint = to ? { ...goal, level: to } : goal;
  // § straight: on one floor, a line that walks is the route (no slope detour, no tile-centre zigzag; B-031)
  if (from === to && standable(g, cfg, level, e.tx, e.tz, to) && lineWalkable(g, cfg, level, x, z, goal.x, goal.z, to)) {
    return { points: Math.hypot(goal.x - x, goal.z - z) > 1e-9 ? [at] : [], reached: true, expanded: 0 };
  }
  const found = searchTiles(g, cfg, level, s.tx, s.tz, e.tx, e.tz, from, to, goal);
  const fl = (p: PathPoint): number => p.level ?? 0;
  const raw: PathPoint[] = found.tiles.slice(1).map((i) => {
    const f = i >= n ? 1 : 0, t = i - f * n, c = tilePoint(g, cfg, f, t % g.w, Math.floor(t / g.w));
    return f ? { ...c, level: f } : c;
  });
  const last = found.tiles[found.tiles.length - 1], lastFloor = last >= n ? 1 : 0;
  if (found.reached) {
    // replace the last tile's point, unless it is a climb (then the goal comes after it) or the body cannot walk
    // straight from the point before to the goal (Build 52: then the tile's free point stays on the way)
    const before = raw.length > 1 ? raw[raw.length - 2] : { x, z, level: from };
    if (raw.length && fl(before) === to && lineWalkable(g, cfg, level, before.x, before.z, at.x, at.z, to)) raw[raw.length - 1] = at;
    else if (!raw.length || Math.hypot(raw[raw.length - 1].x - at.x, raw[raw.length - 1].z - at.z) > 1e-9 || fl(raw[raw.length - 1]) !== to) raw.push(at);
  } else if (lastFloor === to) {
    // short of the goal: stop at the end tile's point nearest the goal (kept a little inside), if it walks
    const t = last - lastFloor * n, tx = t % g.w, tz = (t - tx) / g.w, inset = g.tile * 0.2;
    const x0 = g.x0 + tx * g.tile, z0 = g.z0 + tz * g.tile;
    const near: PathPoint = {
      x: Math.min(x0 + g.tile - inset, Math.max(x0 + inset, goal.x)), z: Math.min(z0 + g.tile - inset, Math.max(z0 + inset, goal.z)),
    };
    const nc = nearestClear(g, to, near.x, near.z, bodyOf(cfg));
    if (nc) { near.x = nc.x; near.z = nc.z; }
    if (to) near.level = to;
    const prev = raw.length > 1 ? raw[raw.length - 2] : { x, z, level: from };
    if (fl(prev) === to && lineWalkable(g, cfg, level, prev.x, prev.z, near.x, near.z, to)) {
      if (raw.length) raw[raw.length - 1] = near; else raw.push(near);
    }
  }
  // § smoothing: from each kept point, jump to the farthest point within LOOK_AHEAD in straight sight on the same floor
  // (not just the run before the first one out of sight); a climb (a point on another floor) is never skipped. The
  // first point must walk from where the walker stands; if it does not, the route starts at its own tile's centre.
  const points: PathPoint[] = [];
  let ax = x, az = z, af = from, i = 0;
  if (raw.length && fl(raw[0]) === from && !lineWalkable(g, cfg, level, x, z, raw[0].x, raw[0].z, from)) {
    const c = tilePoint(g, cfg, from, s.tx, s.tz);
    points.push(from ? { ...c, level: from } : c);
    ax = c.x; az = c.z;
  }
  while (i < raw.length) {
    let j = i;
    if (fl(raw[i]) === af) {
      let same = i;
      while (same + 1 < raw.length && same + 1 <= i + LOOK_AHEAD && fl(raw[same + 1]) === af) same++;
      for (let k = same; k > i; k--) if (lineWalkable(g, cfg, level, ax, az, raw[k].x, raw[k].z, af)) { j = k; break; }
    }
    points.push(raw[j]);
    ax = raw[j].x; az = raw[j].z; af = fl(raw[j]);
    i = j + 1;
  }
  return { points, reached: found.reached, expanded: found.expanded };
}
