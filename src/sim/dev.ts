// § dev commands (systems/devtools.md "Opening and safety"): every dev action is a sim command, the same ones bots
// and tests send, so each is testable headless. They work on the title screen too, and mark the world "dev used"
// (telemetry and balance stats will leave such a world out; save marks arrive with saves, M5).
import { cornerHeightRange, type Grid } from './grid';

/** How far past the lowest and highest ground the water-level slider may go (metres). */
export const WATER_MARGIN = 2;

export type DevCommand = { type: 'setWaterLevel'; player: string; level: number };

/** The range a dev water level is held in: just below the lowest corner to just above the highest. */
export function waterRange(g: Grid): { min: number; max: number } {
  const r = cornerHeightRange(g);
  return { min: r.min - WATER_MARGIN, max: r.max + WATER_MARGIN };
}

/** Apply a dev command. A level that is not a number is ignored; others are held within `waterRange`. */
export function applyDev(water: { level: number }, g: Grid, cmd: DevCommand): boolean {
  if (cmd.type !== 'setWaterLevel' || !Number.isFinite(cmd.level)) return false;
  const r = waterRange(g);
  water.level = Math.min(r.max, Math.max(r.min, cmd.level));
  return true;
}
