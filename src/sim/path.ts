// § path: A* on the tile grid (D-060). 8 neighbours, no corner cutting, cost = distance × (1 + slope penalty),
// a rise over `maxStep` per tile blocks, deep water blocks. The search is capped so a far tap never stalls a frame;
// when the goal cannot be reached it walks to the nearest reachable tile it found. Then line-of-sight smoothing.
// M3 step 5b (systems/floors.md): every query takes a floor (0 ground, 1 upper; left out = ground). The upper floor is
// flat, stands only on finished upper pieces and has its own walls; the search moves between floors on a ladder tile
// for `climbSeconds` of walking. A point on the upper floor carries `level: 1`.
import { inMap, isClosed, LADDER, tileCentre, tileHeight, tileOf, type Grid } from './grid';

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
}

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
 * is flat. */
function risePerTile(g: Grid, ax: number, az: number, bx: number, bz: number, floor = 0): number {
  if (floor > 0) return 0;
  const d = ax !== bx && az !== bz ? SQRT2 : 1;
  return Math.abs(tileHeight(g, bx, bz) - tileHeight(g, ax, az)) / d;
}

/** Is the edge between straight neighbours a and b walled (M3 step 3: a building's wall)? */
export function walled(g: Grid, ax: number, az: number, bx: number, bz: number, floor = 0): boolean {
  const side = bz > az ? 1 : bx > ax ? 2 : bz < az ? 4 : 8;
  return ((floor > 0 ? g.upper.walls : g.walls)[az * g.w + ax] & side) !== 0;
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
export const climbCost = (cfg: MoveConfig): number => (cfg.climbSeconds ?? 1) * cfg.walkSpeed;

/** A* from tile (sx, sz) on floor `sf` to tile (gx, gz) on floor `gf`. Returns the route (start included) as indices
 * `floor * w * h + tile` (on the ground, plain tile indices) and whether it reached the goal. */
export function searchTiles(
  g: Grid, cfg: MoveConfig, level: number, sx: number, sz: number, gx: number, gz: number, sf = 0, gf = sf,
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
  let best = start, bestH = est(sx, sz, sf), expanded = 0;
  const relax = (cur: number, ni: number, c: number, h: number): void => {
    if (c < cost[ni]) { cost[ni] = c; from[ni] = cur; open.push(ni, c + h); }
  };
  while (open.size > 0 && expanded < cfg.searchCap) {
    const cur = open.pop();
    if (closed[cur]) continue;
    closed[cur] = 1;
    expanded++;
    if (cur === goal) { best = cur; bestH = 0; break; }
    const f = cur >= n ? 1 : 0, t = cur - f * n, cx = t % w, cz = (t - cx) / w;
    const h = est(cx, cz, f);
    if (h < bestH || (h === bestH && cost[cur] < cost[best])) { best = cur; bestH = h; }
    for (const [dx, dz] of DIRS) {
      const nx = cx + dx, nz = cz + dz, ni = f * n + nz * w + nx;
      if (!inMap(g, nx, nz) || closed[ni] || !canStep(g, cfg, level, cx, cz, nx, nz, f)) continue;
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

/** Is the straight line a → b on floor `floor` walkable (every tile it crosses is a legal step from the one before)? */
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
  return true;
}

/** The route from world (x, z) on floor `from` to world (toX, toZ) on floor `to`: A*, then the corners dropped where a
 * straight line walks. A change of floor is a point on the ladder tile with the new `level` (a climb). */
export function findPath(g: Grid, cfg: MoveConfig, level: number, x: number, z: number, toX: number, toZ: number,
  from = 0, to = from): PathResult {
  const s = tileOf(g, x, z), e = tileOf(g, toX, toZ), n = g.w * g.h;
  const found = searchTiles(g, cfg, level, s.tx, s.tz, e.tx, e.tz, from, to);
  const fl = (p: PathPoint): number => p.level ?? 0;
  const raw: PathPoint[] = found.tiles.slice(1).map((i) => {
    const f = i >= n ? 1 : 0, t = i - f * n, c = tileCentre(g, t % g.w, Math.floor(t / g.w));
    return f ? { ...c, level: f } : c;
  });
  if (found.reached) {
    // The goal held inside the map: tileOf clamps an outside point to an edge tile, which must not walk off it (B-016).
    const edge = g.tile * 0.01;
    const goal = {
      x: Math.min(g.x0 + g.w * g.tile - edge, Math.max(g.x0 + edge, toX)),
      z: Math.min(g.z0 + g.h * g.tile - edge, Math.max(g.z0 + edge, toZ)),
    };
    // replace the last tile centre, unless it is a climb (then the goal comes after it)
    const before = raw.length > 1 ? fl(raw[raw.length - 2]) : from, at = to ? { ...goal, level: to } : goal;
    if (raw.length && before === to) raw[raw.length - 1] = at; else raw.push(at);
  }
  // § smoothing: from each kept point, jump to the farthest later point in straight sight on the same floor; a climb
  // (a point on another floor) is never skipped.
  const points: PathPoint[] = [];
  let ax = x, az = z, af = from, i = 0;
  while (i < raw.length) {
    let j = i;
    if (fl(raw[i]) === af) {
      while (j + 1 < raw.length && fl(raw[j + 1]) === af && lineWalkable(g, cfg, level, ax, az, raw[j + 1].x, raw[j + 1].z, af)) j++;
    }
    points.push(raw[j]);
    ax = raw[j].x; az = raw[j].z; af = fl(raw[j]);
    i = j + 1;
  }
  return { points, reached: found.reached, expanded: found.expanded };
}
