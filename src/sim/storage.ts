// § storage (M3 step 4, systems/build-mode.md; Q-024 option a, Proposed): a finished storage room holds `holds`
// units, all resources together; rooms in one link add up. Walking into any piece of a link with storage moves the
// pack into its rooms (as much as fits; the HUD says "Stored 23"). Build costs come from the pack first, then from the
// storage of a link the explorer is in or next to (within `reach`). A take-down refund that will not fit in the pack
// goes to that link's other rooms. Rooms keep what they hold when moved.
import { tileOf, type Grid } from './grid';
import { linksOf } from './modules';
import { powerOf } from './power';
import { distToFootprint, footprint, levelOf, standsAlone, type BuildConfig, type Building } from './build';
import { packCount, PACK_ONLY } from './gather';
import type { Player } from './walk';

/** Units a building holds now (0 for anything but a storage room). */
export const heldIn = (b: Building): number => Object.values(b.store ?? {}).reduce((a, n) => a + n, 0);

/** The finished storage rooms in the link of building `id` (none when it is unfinished or unknown). */
export function roomsOf(cfg: BuildConfig, buildings: Building[], id: number): Building[] {
  const link = linksOf(cfg, buildings), n = link.get(id);
  if (n === undefined) return [];
  return buildings.filter((b) => link.get(b.id) === n && (cfg.blueprints[b.type]?.holds ?? 0) > 0)
    .sort((a, b) => a.id - b.id);
}

/** Units held and room in all of `rooms`. */
export function stockOf(cfg: BuildConfig, rooms: Building[]): { held: number; capacity: number; items: Record<string, number> } {
  const items: Record<string, number> = {};
  for (const r of rooms) for (const [k, n] of Object.entries(r.store ?? {})) items[k] = (items[k] ?? 0) + n;
  return { held: rooms.reduce((a, r) => a + heldIn(r), 0), capacity: rooms.reduce((a, r) => a + (cfg.blueprints[r.type].holds ?? 0), 0), items };
}

/** The finished piece on floor `level` a point stands inside, or null. */
export function pieceAt(g: Grid, cfg: BuildConfig, buildings: Building[], x: number, z: number, level = 0): Building | null {
  const t = tileOf(g, x, z);
  for (const b of buildings) {
    const bp = cfg.blueprints[b.type];
    if (!bp || b.built < 1 || levelOf(b) !== level) continue;
    const f = footprint(bp, b.rot);
    if (t.tx >= b.tx && t.tz >= b.tz && t.tx < b.tx + f.w && t.tz < b.tz + f.d) return b;
  }
  return null;
}

/** The finished piece a player is in, or else the nearest within `reach` (the base they can draw from), or null. */
export function baseNear(g: Grid, cfg: BuildConfig, buildings: Building[], p: { x: number; z: number; level?: number }): Building | null {
  const inside = pieceAt(g, cfg, buildings, p.x, p.z, p.level ?? 0);
  if (inside) return inside;
  let best: Building | null = null, bd = Infinity;
  for (const b of buildings) {
    const bp = cfg.blueprints[b.type];
    if (!bp || b.built < 1 || levelOf(b) || standsAlone(bp)) continue; // a beacon or tap is not a base
    const f = footprint(bp, b.rot), d = distToFootprint(g, b.tx, b.tz, f.w, f.d, p.x, p.z);
    if (d <= cfg.reach && d < bd) { bd = d; best = b; }
  }
  return best;
}

/** Put up to `items` into `rooms`, first room first; takes what went in out of `items`. Returns the units moved. */
export function putAway(cfg: BuildConfig, rooms: Building[], items: Record<string, number>, max = Infinity): number {
  let moved = 0;
  for (const r of rooms) {
    let free = (cfg.blueprints[r.type].holds ?? 0) - heldIn(r);
    for (const k of Object.keys(items).sort()) {
      const n = Math.min(items[k], free, max - moved);
      if (n <= 0) continue;
      r.store = r.store ?? {};
      r.store[k] = (r.store[k] ?? 0) + n;
      items[k] -= n;
      if (items[k] <= 0) delete items[k];
      free -= n; moved += n;
    }
  }
  return moved;
}

/** Take `n` of resource `k` out of `rooms`, last room first. */
function takeOut(rooms: Building[], k: string, n: number): void {
  for (const r of [...rooms].reverse()) {
    const have = r.store?.[k] ?? 0, m = Math.min(have, n);
    if (m <= 0) continue;
    r.store![k] = have - m;
    if (r.store![k] <= 0) delete r.store![k];
    n -= m;
  }
}

/** What a player can spend: the pack plus the storage of the base they are in or next to. */
export function available(g: Grid, cfg: BuildConfig, buildings: Building[], p: Player): Record<string, number> {
  const out = { ...p.pack }, base = baseNear(g, cfg, buildings, p);
  if (base) for (const [k, n] of Object.entries(stockOf(cfg, roomsOf(cfg, buildings, base.id)).items)) out[k] = (out[k] ?? 0) + n;
  return out;
}

/** Pay `cost` from the pack first, then the nearby base's storage. False: short, nothing taken. */
export function payFrom(g: Grid, cfg: BuildConfig, buildings: Building[], p: Player, cost: Record<string, number>): boolean {
  const have = available(g, cfg, buildings, p);
  if (Object.entries(cost).some(([k, n]) => (have[k] ?? 0) < n)) return false;
  const base = baseNear(g, cfg, buildings, p), rooms = base ? roomsOf(cfg, buildings, base.id) : [];
  for (const [k, n] of Object.entries(cost)) {
    const fromPack = Math.min(p.pack[k] ?? 0, n);
    if (fromPack > 0) { p.pack[k] -= fromPack; if (p.pack[k] <= 0) delete p.pack[k]; }
    if (n > fromPack) takeOut(rooms, k, n - fromPack);
  }
  return true;
}

/** Give `items` back: into the pack up to `capacity`, the rest into `rooms`. False: it will not all fit, nothing moved. */
export function giveBack(cfg: BuildConfig, p: Player, capacity: number, rooms: Building[], items: Record<string, number>): boolean {
  const total = Object.values(items).reduce((a, n) => a + n, 0), packRoom = Math.max(0, capacity - packCount(p));
  if (total > packRoom + Math.max(0, stockOf(cfg, rooms).capacity - stockOf(cfg, rooms).held)) return false;
  const rest = { ...items };
  let left = packRoom;
  for (const k of Object.keys(rest).sort()) {
    const n = Math.min(rest[k], left);
    if (n <= 0) continue;
    p.pack[k] = (p.pack[k] ?? 0) + n;
    rest[k] -= n; left -= n;
    if (rest[k] <= 0) delete rest[k];
  }
  putAway(cfg, rooms, rest);
  return true;
}

/** One tick: a player inside a link with storage puts the pack away ("Stored n"; "Storage full" if none fits). */
export function stepStorage(t: { buildings: Building[]; players: Player[] }, g: Grid, cfg: BuildConfig): void {
  for (const p of t.players) {
    const at = pieceAt(g, cfg, t.buildings, p.x, p.z, p.level), was = p.inBase;
    p.inBase = at ? at.id : -1;
    if (!at || !packCount(p)) continue;
    const rooms = roomsOf(cfg, t.buildings, at.id);
    if (!rooms.length) continue;
    const kept = Object.entries(p.pack).filter(([k]) => PACK_ONLY.has(k)); // rations stay with the explorer (Build 48)
    for (const [k] of kept) delete p.pack[k];
    const n = putAway(cfg, rooms, p.pack);
    for (const [k, v] of kept) p.pack[k] = v;
    if (n > 0) { p.stored = (was === -1 || p.note !== 'stored' ? 0 : p.stored) + n; p.note = 'stored'; }
    else if (was === -1) p.note = 'storeFull';
  }
}

/** The base a player is in or next to: its power budget (used, output) and storage (held, capacity), each null when it
 * has none; null when no base is near. For the HUD's base line. */
export function baseStatus(g: Grid, cfg: BuildConfig, buildings: Building[], p: Player):
  { power: [number, number] | null; storage: [number, number] | null } | null {
  const base = baseNear(g, cfg, buildings, p);
  if (!base) return null;
  const budget = powerOf(cfg, buildings, g.tile).budget.get(base.id), rooms = roomsOf(cfg, buildings, base.id), st = stockOf(cfg, rooms);
  return { power: budget ? [budget.used, budget.output] : null, storage: rooms.length ? [st.held, st.capacity] : null };
}
