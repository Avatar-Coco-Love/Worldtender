// § walk: players and their movement (D-060). Players are a list (co-op rule, D-048); every move is a command with
// a player id: `moveTo` (a tap: A* route) or `walk` (a held direction; zero stops). Movement runs in the fixed tick;
// render interpolates between `prev` and the current position.
import { canStep, findPath, type MoveConfig } from './path';
import { tileOf, type Grid } from './grid';
import { revealAround } from './reveal';
import type { GatherNote, GatherTask } from './gather';

export interface Player {
  id: string;
  /** World position (metres) now and at the previous tick (render blends the two). */
  x: number;
  z: number;
  prevX: number;
  prevZ: number;
  /** Direction of the last step (radians, 0 = +z, π/2 = +x): the way the explorer faces. */
  heading: number;
  /** Points still to walk through (from a `moveTo`), in order. */
  path: { x: number; z: number }[];
  /** Where the current `moveTo` ends (null when idle or walking by keys): the destination ring. */
  target: { x: number; z: number } | null;
  /** Held walking direction (unit length or zero), from `walk`. */
  dir: { x: number; z: number };
  /** True if a step happened in the last tick (render bobs and turns). */
  moving: boolean;
  /** Tiles this player has seen: one bit per tile (D-062; sim/reveal.ts). Empty until the first tick. */
  seen: Uint8Array;
  /** The tile index the map was last revealed around (-1: not yet). */
  seenAt: number;
  /** What this player carries: units per resource id (M3 step 1; capacity in GatherConfig). */
  pack: Record<string, number>;
  /** The gathering errand under way (sim/gather.ts), or null. */
  gather: GatherTask | null;
  /** Why the last errand ended (the HUD says so); cleared by the next command. */
  note: GatherNote;
  /** The finished piece stood in at the last tick, or -1 outside (sim/storage.ts: walking in puts the pack away). */
  inBase: number;
  /** Units put away on walking in (the HUD says "Stored n" while `note` is 'stored'). */
  stored: number;
}

export type WalkCommand =
  | { type: 'moveTo'; player: string; x: number; z: number }
  | { type: 'walk'; player: string; dx: number; dz: number };

/** What movement needs besides the state: the map grid and the walking numbers. */
export interface WalkWorld { grid: Grid; move: MoveConfig }

export function makePlayer(id: string, x: number, z: number): Player {
  return { id, x, z, prevX: x, prevZ: z, heading: 0, path: [], target: null, dir: { x: 0, z: 0 }, moving: false,
    seen: new Uint8Array(0), seenAt: -1, pack: {}, gather: null, note: '', inBase: -1, stored: 0 };
}

/** Apply one walking command. Unknown player ids are ignored (a late co-op message must not crash the sim). */
export function applyWalk(players: Player[], world: WalkWorld, level: number, cmd: WalkCommand): void {
  const p = players.find((q) => q.id === cmd.player);
  if (!p) return;
  p.gather = null; p.note = ''; // walking away ends a gathering errand
  if (cmd.type === 'walk') {
    const len = Math.hypot(cmd.dx, cmd.dz);
    p.dir = len > 1e-6 ? { x: cmd.dx / len, z: cmd.dz / len } : { x: 0, z: 0 };
    p.path = []; p.target = null; // a held direction replaces a tap route; zero stops
    return;
  }
  p.dir = { x: 0, z: 0 };
  const r = findPath(world.grid, world.move, level, p.x, p.z, cmd.x, cmd.z);
  p.path = r.points;
  p.target = r.points.length ? r.points[r.points.length - 1] : null;
}

/** Move every player for one tick of `dt` seconds. */
export function stepPlayers(players: Player[], world: WalkWorld, level: number, dt: number): void {
  for (const p of players) {
    p.prevX = p.x; p.prevZ = p.z;
    const sx = p.x, sz = p.z;
    let budget = world.move.walkSpeed * dt;
    if (p.dir.x !== 0 || p.dir.z !== 0) {
      stepFree(p, world, level, p.dir.x * budget, p.dir.z * budget);
    } else {
      while (budget > 1e-9 && p.path.length) {
        const to = p.path[0];
        const d = Math.hypot(to.x - p.x, to.z - p.z);
        if (d <= budget) { p.x = to.x; p.z = to.z; budget -= d; p.path.shift(); continue; }
        p.x += ((to.x - p.x) / d) * budget; p.z += ((to.z - p.z) / d) * budget;
        budget = 0;
      }
      if (!p.path.length) p.target = null;
    }
    const mx = p.x - sx, mz = p.z - sz;
    p.moving = Math.hypot(mx, mz) > 1e-6;
    if (p.moving) p.heading = Math.atan2(mx, mz);
    // § reveal: the map fills in around the walker each time they reach a new tile (D-062).
    const t = tileOf(world.grid, p.x, p.z), ti = t.tz * world.grid.w + t.tx;
    if (ti !== p.seenAt) { revealAround(p, world.grid, p.x, p.z, world.move.revealRadius); p.seenAt = ti; }
  }
}

/** A held-direction step: blocked steps slide along x or z alone, else stop. Stays inside the map. */
function stepFree(p: Player, world: WalkWorld, level: number, dx: number, dz: number): void {
  const g = world.grid;
  const ok = (x: number, z: number): boolean => {
    const inside = x > g.x0 && z > g.z0 && x < g.x0 + g.w * g.tile && z < g.z0 + g.h * g.tile;
    if (!inside) return false;
    const a = tileOf(g, p.x, p.z), b = tileOf(g, x, z);
    return (a.tx === b.tx && a.tz === b.tz) || canStep(g, world.move, level, a.tx, a.tz, b.tx, b.tz);
  };
  if (ok(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; } else if (dx !== 0 && ok(p.x + dx, p.z)) p.x += dx;
  else if (dz !== 0 && ok(p.x, p.z + dz)) p.z += dz;
}
