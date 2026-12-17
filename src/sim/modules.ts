// § modules (M3 step 3, systems/build-mode.md): pieces that join at their openings. Each blueprint lists openings
// (a side and a tile along it) before turning; two pieces whose openings face each other across one tile edge are
// joined there, and joined pieces form one **link** (a connected group). A finished power piece powers its whole link
// (Q-023 option a, Proposed). A finished piece's floor is walkable; its outer edges are walls except where an opening
// is joined or has a door (`grid.walls`, a per-tile, per-side mask). An unfinished piece blocks its footprint whole.
// M3 step 5 (systems/floors.md): pieces join only pieces on their own floor; an upper piece joins the link of the
// ground pieces it stands on. Step 5b: the upper floor has its own floor and wall masks (`grid.upper`), and a ladder
// in a ground room joins the floors on its tile while a finished upper piece is over it.
import { INDOOR, inMap, LADDER, type Grid } from './grid';
import type { Blueprint, Building, BuildConfig } from './build';

/** Sides in order: 0 = +z (the front at rot 0), 1 = +x, 2 = −z, 3 = −x. A quarter turn moves side s to s + 1. */
export const SIDES: readonly [number, number][] = [[0, 1], [1, 0], [0, -1], [-1, 0]];
export const SIDE_NAMES = ['s', 'e', 'n', 'w'] as const;
export type SideName = (typeof SIDE_NAMES)[number];

/** An opening in blueprint data: a side and the tile along it (x for s/n, z for e/w), before turning. */
export interface OpeningDef { side: SideName; at: number }

/** An opening on the map: the inside tile, the side it faces (0–3) and its index in the blueprint's list. */
export interface Opening { tx: number; tz: number; side: number; index: number }

/** A building's floor (sim/build.ts `levelOf`, repeated here: build.ts imports this file). */
const lv = (b: Building): number => b.level ?? 0;

/** A beacon or a tap (sim/build.ts `standsAlone`, repeated: build.ts imports this file): no floor to walk on. */
const standsAloneBp = (bp: Blueprint): boolean => !!(bp.field || bp.tap);

/** Bit for side `s` in `grid.walls`. */
export const wallBit = (s: number): number => 1 << s;

/** Rotate a local offset (dx, dz) by `rot` quarter turns, the same way the view turns a model (side s → s + rot). */
function turnVec(dx: number, dz: number, rot: number): [number, number] {
  let x = dx, z = dz;
  for (let i = 0; i < rot; i++) [x, z] = [z, -x];
  return [x, z];
}

/** A blueprint's openings on the map when its lowest corner is (tx, tz) after `rot` quarter turns. */
export function openingsAt(bp: Blueprint, tx: number, tz: number, rot: number): Opening[] {
  const [W, D] = bp.size, odd = rot % 2 === 1, w = odd ? D : W, d = odd ? W : D;
  return (bp.openings ?? []).map((o, index) => {
    const s = SIDE_NAMES.indexOf(o.side);
    const li = s === 0 || s === 2 ? o.at : s === 1 ? W - 1 : 0;
    const lj = s === 1 || s === 3 ? o.at : s === 0 ? D - 1 : 0;
    const [ox, oz] = turnVec(li - (W - 1) / 2, lj - (D - 1) / 2, rot);
    return { tx: tx + Math.round((w - 1) / 2 + ox), tz: tz + Math.round((d - 1) / 2 + oz), side: (s + rot) % 4, index };
  });
}

export const openingsOf = (cfg: BuildConfig, b: Building): Opening[] =>
  cfg.blueprints[b.type] ? openingsAt(cfg.blueprints[b.type], b.tx, b.tz, b.rot) : [];

/** Do two openings face each other across one tile edge? */
export const faces = (a: { tx: number; tz: number; side: number }, b: { tx: number; tz: number; side: number }): boolean =>
  (a.side + 2) % 4 === b.side && a.tx + SIDES[a.side][0] === b.tx && a.tz + SIDES[a.side][1] === b.tz;

/** What joints, links and power depend on: each counted piece's id, kind, spot, turn and finished or not. Callers that
 * ask every frame (render, HUD) get the last answer back while this key is unchanged (Audit 30: 4–5 O(n²) passes a
 * frame before). */
export function layoutKey(buildings: Building[], built: boolean): string {
  let k = built ? 'b' : 'a';
  for (const b of buildings) if (!built || b.built >= 1) k += `|${b.id},${b.type},${b.tx},${b.tz},${b.rot},${b.built >= 1 ? 1 : 0},${lv(b)}`;
  return k;
}

/** A one-answer memo per config: the result for the last key. Read-only results: callers must not change them. */
export function memoByLayout<T>(): (cfg: BuildConfig, key: string, make: () => T) => T {
  let lastCfg: BuildConfig | null = null, lastKey = '', last: T | undefined;
  return (cfg, key, make) => {
    if (cfg !== lastCfg || key !== lastKey || last === undefined) { last = make(); lastCfg = cfg; lastKey = key; }
    return last;
  };
}
const jointsMemo = [memoByLayout<Map<number, Map<number, number>>>(), memoByLayout<Map<number, Map<number, number>>>()];

/** Every joint: building id → opening index → the building it joins. `built`: only finished pieces count.
 * Read-only: the same map comes back while the layout is unchanged. */
export function jointsOf(cfg: BuildConfig, buildings: Building[], built = true): Map<number, Map<number, number>> {
  return jointsMemo[built ? 1 : 0](cfg, layoutKey(buildings, built), () => findJoints(cfg, buildings, built));
}

function findJoints(cfg: BuildConfig, buildings: Building[], built: boolean): Map<number, Map<number, number>> {
  const list = buildings.filter((b) => !built || b.built >= 1).map((b) => ({ b, ops: openingsOf(cfg, b) }));
  const out = new Map<number, Map<number, number>>();
  for (const x of list) for (const y of list) {
    if (x.b.id >= y.b.id || lv(x.b) !== lv(y.b)) continue;
    for (const a of x.ops) for (const c of y.ops) {
      if (!faces(a, c)) continue;
      if (!out.has(x.b.id)) out.set(x.b.id, new Map());
      if (!out.has(y.b.id)) out.set(y.b.id, new Map());
      out.get(x.b.id)!.set(a.index, y.b.id);
      out.get(y.b.id)!.set(c.index, x.b.id);
    }
  }
  return out;
}

/** Finished upper piece id → the finished pieces one floor down that its footprint overlaps (what it stands on). */
function supports(cfg: BuildConfig, buildings: Building[]): Map<number, number[]> {
  const rect = (b: Building): number[] => {
    const [W, D] = cfg.blueprints[b.type].size, odd = b.rot % 2 === 1;
    return [b.tx, b.tz, b.tx + (odd ? D : W), b.tz + (odd ? W : D)];
  };
  const done = buildings.filter((b) => b.built >= 1 && cfg.blueprints[b.type]), out = new Map<number, number[]>();
  for (const u of done) {
    if (!lv(u)) continue;
    const a = rect(u);
    for (const g of done) {
      const c = rect(g);
      if (lv(g) !== lv(u) - 1 || !(c[0] < a[2] && a[0] < c[2] && c[1] < a[3] && a[1] < c[3])) continue;
      if (!out.has(u.id)) out.set(u.id, []);
      if (!out.has(g.id)) out.set(g.id, []);
      out.get(u.id)!.push(g.id);
      out.get(g.id)!.push(u.id);
    }
  }
  return out;
}
const linksMemo = memoByLayout<Map<number, number>>();

/** Links: each finished piece's link number (pieces joined through openings share one, and an upper piece shares the
 * link of what it stands on, M3 step 5). Read-only: the same map comes back while the layout is unchanged. */
export function linksOf(cfg: BuildConfig, buildings: Building[]): Map<number, number> {
  return linksMemo(cfg, layoutKey(buildings, true), () => findLinks(cfg, buildings));
}

function findLinks(cfg: BuildConfig, buildings: Building[]): Map<number, number> {
  const joints = jointsOf(cfg, buildings), stands = supports(cfg, buildings), link = new Map<number, number>();
  let n = 0;
  for (const b of buildings) {
    if (b.built < 1 || link.has(b.id)) continue;
    const todo = [b.id];
    link.set(b.id, n);
    while (todo.length) {
      const id = todo.pop()!;
      for (const other of [...(joints.get(id)?.values() ?? []), ...(stands.get(id) ?? [])])
        if (!link.has(other)) { link.set(other, n); todo.push(other); }
    }
    n++;
  }
  return link;
}

/** Finished pieces in a link that holds a finished power-making piece (Q-023 a). Reach and the power budget are
 * sim/power.ts `powerOf` (M3 step 4): that is what lights the lamps. */
export function poweredIds(cfg: BuildConfig, buildings: Building[]): Set<number> {
  const link = linksOf(cfg, buildings), live = new Set<number>();
  for (const b of buildings) if (b.built >= 1 && cfg.blueprints[b.type]?.makesPower) live.add(link.get(b.id)!);
  return new Set(buildings.filter((b) => live.has(link.get(b.id) ?? -1)).map((b) => b.id));
}

/** Is an opening passable: joined to another finished piece, or a door is in it? */
export function passable(b: Building, index: number, joints: Map<number, Map<number, number>>): boolean {
  return b.doors.includes(index) || !!joints.get(b.id)?.has(index);
}

/** Rewrite `grid.blocked` (unfinished ground footprints), `grid.walls` (finished ground pieces' outer edges) and
 * `grid.upper` (finished upper floors, their walls and the ladders up to them) from the buildings. */
export function syncWalls(g: Grid, cfg: BuildConfig, buildings: Building[]): void {
  g.blocked.fill(0);
  g.walls.fill(0);
  g.upper.floor.fill(0);
  g.upper.walls.fill(0);
  const joints = jointsOf(cfg, buildings);
  let mask = g.walls;
  const wall = (tx: number, tz: number, s: number): void => {
    if (inMap(g, tx, tz)) mask[tz * g.w + tx] |= wallBit(s);
    const nx = tx + SIDES[s][0], nz = tz + SIDES[s][1];
    if (inMap(g, nx, nz)) mask[nz * g.w + nx] |= wallBit((s + 2) % 4);
  };
  for (const b of buildings) {
    const bp = cfg.blueprints[b.type];
    if (!bp) continue;
    const odd = b.rot % 2 === 1, w = odd ? bp.size[1] : bp.size[0], d = odd ? bp.size[0] : bp.size[1], up = lv(b) > 0;
    if (b.built < 1) {
      if (!up) for (let z = b.tz; z < b.tz + d; z++) for (let x = b.tx; x < b.tx + w; x++) if (inMap(g, x, z)) g.blocked[z * g.w + x] = 1;
      continue;
    }
    mask = up ? g.upper.walls : g.walls;
    if (!up && !standsAloneBp(bp)) for (let z = b.tz; z < b.tz + d; z++) for (let x = b.tx; x < b.tx + w; x++) if (inMap(g, x, z)) g.blocked[z * g.w + x] = INDOOR;
    if (up) for (let z = b.tz; z < b.tz + d; z++) for (let x = b.tx; x < b.tx + w; x++) if (inMap(g, x, z)) g.upper.floor[z * g.w + x] |= 1;
    const open = new Set(openingsOf(cfg, b).filter((o) => passable(b, o.index, joints)).map((o) => `${o.tx},${o.tz},${o.side}`));
    const edge = (x: number, z: number, s: number): void => { if (!open.has(`${x},${z},${s}`)) wall(x, z, s); };
    for (let x = b.tx; x < b.tx + w; x++) { edge(x, b.tz + d - 1, 0); edge(x, b.tz, 2); }
    for (let z = b.tz; z < b.tz + d; z++) { edge(b.tx + w - 1, z, 1); edge(b.tx, z, 3); }
  }
  // § ladders: a finished ground room's ladder joins the floors where a finished upper floor is over it
  for (const b of buildings) {
    const l = b.ladder;
    if (!l || lv(b) || b.built < 1 || !inMap(g, l.tx, l.tz)) continue;
    const i = l.tz * g.w + l.tx;
    if (g.upper.floor[i] & 1) g.upper.floor[i] |= LADDER;
  }
}

/** Free openings (not joined, any piece on floor `level`, finished or not) other than those of `ignore`. */
function freeOpenings(cfg: BuildConfig, buildings: Building[], ignore: number, level: number): Opening[] {
  const joints = jointsOf(cfg, buildings, false);
  return buildings.filter((b) => b.id !== ignore && lv(b) === level).flatMap((b) => openingsOf(cfg, b).filter((o) => !joints.get(b.id)?.has(o.index)));
}

/** Snap (D-041 idea, rules Proposed): the nearest spot within one tile of (tx, tz), at `rot` or a quarter turn more,
 * where one of the piece's openings faces a free opening on floor `level`; `fits` says whether a spot may be used.
 * Null: no snap. */
export function snapSite(cfg: BuildConfig, buildings: Building[], type: string, tx: number, tz: number, rot: number,
  fits: (tx: number, tz: number, rot: number) => boolean, ignore = -1, level = 0): { tx: number; tz: number; rot: number; joints: Opening[] } | null {
  const bp = cfg.blueprints[type];
  if (!bp?.openings?.length) return null;
  const free = freeOpenings(cfg, buildings, ignore, level);
  if (!free.length) return null;
  const tries: { tx: number; tz: number; rot: number; cost: number }[] = [];
  for (const [r, extra] of [[rot, 0], [(rot + 1) % 4, 0.5]] as const)
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) tries.push({ tx: tx + dx, tz: tz + dz, rot: r, cost: Math.abs(dx) + Math.abs(dz) + extra });
  tries.sort((a, b) => a.cost - b.cost);
  for (const t of tries) {
    const mine = openingsAt(bp, t.tx, t.tz, t.rot), joints = mine.filter((o) => free.some((f) => faces(o, f)));
    if (joints.length && fits(t.tx, t.tz, t.rot)) return { tx: t.tx, tz: t.tz, rot: t.rot, joints };
  }
  return null;
}

/** The free opening a door part would go in for a tap on tile (tx, tz): an opening of a ground piece whose inside or
 * outside tile is within one tile, nearest first (upper pieces take no door). `why` is '' when it can take a door. */
export function doorTarget(cfg: BuildConfig, buildings: Building[], tx: number, tz: number):
  { id: number; opening: Opening; why: '' | 'joined' | 'hasDoor' } | null {
  const joints = jointsOf(cfg, buildings, false);
  let best: { id: number; opening: Opening; why: '' | 'joined' | 'hasDoor' } | null = null, bd = Infinity;
  for (const b of buildings) if (!lv(b)) for (const o of openingsOf(cfg, b)) {
    const ox = o.tx + SIDES[o.side][0] * 0.5, oz = o.tz + SIDES[o.side][1] * 0.5, d = Math.hypot(ox - tx, oz - tz);
    if (d > 1.6 || d >= bd) continue;
    bd = d;
    best = { id: b.id, opening: o, why: joints.get(b.id)?.has(o.index) ? 'joined' : b.doors.includes(o.index) ? 'hasDoor' : '' };
  }
  return best;
}

/** A door swallowed by a joint (a corridor joined at the shelter's only door) would seal the link: when the link of
 * `placed` (finished or not) has a door in a joined opening and none in a free one, `placed` gets a door in its free
 * opening farthest from its joints (else the first free opening in the link). Proposed, D-081. */
export function keepDoorOut(cfg: BuildConfig, buildings: Building[], placed: Building): void {
  const joints = jointsOf(cfg, buildings, false), ids = [placed.id], seen = new Set(ids);
  for (let i = 0; i < ids.length; i++) for (const o of joints.get(ids[i])?.values() ?? []) if (!seen.has(o)) { seen.add(o); ids.push(o); }
  const pieces = ids.map((id) => buildings.find((b) => b.id === id)!).filter(Boolean);
  const joined = (b: Building, i: number): boolean => !!joints.get(b.id)?.has(i);
  if (!pieces.some((b) => b.doors.some((i) => joined(b, i))) || pieces.some((b) => b.doors.some((i) => !joined(b, i)))) return;
  for (const b of pieces) {
    const ops = openingsOf(cfg, b), free = ops.filter((o) => !joined(b, o.index));
    if (!free.length) continue;
    const js = ops.filter((o) => joined(b, o.index));
    const far = (o: Opening): number => js.reduce((a, j) => a + Math.hypot(o.tx - j.tx, o.tz - j.tz), 0);
    b.doors.push(free.reduce((best, o) => (far(o) > far(best) ? o : best)).index);
    return;
  }
}
