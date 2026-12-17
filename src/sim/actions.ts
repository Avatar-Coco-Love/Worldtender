// § context actions (Build 49, D-118): what the action button offers where the explorer stands. Near the ladder on
// its own floor: climb it (up or down). Outside, near a base's doorway: enter. Inside, near a doorway out: exit. Each
// action is a `moveTo` (the route climbs or walks through the door), so the sim needs no new command. Pure: the UI
// asks every frame and sends the move.
import { tileCentre, type Grid } from './grid';
import { ladderAt, standable, type MoveConfig } from './path';
import { footprint, levelOf, type Building, type BuildConfig } from './build';
import { jointsOf, openingsOf, SIDES } from './modules';
import { pieceAt } from './storage';
import { floorOf, type Player } from './walk';

export type ActionKind = 'climb' | 'climbDown' | 'enter' | 'exit';

/** An action and where it walks to (`level`: the floor it ends on). `d`: metres from the explorer to its spot. */
export interface ContextAction { kind: ActionKind; x: number; z: number; level: number; d: number }

export interface ActionWorld { grid: Grid; build: BuildConfig; move: MoveConfig }

/** The action for `p` within `reach` metres, or null: the nearest of the ladder (when it joins the floors) and the
 * doorways (a door to the outside, on a finished ground piece). Nothing while climbing. */
export function nearbyAction(t: { buildings: Building[]; water: { level: number } }, world: ActionWorld,
  p: Pick<Player, 'x' | 'z' | 'level' | 'climb'>, reach: number): ContextAction | null {
  if (p.climb) return null;
  const g = world.grid, cfg = world.build, floor = floorOf(p), here = pieceAt(g, cfg, t.buildings, p.x, p.z, floor);
  let best: ContextAction | null = null;
  const offer = (a: ContextAction): void => { if (a.d <= reach && (!best || a.d < best.d)) best = a; };
  // § ladder: a ladder in the piece the explorer stands in (either floor), joining the floors
  for (const b of t.buildings) {
    const l = b.ladder;
    if (!l || levelOf(b) || b.built < 1 || !ladderAt(g, l.tx, l.tz) || !here) continue;
    const c = tileCentre(g, l.tx, l.tz);
    if (pieceAt(g, cfg, t.buildings, c.x, c.z, floor)?.id !== here.id) continue;
    offer({ kind: floor ? 'climbDown' : 'climb', ...c, level: 1 - floor, d: Math.hypot(c.x - p.x, c.z - p.z) });
  }
  if (floor) return best;
  // § doorways: a door to the outside of a finished ground piece; outside it offers enter, inside its piece exit
  for (const w of doorways(t, world)) {
    if (here && here.id !== w.id) continue;
    const d = Math.hypot(w.edge.x - p.x, w.edge.z - p.z);
    offer(here ? { kind: 'exit', ...w.outside, level: 0, d } : { kind: 'enter', ...w.inside, level: 0, d });
  }
  return best;
}

/** A doorway out of a finished ground piece `id`: the middle of its edge, a spot just inside (one tile in past the
 * doorway when the piece is that deep and that tile is not the ladder's) and the tile centre just outside. */
export interface Doorway { id: number; edge: { x: number; z: number }; inside: { x: number; z: number }; outside: { x: number; z: number } }

/** Every door to the outside (a door on an opening not joined to another piece, with a standable tile out). */
export function doorways(t: { buildings: Building[]; water: { level: number } }, world: ActionWorld): Doorway[] {
  const g = world.grid, cfg = world.build, joints = jointsOf(cfg, t.buildings), out: Doorway[] = [];
  for (const b of t.buildings) {
    const bp = cfg.blueprints[b.type];
    if (levelOf(b) || b.built < 1 || !bp) continue;
    const f = footprint(bp, b.rot);
    for (const o of openingsOf(cfg, b)) {
      if (!b.doors.includes(o.index) || joints.get(b.id)?.has(o.index)) continue;
      const [sx, sz] = SIDES[o.side], ox = o.tx + sx, oz = o.tz + sz;
      if (!standable(g, world.move, t.water.level, ox, oz)) continue;
      const c = tileCentre(g, o.tx, o.tz), ix = o.tx - sx, iz = o.tz - sz;
      const deep = ix >= b.tx && iz >= b.tz && ix < b.tx + f.w && iz < b.tz + f.d && !ladderAt(g, ix, iz);
      out.push({ id: b.id, edge: { x: c.x + (sx * g.tile) / 2, z: c.z + (sz * g.tile) / 2 },
        inside: deep ? tileCentre(g, ix, iz) : c, outside: tileCentre(g, ox, oz) });
    }
  }
  return out;
}
