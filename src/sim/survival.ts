// § survival (M4, systems/survival.md, D-095, D-096): the suit charge (Build 38). It drains while the explorer is
// outside every field and refills inside one; at zero the explorer walks slower (never dies of it). A base field is
// the ground within `field.base` metres of any finished piece of a powered link (power from sim/power.ts): no power,
// no field. A finished beacon (blueprint `field`, Build 39) gives its own field with no power; the last one stood in
// is kept as `Player.lastBeacon`. Runs only in the story world (`survivalOn`, sim/mode.ts); a free world never
// drains. Older states with no `suit` read as full. Numbers come from data/survival.json.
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
  /** The base field's radius (metres); a beacon's is its blueprint's `field`. */
  field: { base: number };
}

/** What `stepSurvival` reads besides the world: the mode, the players and the buildings. */
export interface SurvivalTarget { mode: GameMode; players: Player[]; buildings: Building[] }
export interface SurvivalWorld { grid: Grid; build?: BuildConfig; survival?: SurvivalConfig }

/** The suit charge (0–max); an older state with none reads as full. */
export const suitOf = (p: { suit?: number }, max = 100): number => p.suit ?? max;

/** A piece that gives a field: a finished piece of a powered link (`r` = `field.base`) or a finished beacon (its
 * blueprint's `field`, D-096). `link`: the base link's number (beacons: -1). */
export interface FieldPiece { b: Building; r: number; beacon: boolean; link: number }

/** Every finished piece that gives a field now. A beacon needs no power; a base needs its power unit. */
export function fieldPieces(t: { buildings: Building[] }, world: SurvivalWorld): FieldPiece[] {
  const cfg = world.build, sv = world.survival;
  if (!cfg || !sv || !t.buildings.length) return [];
  const done = t.buildings.filter((b) => b.built >= 1 && cfg.blueprints[b.type]), out: FieldPiece[] = [];
  for (const b of done) { const r = cfg.blueprints[b.type].field; if (r) out.push({ b, r, beacon: true, link: -1 }); }
  const power = powerOf(cfg, t.buildings, world.grid.tile);
  if (!power.powered.size) return out;
  const link = linksOf(cfg, done), lit = new Set<number | undefined>([...power.powered].map((id) => link.get(id)));
  for (const b of done) {
    if (cfg.blueprints[b.type].field) continue;
    if (!power.powered.has(b.id) && !lit.has(link.get(b.id))) continue; // a dark piece of a powered link counts too
    out.push({ b, r: sv.field.base, beacon: false, link: link.get(b.id) ?? -1 });
  }
  return out;
}

/** Metres from (x, z) to a piece's footprint (any floor). */
function gapTo(world: SurvivalWorld, b: Building, p: { x: number; z: number }): number {
  const f = footprint(world.build!.blueprints[b.type], b.rot);
  return distToFootprint(world.grid, b.tx, b.tz, f.w, f.d, p.x, p.z);
}

/** True when `p` stands within a field: `field.base` metres of a finished piece of a powered link, or a finished
 * beacon's own `field` metres (any floor). */
export function inField(t: { buildings: Building[] }, world: SurvivalWorld, p: { x: number; z: number }): boolean {
  return fieldPieces(t, world).some((f) => gapTo(world, f.b, p) <= f.r + 1e-9);
}

/** The nearest finished beacon whose field holds `p`, or null. */
export function beaconAt(t: { buildings: Building[] }, world: SurvivalWorld, p: { x: number; z: number }): Building | null {
  let best: Building | null = null, bd = Infinity;
  for (const f of fieldPieces(t, world)) {
    const d = f.beacon ? gapTo(world, f.b, p) : Infinity;
    if (d <= f.r + 1e-9 && d < bd) { bd = d; best = f.b; }
  }
  return best;
}

/** A field as the HUD rings draw it, in world metres: a rectangle (a beacon's footprint, or the bounds of a powered
 * link's finished pieces) grown by `r`. One per beacon and one per link. */
export interface FieldRing { beacon: boolean; x0: number; z0: number; x1: number; z1: number; r: number }

export function fieldRings(t: { buildings: Building[] }, world: SurvivalWorld): FieldRing[] {
  const g = world.grid, byKey = new Map<string, FieldRing>();
  for (const f of fieldPieces(t, world)) {
    const fp = footprint(world.build!.blueprints[f.b.type], f.b.rot), key = f.beacon ? `b${f.b.id}` : `l${f.link}`;
    const x0 = g.x0 + f.b.tx * g.tile, z0 = g.z0 + f.b.tz * g.tile, x1 = x0 + fp.w * g.tile, z1 = z0 + fp.d * g.tile;
    const was = byKey.get(key);
    if (!was) byKey.set(key, { beacon: f.beacon, x0, z0, x1, z1, r: f.r });
    else Object.assign(was, { x0: Math.min(was.x0, x0), z0: Math.min(was.z0, z0), x1: Math.max(was.x1, x1), z1: Math.max(was.z1, z1) });
  }
  return [...byKey.values()];
}

/** The walk-speed factor the meters give (1 when nothing is empty or low). Only the suit is live (Build 38). */
export function slowFor(p: { suit?: number }, sv: SurvivalConfig): number {
  return suitOf(p, sv.max) <= 0 ? sv.slowEmpty : 1;
}

/** One tick of `dt` sim seconds: drain outside a field, refill inside, note the beacon stood in, and set each player's walk factor. Nothing
 * happens in a free world (and the factor stays 1). */
export function stepSurvival(t: SurvivalTarget, world: SurvivalWorld, dt: number): void {
  const sv = world.survival;
  if (!sv || !survivalOn(t)) return;
  for (const p of t.players) {
    const was = suitOf(p, sv.max), home = inField(t, world, p), beacon = home ? beaconAt(t, world, p) : null;
    if (beacon) p.lastBeacon = beacon.id; // where M4 step 3 wakes the explorer
    p.suit = Math.min(sv.max, Math.max(0, home ? was + sv.suit.refill * dt : was - sv.suit.drain * dt));
    p.slow = slowFor(p, sv);
  }
}

/** Dev "Fill meters": every meter full. */
export function fillMeters(p: Player, sv?: { max: number }): void {
  p.suit = sv?.max ?? 100;
  p.slow = 1;
}
