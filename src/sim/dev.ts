// § dev commands (systems/devtools.md "Opening and safety"): every dev action is a sim command, the same ones bots
// and tests send, so each is testable headless. They work on the title screen too, and mark the world "dev used"
// (telemetry and balance stats will leave such a world out; save marks arrive with saves, M5).
import { cornerHeightRange, type Grid } from './grid';
import { revealAll } from './reveal';
import type { Player } from './walk';

/** How far past the lowest and highest ground the water-level slider may go (metres). */
export const WATER_MARGIN = 2;

export type DevCommand =
  | { type: 'setWaterLevel'; player: string; level: number }
  /** T4 cheat: the player's whole map is seen (D-062). */
  | { type: 'revealAll'; player: string }
  /** Open or close zone number `zone` (1 = the map's first zone): what a stage will do (D-063). */
  | { type: 'setZoneOpen'; player: string; zone: number; open: boolean };

export const DEV_COMMANDS: readonly string[] = ['setWaterLevel', 'revealAll', 'setZoneOpen'];

/** What dev commands change: the water, the players (their seen maps) and the grid (zones). */
export interface DevTarget { water: { level: number }; players: Player[] }

/** The range a dev water level is held in: just below the lowest corner to just above the highest. */
export function waterRange(g: Grid): { min: number; max: number } {
  const r = cornerHeightRange(g);
  return { min: r.min - WATER_MARGIN, max: r.max + WATER_MARGIN };
}

/** Apply a dev command; false when it changed nothing it could (bad numbers, unknown player or zone). A level is
 * held within `waterRange`. */
export function applyDev(t: DevTarget, g: Grid, cmd: DevCommand): boolean {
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
  return false;
}
