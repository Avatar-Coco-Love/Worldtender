// § prefab (Build 37, systems/free-build.md § Build 37, D-092, D-094): the Random base button in a free world. Each
// tap builds one whole base near the explorer from the recipe in data/prefabs.json, every piece sent through the
// player's own build commands (`applyBuild`: `siteProblem`, joints, `keepDoorOut`, `ladderTarget`, `windowWhy`), so a
// random base is always one a player could have built. Seeded: hash(map seed, salt 'prefab', `t.prefabs`), and
// `t.prefabs` counts taps, so each tap gives a new base and the same world gives the same sequence. A centre where
// the base would not come out whole (one link, apart from older bases) is undone and the next is tried. Build 56: the
// Room at the centre gets the kit in data/objects.json (water unit, food store, bed, lamp; sim/objects.ts `furnish`).
import { applyBuild, cornerFor, footprint, levelOf, syncBlocked, type BuildConfig, type Building, type BuildCommand,
  type BuildTarget } from './build';
import { jointsOf, linksOf, openingsAt, openingsOf, SIDES, type Opening } from './modules';
import { wallSidesOf } from './windows';
import { tileOf, type Grid } from './grid';
import type { MoveConfig } from './path';
import type { GameMode } from './mode';
import { furnish } from './objects';

/** data/prefabs.json: counts are [least, most]. */
export interface PrefabRecipe {
  shelter: string; power: string; corridor: string; storage: string;
  corridors: [number, number]; storageRooms: [number, number];
  upperOn: string[]; upperTypes: string[];
  windows: [number, number]; extraDoors: [number, number];
  /** Metres from the explorer where the shelter may be centred, centres tried, the least pieces a base may have. */
  ring: [number, number]; tries: number; minPieces: number;
}

/** What a Random base reads and changes. */
export interface PrefabTarget extends BuildTarget { mode: GameMode; prefabs: number }

export interface PrefabWorld {
  grid: Grid; move: MoveConfig; build?: BuildConfig; spawn?: { x: number; z: number }; prefab?: PrefabRecipe;
  /** The map seed (each tap's seed mixes it in). */
  seed?: number;
}

export interface RandomBaseCommand { type: 'randomBase'; player: string }

/** The salt of every Random base draw ('prefab', hashed). */
const SALT = [...'prefab'].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) | 0;

/** One seed from the map seed, a salt and a tap number. */
export function prefabSeed(seed: number, tap: number): number {
  let h = (Math.imul(seed | 0, 0x9e3779b1) ^ Math.imul(SALT, 0x85ebca6b) ^ Math.imul(tap + 1, 0xc2b2ae35)) | 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  return (h ^ (h >>> 15)) >>> 0;
}

/** A seeded RNG in [0, 1) (mulberry32). */
function rngOf(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (r: () => number, [lo, hi]: [number, number]): number => lo + Math.floor(r() * (hi - lo + 1));
function shuffle<T>(r: () => number, list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}

/** Build one Random base for `player`. Returns the pieces built (0: none fitted, note 'noRoom'), or -1 when refused
 * (not a free world, no recipe, unknown player): nothing changes then, not even the tap count. */
export function randomBase(t: PrefabTarget, w: PrefabWorld, player: string): number {
  const cfg = w.build, recipe = w.prefab, p = t.players.find((q) => q.id === player);
  if (t.mode !== 'free' || !cfg || !recipe || !p) return -1;
  const seed = prefabSeed(w.seed ?? 0, t.prefabs++), r0 = rngOf(seed);
  // § centres: every tile whose centre lies on the ring, in seeded order, at most `tries`
  const at = tileOf(w.grid, p.x, p.z), g = w.grid, reach = Math.ceil(recipe.ring[1] / g.tile), ring: { cx: number; cz: number }[] = [];
  for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) {
    const d = Math.hypot(g.x0 + (at.tx + dx + 0.5) * g.tile - p.x, g.z0 + (at.tz + dz + 0.5) * g.tile - p.z);
    if (d >= recipe.ring[0] && d <= recipe.ring[1]) ring.push({ cx: at.tx + dx, cz: at.tz + dz });
  }
  const centres = shuffle(r0, ring).slice(0, recipe.tries);
  const saved = JSON.stringify(t.buildings), savedId = t.nextBuildingId;
  const undo = (): void => {
    t.buildings.splice(0, t.buildings.length, ...(JSON.parse(saved) as Building[]));
    t.nextBuildingId = savedId;
    syncBlocked(w.grid, cfg, t.buildings);
  };
  let best = -1, bestN = 0;
  for (let i = 0; i < centres.length; i++) {
    const got = tryBase(t, w, cfg, recipe, p.id, centres[i], rngOf(prefabSeed(seed, i)));
    if (got.whole) { p.note = 'prefab'; p.placed = got.n; return got.n; }
    if (got.n >= recipe.minPieces && got.n > bestN) { best = i; bestN = got.n; }
    undo();
  }
  if (best < 0) { p.note = 'noRoom'; p.placed = 0; return 0; }
  const got = tryBase(t, w, cfg, recipe, p.id, centres[best], rngOf(prefabSeed(seed, best)));
  p.note = 'prefab';
  p.placed = got.n;
  return got.n;
}

/** One try at centre (cx, cz). `n`: pieces now standing for it (0 when it is not one link apart from older bases);
 * `whole`: it has everything the recipe asks for. The caller undoes a try it does not keep. */
function tryBase(t: PrefabTarget, w: PrefabWorld, cfg: BuildConfig, recipe: PrefabRecipe, player: string,
  centre: { cx: number; cz: number }, r: () => number): { n: number; whole: boolean } {
  const firstId = t.nextBuildingId;
  const send = (cmd: BuildCommand): void => applyBuild(t, w.grid, w.move, cfg, w.spawn ?? null, cmd);
  const mine = (): Building[] => t.buildings.filter((b) => b.id >= firstId);
  const remove = (b: Building): void => { t.buildings.splice(t.buildings.indexOf(b), 1); syncBlocked(w.grid, cfg, t.buildings); };
  /** Place a ground piece; kept only when it joins this base and nothing older. */
  const place = (type: string, tx: number, tz: number, rot: number, first = false): Building | null => {
    const n = t.buildings.length;
    send({ type: 'placeAt', player, blueprint: type, tx, tz, rot });
    if (t.buildings.length === n) return null;
    const b = t.buildings[n], joins = [...(jointsOf(cfg, t.buildings, false).get(b.id)?.values() ?? [])];
    if (joins.some((id) => id < firstId) || (!first && !joins.length)) { remove(b); return null; }
    return b;
  };
  /** Free openings of this base's ground pieces (not joined, no door). */
  const freeOps = (): { b: Building; o: Opening }[] => {
    const joints = jointsOf(cfg, t.buildings, false);
    return mine().filter((b) => !levelOf(b)).flatMap((b) => openingsOf(cfg, b)
      .filter((o) => !joints.get(b.id)?.has(o.index) && !b.doors.includes(o.index)).map((o) => ({ b, o })));
  };
  /** Place `type` so that one of its openings faces opening `o` (turns and openings in seeded order). */
  const attachAt = (type: string, o: Opening): Building | null => {
    const bp = cfg.blueprints[type], nx = o.tx + SIDES[o.side][0], nz = o.tz + SIDES[o.side][1];
    for (const rot of shuffle(r, [0, 1, 2, 3])) for (const m of shuffle(r, openingsAt(bp, 0, 0, rot))) {
      if (m.side !== (o.side + 2) % 4) continue;
      const b = place(type, nx - m.tx, nz - m.tz, rot);
      if (b) return b;
    }
    return null;
  };
  const attach = (type: string): Building | null => {
    for (const f of shuffle(r, freeOps())) { const b = attachAt(type, f.o); if (b) return b; }
    return null;
  };

  // § shelter at the centre (its door comes with it)
  const sbp = cfg.blueprints[recipe.shelter], srot = Math.floor(r() * 4), c = cornerFor(sbp, srot, centre.cx, centre.cz);
  if (!place(recipe.shelter, c.tx, c.tz, srot, true)) return { n: 0, whole: false };
  // § corridors, each with a room at its far end (power first), then the rooms left over join the base directly
  const rooms = [recipe.power, ...Array<string>(between(r, recipe.storageRooms)).fill(recipe.storage)];
  for (let k = between(r, recipe.corridors); k > 0; k--) {
    let done = false;
    for (const f of shuffle(r, freeOps())) {
      const corr = attachAt(recipe.corridor, f.o);
      if (!corr) continue;
      if (!rooms.length) { done = true; break; }
      const joints = jointsOf(cfg, t.buildings, false), far = openingsOf(cfg, corr).find((o) => !joints.get(corr.id)?.has(o.index));
      if (far && attachAt(rooms[0], far)) { rooms.shift(); done = true; break; }
      remove(corr);
    }
    if (!done) break;
  }
  for (const room of rooms) attach(room);
  // § a room upstairs over a shelter or storage room, and a ladder in the room under it
  const unders = shuffle(r, mine().filter((b) => !levelOf(b) && recipe.upperOn.includes(b.type)));
  const upType = recipe.upperTypes[Math.floor(r() * recipe.upperTypes.length)];
  for (const u of unders) {
    const ubp = cfg.blueprints[u.type], f = footprint(ubp, u.rot), up = footprint(cfg.blueprints[upType], u.rot);
    if (up.w > f.w || up.d > f.d) continue;
    const n = t.buildings.length;
    send({ type: 'placeAt', player, blueprint: upType, tx: u.tx + Math.floor((f.w - up.w) / 2), tz: u.tz + Math.floor((f.d - up.d) / 2), rot: u.rot, level: 1 });
    if (t.buildings.length === n) continue;
    const corners = shuffle(r, [[0, 0], [f.w - 1, 0], [0, f.d - 1], [f.w - 1, f.d - 1]]);
    for (const [dx, dz] of corners) {
      send({ type: 'placeLadder', player, id: u.id, tx: u.tx + dx, tz: u.tz + dz });
      if (u.ladder) break;
    }
    if (u.ladder) break;
    remove(t.buildings[n]);
  }
  // § the Room's kit (Build 56): water unit, food store, bed and lamp in the ground Room at the centre, after its ladder
  const home = mine().find((b) => b.type === recipe.shelter && !levelOf(b)), kit = cfg.objects?.kit ?? [];
  const kitted = home ? furnish(t, w.grid, cfg, home, kit) : 0;
  // § windows in plain wall sides (either floor), then a door in 0–1 more outer opening
  const sides = shuffle(r, mine().flatMap((b) => wallSidesOf(cfg, t.buildings, b)));
  let wins = between(r, recipe.windows);
  for (const s of sides) {
    if (!wins) break;
    const b = t.buildings.find((q) => q.id === s.id)!, had = b.windows?.length ?? 0;
    send({ type: 'placeWindow', player, id: s.id, side: s.def.side, at: s.def.at });
    if ((b.windows?.length ?? 0) > had) wins--;
  }
  let doors = between(r, recipe.extraDoors);
  for (const f of shuffle(r, freeOps())) {
    if (!doors) break;
    send({ type: 'placeDoor', player, id: f.b.id, opening: f.o.index });
    if (f.b.doors.includes(f.o.index)) doors--;
  }
  // § one link, apart from every older base
  const all = mine(), links = linksOf(cfg, t.buildings), ids = new Set(all.map((b) => links.get(b.id)));
  if (ids.size !== 1 || t.buildings.some((b) => b.id < firstId && ids.has(links.get(b.id)))) return { n: 0, whole: false };
  const has = (type: string, level = 0): boolean => all.some((b) => b.type === type && levelOf(b) === level);
  const whole = has(recipe.power) && has(recipe.corridor) && has(recipe.storage) && all.some((b) => levelOf(b) === 1)
    && all.some((b) => !!b.ladder) && kitted === kit.length;
  return { n: all.length, whole: whole && all.length >= recipe.minPieces };
}
