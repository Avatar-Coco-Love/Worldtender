// § gather (M3 step 1, D-072): resource nodes, the pack, gathering and regrowth. A tap on a node sends `gatherAt`:
// the explorer walks to just short of it, then takes one unit every `gatherSeconds` until the node is empty or the
// pack is full. Empty or part-used nodes regrow one unit every `regrowSeconds`. Numbers come in from
// data/resources.json (sim never imports data); node spots come from world/nodes.ts.
import { findPath, standable, type MoveConfig, type PathPoint } from './path';
import { inMap, tileOf, type Grid } from './grid';
import { floorOf, type Player } from './walk';

/** One kind of node: how many units it holds and how fast it gives and regrows them (sim seconds). */
export interface NodeType { amount: number; gatherSeconds: number; regrowSeconds: number }

export interface GatherConfig {
  /** Node kinds by id; the id is also the resource that goes in the pack. */
  nodes: Record<string, NodeType>;
  /** Units the pack holds, all resources together. */
  pack: { capacity: number };
  /** Gathering works within this many metres of a node's centre. */
  reach: number;
  /** The explorer stops this many metres short of the node's centre. */
  standOff: number;
}

export interface ResourceNode {
  /** Index in `state.nodes` (stable: placement is seeded). */
  id: number;
  type: string;
  x: number;
  z: number;
  amount: number;
  max: number;
  /** Sim seconds toward the next regrown unit (only counts while not full). */
  regrow: number;
}

/** A player's current gathering errand: the node, and seconds into the current unit. */
export interface GatherTask { node: number; progress: number }
/** Why the last errand ended, for the HUD: '' (still going, or a new command), 'full', 'empty', 'unreachable';
 * building (sim/build.ts): 'built', 'badSite' (refused site), 'short' (the pack cannot pay); storage (sim/storage.ts):
 * 'stored' (the pack went into storage), 'storeFull' (walked in, nothing fit); survival (sim/survival.ts, Build 48):
 * 'ration' (one made), 'ate' (one eaten). */
export type GatherNote = '' | 'full' | 'empty' | 'unreachable' | 'done' | 'built' | 'badSite' | 'short' | 'stored' | 'storeFull' | 'onTop' | 'prefab' | 'noRoom'
  | 'ration' | 'ate';

/** Pack items that are not materials (Build 48): storage never takes them, they stay with the explorer. */
export const RATION = 'ration';
export const PACK_ONLY = new Set([RATION]);

/** `view`: the camera's facing on the ground (any length). With it the explorer stands beside the node, square to
 * the view, so it does not hide the node from the camera (B-017); without it (bots), it stops short on its route. */
export type GatherCommand = { type: 'gatherAt'; player: string; node: number; view?: { x: number; z: number } };

/** A spot from world/nodes.ts. */
export interface NodeSpot { type: string; x: number; z: number }

/** Fresh nodes, full, from placed spots (unknown kinds are skipped). */
export function makeNodes(spots: NodeSpot[], cfg: GatherConfig): ResourceNode[] {
  const out: ResourceNode[] = [];
  for (const s of spots) {
    const t = cfg.nodes[s.type];
    if (t) out.push({ id: out.length, type: s.type, x: s.x, z: s.z, amount: t.amount, max: t.amount, regrow: 0 });
  }
  return out;
}

/** Units in a player's pack, all resources together. */
export const packCount = (p: Player): number => Object.values(p.pack).reduce((a, b) => a + b, 0);

/** Walk to a node and start gathering. Unknown players or nodes are ignored. */
export function applyGather(players: Player[], nodes: ResourceNode[], grid: Grid, move: MoveConfig, level: number,
  cfg: GatherConfig, cmd: GatherCommand): void {
  const p = players.find((q) => q.id === cmd.player), n = nodes[cmd.node];
  if (!p || !n) return;
  p.dir = { x: 0, z: 0 };
  p.note = '';
  const plain = standShort(findPath(grid, move, level, p.x, p.z, n.x, n.z, floorOf(p), 0).points, p, n, cfg.standOff);
  const side = cmd.view ? standBeside(grid, move, level, p, n, cmd.view, cfg.standOff, routeLength(p, plain), floorOf(p)) : null;
  p.path = side ?? plain;
  p.target = p.path.length ? p.path[p.path.length - 1] : null;
  p.gather = { node: n.id, progress: 0 };
}

/** A route to the spot `standOff` metres beside the node, square to the camera's view: the nearer of the two sides
 * that can be walked to without a long detour, or null when neither can (then the caller stops short on the plain route). */
function standBeside(grid: Grid, move: MoveConfig, level: number, from: { x: number; z: number }, n: ResourceNode,
  view: { x: number; z: number }, standOff: number, plainLength: number, floor = 0): PathPoint[] | null {
  const len = Math.hypot(view.x, view.z);
  if (!(len > 1e-6)) return null;
  const sx = (-view.z / len) * standOff, sz = (view.x / len) * standOff; // across the view, on the ground
  const spots = [{ x: n.x + sx, z: n.z + sz }, { x: n.x - sx, z: n.z - sz }]
    .sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z));
  for (const s of spots) {
    const { tx, tz } = tileOf(grid, s.x, s.z);
    if (!inMap(grid, tx, tz) || !standable(grid, move, level, tx, tz)) continue;
    const r = findPath(grid, move, level, from.x, from.z, s.x, s.z, floor, 0);
    if (!r.reached) continue;
    // no long detour round a cliff or a building just to stand on the far side
    if (routeLength(from, r.points) <= plainLength + 3 * standOff) return r.points;
  }
  return null;
}

/** Metres walked along a route from a start point. */
function routeLength(from: { x: number; z: number }, points: { x: number; z: number }[]): number {
  let d = 0, ax = from.x, az = from.z;
  for (const q of points) { d += Math.hypot(q.x - ax, q.z - az); ax = q.x; az = q.z; }
  return d;
}

/** Trim a route to a node so it ends `standOff` metres before the node's centre, on its last straight leg. */
function standShort(points: PathPoint[], from: { x: number; z: number }, n: ResourceNode,
  standOff: number): PathPoint[] {
  const out = points.slice();
  while (out.length) {
    const end = out[out.length - 1];
    if (Math.hypot(end.x - n.x, end.z - n.z) > standOff) break; // already ends short (e.g. the node was unreachable)
    const prev = out.length > 1 ? out[out.length - 2] : from;
    const d = Math.hypot(prev.x - n.x, prev.z - n.z);
    if (d <= standOff) { out.pop(); continue; } // this whole leg is inside the stand-off ring
    const k = standOff / d;
    out[out.length - 1] = { x: n.x + (prev.x - n.x) * k, z: n.z + (prev.z - n.z) * k };
    break;
  }
  return out;
}

/** One tick of gathering for every player, then regrowth for every node. */
export function stepGather(players: Player[], nodes: ResourceNode[], cfg: GatherConfig, dt: number): void {
  for (const p of players) {
    const task = p.gather;
    if (!task || p.path.length) continue; // still walking there
    const n = nodes[task.node], t = n && cfg.nodes[n.type];
    if (!n || !t) { p.gather = null; continue; }
    if (Math.hypot(n.x - p.x, n.z - p.z) > cfg.reach) { p.gather = null; p.note = 'unreachable'; continue; }
    p.heading = Math.atan2(n.x - p.x, n.z - p.z); // face the node while working
    if (n.amount <= 0) { p.gather = null; p.note = 'empty'; continue; }
    if (packCount(p) >= cfg.pack.capacity) { p.gather = null; p.note = 'full'; continue; }
    task.progress += dt;
    if (task.progress + 1e-9 < t.gatherSeconds) continue;
    task.progress = 0;
    n.amount -= 1;
    p.pack[n.type] = (p.pack[n.type] ?? 0) + 1;
    if (n.amount <= 0) { p.gather = null; p.note = 'done'; } else if (packCount(p) >= cfg.pack.capacity) { p.gather = null; p.note = 'full'; }
  }
  for (const n of nodes) {
    const t = cfg.nodes[n.type];
    if (!t || n.amount >= n.max) { n.regrow = 0; continue; }
    n.regrow += dt;
    if (n.regrow + 1e-9 >= t.regrowSeconds) { n.amount += 1; n.regrow = 0; }
  }
}

/** The node a player is working at right now (standing there, not walking), or null. */
export function gatheringAt(p: Player, nodes: ResourceNode[]): ResourceNode | null {
  return p.gather && !p.path.length ? nodes[p.gather.node] ?? null : null;
}
