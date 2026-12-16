// § survival (M4, systems/survival.md, D-095, D-096): the suit charge (Build 38). It drains while the explorer is
// outside every field and refills inside one; at zero the explorer walks slower (never dies of it). A base field is
// the ground within `field.base` metres of any finished piece of a powered link (power from sim/power.ts): no power,
// no field. Runs only in the story world (`survivalOn`, sim/mode.ts); a free world never drains. Older states with
// no `suit` read as full. Numbers come from data/survival.json.
import { distToFootprint, footprint, type BuildConfig, type Building } from './build';
import { linksOf } from './modules';
import { powerOf } from './power';
import { survivalOn, type GameMode } from './mode';
import type { Grid } from './grid';
import type { Player } from './walk';

export interface SurvivalConfig {
  max: number;
  /** At or below this a meter is low (the HUD pulses). */
  lowAt: number;
  /** Walk speed factors: a low water or food meter, and any empty meter (slow-downs never stack below `slowEmpty`). */
  slowLow: number;
  slowEmpty: number;
  suit: { drain: number; refill: number };
  field: { base: number; beacon: number };
}

/** What `stepSurvival` reads besides the world: the mode, the players and the buildings. */
export interface SurvivalTarget { mode: GameMode; players: Player[]; buildings: Building[] }
export interface SurvivalWorld { grid: Grid; build?: BuildConfig; survival?: SurvivalConfig }

/** The suit charge (0–max); an older state with none reads as full. */
export const suitOf = (p: { suit?: number }, max = 100): number => p.suit ?? max;

/** True when `p` stands within a field: `field.base` metres of a finished piece of a powered link (any floor). */
export function inField(t: { buildings: Building[] }, world: SurvivalWorld, p: { x: number; z: number }): boolean {
  const cfg = world.build, sv = world.survival;
  if (!cfg || !sv || !t.buildings.length) return false;
  const power = powerOf(cfg, t.buildings, world.grid.tile);
  if (!power.powered.size) return false;
  const done = t.buildings.filter((b) => b.built >= 1 && cfg.blueprints[b.type]);
  const link = linksOf(cfg, done), lit = new Set<number | undefined>([...power.powered].map((id) => link.get(id)));
  for (const b of done) {
    if (!power.powered.has(b.id) && !lit.has(link.get(b.id))) continue; // a dark piece of a powered link counts too
    const f = footprint(cfg.blueprints[b.type], b.rot);
    if (distToFootprint(world.grid, b.tx, b.tz, f.w, f.d, p.x, p.z) <= sv.field.base + 1e-9) return true;
  }
  return false;
}

/** The walk-speed factor the meters give (1 when nothing is empty or low). Only the suit is live (Build 38). */
export function slowFor(p: { suit?: number }, sv: SurvivalConfig): number {
  return suitOf(p, sv.max) <= 0 ? sv.slowEmpty : 1;
}

/** One tick of `dt` sim seconds: drain outside a field, refill inside, and set each player's walk factor. Nothing
 * happens in a free world (and the factor stays 1). */
export function stepSurvival(t: SurvivalTarget, world: SurvivalWorld, dt: number): void {
  const sv = world.survival;
  if (!sv || !survivalOn(t)) return;
  for (const p of t.players) {
    const was = suitOf(p, sv.max), home = inField(t, world, p);
    p.suit = Math.min(sv.max, Math.max(0, home ? was + sv.suit.refill * dt : was - sv.suit.drain * dt));
    p.slow = slowFor(p, sv);
  }
}

/** Dev "Fill meters": every meter full. */
export function fillMeters(p: Player, sv?: { max: number }): void {
  p.suit = sv?.max ?? 100;
  p.slow = 1;
}
