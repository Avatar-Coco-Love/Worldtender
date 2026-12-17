// § dev commands (systems/devtools.md "Opening and safety"): every dev action is a sim command, the same ones bots
// and tests send, so each is testable headless. They work on the title screen too, and mark the world "dev used"
// (telemetry and balance stats will leave such a world out; save marks arrive with saves, M5).
import { cornerHeightRange, type Grid } from './grid';
import { revealAll } from './reveal';
import type { GatherConfig, ResourceNode } from './gather';
import type { Building } from './build';
import type { Player } from './walk';
import { fillMeters, lowMeters } from './survival';

/** How far past the lowest and highest ground the water-level slider may go (metres). */
export const WATER_MARGIN = 2;

export type DevCommand =
  | { type: 'setWaterLevel'; player: string; level: number }
  /** T4 cheat: the player's whole map is seen (D-062). */
  | { type: 'revealAll'; player: string }
  /** Open or close zone number `zone` (1 = the map's first zone): what a stage will do (D-063). */
  | { type: 'setZoneOpen'; player: string; zone: number; open: boolean }
  /** T4 cheats (M3 step 1): fill the player's pack (an even share of every resource), empty it, regrow every node. */
  | { type: 'fillPack'; player: string }
  | { type: 'emptyPack'; player: string }
  | { type: 'regrowAll'; player: string }
  /** M3 step 2: free build on or off (no cost, finished at once); take every building away (no refund). */
  | { type: 'setFreeBuild'; player: string; on: boolean }
  | { type: 'clearBuildings'; player: string }
  /** M4 (Build 38): every survival meter of the player full. */
  | { type: 'fillMeters'; player: string }
  /** Build 47: suit, water and food at 20 (the low band), to try the notes and slow-downs. */
  | { type: 'lowMeters'; player: string }
  /** Build 41 (D-105): the player's walking multiplier (held within WALK_BOOST). */
  | { type: 'setWalkBoost'; player: string; boost: number };

export const DEV_COMMANDS: readonly string[] = ['setWaterLevel', 'revealAll', 'setZoneOpen', 'fillPack', 'emptyPack', 'regrowAll',
  'setFreeBuild', 'clearBuildings', 'fillMeters', 'lowMeters', 'setWalkBoost'];

/** The range the dev walk-speed slider holds a multiplier in. */
export const WALK_BOOST = { min: 0.5, max: 5 };

/** What dev commands change: the water, the players (seen maps, packs), the nodes, buildings and the grid (zones). */
export interface DevTarget {
  water: { level: number }; players: Player[]; nodes?: ResourceNode[]; buildings?: Building[]; freeBuild?: boolean;
  /** A free build world (D-094): its free build cannot be turned off. */
  mode?: 'story' | 'free';
}

/** The range a dev water level is held in: just below the lowest corner to just above the highest. */
export function waterRange(g: Grid): { min: number; max: number } {
  const r = cornerHeightRange(g);
  return { min: r.min - WATER_MARGIN, max: r.max + WATER_MARGIN };
}

/** Apply a dev command; false when it changed nothing it could (bad numbers, unknown player or zone). A level is
 * held within `waterRange`. */
export function applyDev(t: DevTarget, g: Grid, cmd: DevCommand, gather?: GatherConfig, survival?: { max: number }): boolean {
  if (cmd.type === 'setWaterLevel') {
    if (!Number.isFinite(cmd.level)) return false;
    const r = waterRange(g);
    t.water.level = Math.min(r.max, Math.max(r.min, cmd.level));
    return true;
  }
  if (cmd.type === 'revealAll') {
    const p = t.players.find((q) => q.id === cmd.player);
    if (!p) return false;
    revealAll(p, g);
    return true;
  }
  if (cmd.type === 'setZoneOpen') {
    if (!Number.isInteger(cmd.zone) || cmd.zone < 1 || cmd.zone > 255) return false;
    g.closed[cmd.zone] = cmd.open ? 0 : 1;
    return true;
  }
  if (cmd.type === 'setFreeBuild') {
    if (!cmd.on && t.mode === 'free') return false; // free build is what a free world is
    t.freeBuild = cmd.on;
    return true;
  }
  if (cmd.type === 'clearBuildings') {
    if (!t.buildings?.length) return false;
    t.buildings.length = 0;
    return true;
  }
  if (cmd.type === 'regrowAll') {
    if (!t.nodes?.length) return false;
    for (const n of t.nodes) { n.amount = n.max; n.regrow = 0; }
    return true;
  }
  const p = t.players.find((q) => q.id === cmd.player);
  if (!p) return false;
  if (cmd.type === 'fillMeters') { fillMeters(p, survival); return true; }
  if (cmd.type === 'lowMeters') { lowMeters(p); return true; }
  if (cmd.type === 'setWalkBoost') {
    if (!Number.isFinite(cmd.boost)) return false;
    p.boost = Math.min(WALK_BOOST.max, Math.max(WALK_BOOST.min, cmd.boost));
    return true;
  }
  if (cmd.type === 'emptyPack') { p.pack = {}; p.note = ''; return true; }
  if (cmd.type === 'fillPack') {
    const kinds = Object.keys(gather?.nodes ?? {});
    if (!gather || !kinds.length) return false;
    const cap = gather.pack.capacity;
    p.pack = {};
    kinds.forEach((k, i) => { p.pack[k] = Math.floor(cap / kinds.length) + (i < cap % kinds.length ? 1 : 0); });
    return true;
  }
  return false;
}
