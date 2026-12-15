// § gather (M3 step 1, D-072): resource nodes, the pack, gathering and regrowth. A tap on a node sends `gatherAt`:
// the explorer walks to just short of it, then takes one unit every `gatherSeconds` until the node is empty or the
// pack is full. Empty or part-used nodes regrow one unit every `regrowSeconds`. Numbers come in from
// data/resources.json (sim never imports data); node spots come from world/nodes.ts.
import { findPath, type MoveConfig } from './path';
import type { Grid } from './grid';
import type { Player } from './walk';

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
 * 'stored' (the pack went into storage), 'storeFull' (walked in, nothing fit). */
export type GatherNote = '' | 'full' | 'empty' | 'unreachable' | 'done' | 'built' | 'badSite' | 'short' | 'stored' | 'storeFull';

export type GatherCommand = { type: 'gatherAt'; player: string; node: number };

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
  const r = findPath(grid, move, level, p.x, p.z, n.x, n.z);
  p.path = standShort(r.points, p, n, cfg.standOff);
  p.target = p.path.length ? p.path[p.path.length - 1] : null;
  p.gather = { node: n.id, progress: 0 };
}

/** Trim a route to a node so it ends `standOff` metres before the node's centre, on its last straight leg. */
function standShort(points: { x: number; z: number }[], from: { x: number; z: number }, n: ResourceNode,
  standOff: number): { x: number; z: number }[] {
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
