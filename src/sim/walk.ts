// § walk: players and their movement (D-060). Players are a list (co-op rule, D-048); every move is a command with
// a player id: `moveTo` (a tap: A* route) or `walk` (a held direction; zero stops). Movement runs in the fixed tick;
// render interpolates between `prev` and the current position. M3 step 5b (systems/floors.md): a player is on a floor
// (`level`); a route that changes floor climbs the ladder (`climbSeconds`, standing still); walking onto a ladder
// tile by keys climbs it too. Someone left upstairs with no floor under them (it was taken down) is back downstairs.
import { canStep, findPath, ladderAt, walkSpeedOf, type MoveConfig, type PathPoint } from './path';
import { tileCentre, tileOf, type Grid } from './grid';
import { revealAround } from './reveal';
import { depthAt, pushOut } from './solids';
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
  /** Points still to walk through (from a `moveTo`), in order; a point on another floor is a climb. */
  path: PathPoint[];
  /** Where the current `moveTo` ends (null when idle or walking by keys): the destination ring. */
  target: PathPoint | null;
  /** Floor (M3 step 5b): 0 the ground, 1 upper. */
  level: number;
  /** A ladder climb under way: the floor it goes to and how far it is (0–1), or null. */
  climb: { to: number; t: number } | null;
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
  /** Pieces the last Random base built (the HUD says "Random base: n pieces" while `note` is 'prefab'). */
  placed?: number;
  /** Suit charge 0–100 (M4, sim/survival.ts); an older state without it reads as full. */
  suit?: number;
  /** Water and food 0–100 (M4 step 2a, sim/survival.ts); an older state without them reads as full. */
  water?: number;
  food?: number;
  /** Walk-speed factor from the meters (sim/survival.ts); missing = 1. */
  slow?: number;
  /** The id of the last beacon whose field this player stood in (M4 step 1b; M4 step 3 wakes the explorer there). */
  lastBeacon?: number;
  /** Dev speed slider (Build 41, D-105): this player's walking multiplier in place of `speedBoost`; missing = config. */
  boost?: number;
}

export type WalkCommand =
  /** `level`: the floor tapped (left out = the ground). */
  | { type: 'moveTo'; player: string; x: number; z: number; level?: number }
  | { type: 'walk'; player: string; dx: number; dz: number };

/** What movement needs besides the state: the map grid and the walking numbers. */
export interface WalkWorld { grid: Grid; move: MoveConfig }

export function makePlayer(id: string, x: number, z: number): Player {
  return { id, x, z, prevX: x, prevZ: z, heading: 0, path: [], target: null, level: 0, climb: null, dir: { x: 0, z: 0 }, moving: false,
    seen: new Uint8Array(0), seenAt: -1, pack: {}, gather: null, note: '', inBase: -1, stored: 0, suit: 100, water: 100, food: 100 };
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
  const r = findPath(world.grid, world.move, level, p.x, p.z, cmd.x, cmd.z, floorOf(p), Math.round(cmd.level ?? 0) ? 1 : 0);
  p.path = r.points;
  p.target = r.points.length ? r.points[r.points.length - 1] : null;
}

/** How fast this player walks, as a share of `walkSpeed`: the meters slow an explorer whose suit is empty
 * (sim/survival.ts sets it each tick in the story world; never below 0, missing = full speed). */
export const speedFactor = (p: { slow?: number }): number => Math.max(0, p.slow ?? 1);

/** The floor a player is on, or is climbing to: where a new route starts. */
export const floorOf = (p: { level: number; climb: { to: number } | null }): number => p.climb ? p.climb.to : p.level;

/** Move every player for one tick of `dt` seconds. */
export function stepPlayers(players: Player[], world: WalkWorld, level: number, dt: number): void {
  const g = world.grid;
  for (const p of players) {
    p.prevX = p.x; p.prevZ = p.z;
    const sx = p.x, sz = p.z;
    let budget = walkSpeedOf(world.move, p.boost) * speedFactor(p) * dt;
    const here = tileOf(g, p.x, p.z);
    if (p.level > 0 && !p.climb && !(g.upper.floor[here.tz * g.w + here.tx] & 1)) { p.level = 0; p.path = []; p.target = null; }
    if (p.climb) { // § climb: standing on the ladder tile; the rest of the route waits
      p.climb.t += dt / (world.move.climbSeconds ?? 1);
      if (p.climb.t >= 1 - 1e-9) { p.level = p.climb.to; p.climb = null; }
      budget = 0;
    } else if (p.dir.x !== 0 || p.dir.z !== 0) {
      stepFree(p, world, level, p.dir.x * budget, p.dir.z * budget);
    } else {
      while (budget > 1e-9 && p.path.length) {
        const to = p.path[0];
        if ((to.level ?? 0) !== p.level) { // a climb: the route reached the ladder
          p.climb = { to: to.level ?? 0, t: 0 }; // the point (on the ladder tile, the new floor) is walked to after it
          break;
        }
        const d = Math.hypot(to.x - p.x, to.z - p.z);
        if (d <= budget) { p.x = to.x; p.z = to.z; budget -= d; p.path.shift(); continue; }
        p.x += ((to.x - p.x) / d) * budget; p.z += ((to.z - p.z) / d) * budget;
        budget = 0;
      }
      if (!p.path.length && !p.climb) p.target = null;
    }
    const mx = p.x - sx, mz = p.z - sz;
    p.moving = Math.hypot(mx, mz) > 1e-6;
    if (p.moving) p.heading = Math.atan2(mx, mz);
    // § reveal: the map fills in around the walker each time they reach a new tile (D-062).
    const t = tileOf(world.grid, p.x, p.z), ti = t.tz * world.grid.w + t.tx;
    if (ti !== p.seenAt) { revealAround(p, world.grid, p.x, p.z, world.move.revealRadius); p.seenAt = ti; }
  }
}

/** A held-direction step (Build 52, D-123): the body (`bodyRadius`) is pushed out of solids, so it stops at a wall
 * or crate and slides along it; a step across a tile edge still needs `canStep` (walls, water, slopes), else it
 * slides along x or z alone, else stops. Moves in short pieces so the body never skips through a thin wall. Stays
 * inside the map. Stepping onto a ladder tile climbs to the other floor from its centre. */
function stepFree(p: Player, world: WalkWorld, level: number, dx: number, dz: number): void {
  const g = world.grid, a = tileOf(g, p.x, p.z), r = world.move.bodyRadius ?? 0;
  const ok = (fx: number, fz: number, x: number, z: number): boolean => {
    const inside = x > g.x0 && z > g.z0 && x < g.x0 + g.w * g.tile && z < g.z0 + g.h * g.tile;
    if (!inside) return false;
    const f = tileOf(g, fx, fz), b = tileOf(g, x, z);
    return (f.tx === b.tx && f.tz === b.tz) || canStep(g, world.move, level, f.tx, f.tz, b.tx, b.tz, p.level);
  };
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / STEP_PIECE)), sx = dx / n, sz = dz / n;
  for (let i = 0; i < n; i++) {
    const was = depthAt(g, p.level, p.x, p.z, r);
    let moved = false;
    for (const [mx, mz] of [[sx, sz], [sx, 0], [0, sz]]) {
      if (mx === 0 && mz === 0) continue;
      const c = pushOut(g, p.level, p.x + mx, p.z + mz, r);
      // a push straight back is no step (into a wall head-on): try the next way, or stop
      if (Math.hypot(c.x - p.x, c.z - p.z) < 1e-4 || !ok(p.x, p.z, c.x, c.z) || depthAt(g, p.level, c.x, c.z, r) > Math.max(1e-6, was)) continue;
      p.x = c.x; p.z = c.z; moved = true;
      break;
    }
    if (!moved) break;
  }
  const b = tileOf(g, p.x, p.z);
  if ((b.tx !== a.tx || b.tz !== a.tz) && ladderAt(g, b.tx, b.tz)) {
    const c = tileCentre(g, b.tx, b.tz);
    p.x = c.x; p.z = c.z;
    p.climb = { to: 1 - p.level, t: 0 };
  }
}

/** Most metres a held-direction step moves before the body is checked again (less than a wall's thickness). */
const STEP_PIECE = 0.1;
