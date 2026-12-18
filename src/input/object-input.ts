// § object input (Build 56, systems/base-freedom.md § Placing, D-128): build mode's Inside cards. Picking one while
// the explorer stands in a finished room puts its ghost on the nearest spot that fits in front of the explorer; a tap
// on the floor or a drag of the ghost moves it (whole cells, 0.5 m), ⟳ or T turns it a quarter, ✓ or Enter places it
// (the sim pays and checks every rule again). Outside a room the cards are dimmed with "Go inside a room". With
// nothing picked, a tap on a placed object selects it: Take down refunds it. Arrows move the ghost a cell. DOM-free:
// input/build-input.ts routes its taps, drags, keys and buttons here first.
import { objectById, objectSize, objectWhy, roomAt, roomGrid, turnLocal, type ObjectWhy } from '../sim/objects';
import { available } from '../sim/storage';
import { footprint } from '../sim/build';
import { floorOf } from '../sim/walk';
import type { Command, GameState, World } from '../sim/state';
import type { BuildConfig, Building } from '../sim/build';
import type { ObjectView } from '../render/object-view';
import type { BuildUi, CardView } from '../ui/build-ui';

/** The one-line reasons over a ghost that does not fit (Claude-led wording). */
export const OBJECT_WHY: Record<ObjectWhy, string> = {
  '': '', unknown: '', noRoom: 'No room here', outside: 'Off the floor', overlap: 'Something is in the way',
  lane: 'Keep the doorway clear', ladder: 'Keep the ladder clear', cutOff: 'Leave a way round it',
};
export const GO_INSIDE = 'Go inside a room';

export interface ObjectDeps {
  state: GameState; world: World & { build: BuildConfig }; me: string; send(cmd: Command): void;
  view: { groundPoint(x: number, y: number, h?: number): { x: number; z: number } | null; toScreen(x: number, z: number, y?: number): { x: number; y: number };
    forward(): { x: number; z: number } };
  floorAt(x: number, z: number, level?: number): number | null;
  objects: ObjectView; ui: BuildUi;
  labels: Record<string, string>; resources: Record<string, string>;
}

export interface ObjectInput {
  isKind(id: string): boolean;
  /** Is an object picked or selected (then build mode's own ghost and buttons stand aside)? */
  active(): boolean;
  pick(kind: string): void;
  clear(): void;
  confirm(): void;
  /** True when it had something to cancel. */
  cancel(): boolean;
  turn(): void;
  takeDown(): boolean;
  /** A tap at a screen point: moves the ghost, or selects an object. True when it was used. */
  tap(x: number, y: number): boolean;
  /** Is the screen point on the ghost (a drag there slides it)? */
  grabs(x: number, y: number): boolean;
  dragTo(x: number, y: number): void;
  /** Arrows: move the ghost a cell, world x or z. */
  nudge(dx: number, dz: number): void;
  /** The Inside cards. */
  cards(thumbs: Record<string, string> | null): CardView[];
  /** Per frame: draw the ghost or the selection and float the buttons. True when it shows something. */
  frame(): boolean;
  hint(): string;
  debug(): { pick: string | null; spot: { host: number; cx: number; cz: number } | null; rot: number; why: ObjectWhy | null; selected: number | null };
}

export function makeObjectInput(d: ObjectDeps): ObjectInput {
  const { state, world } = d, grid = world.grid, cfg = world.build;
  let pick: string | null = null, spot: { host: number; cx: number; cz: number } | null = null, rot = 0, selected: number | null = null;
  let refused: number | null = null;
  const me = () => state.players.find((p) => p.id === d.me)!;
  const here = (): Building | null => roomAt(grid, cfg, state.buildings, { x: me().x, z: me().z, level: floorOf(me()) });
  const host = (): Building | undefined => spot ? state.buildings.find((b) => b.id === spot!.host) : undefined;
  const centre = (b: Building): { x: number; z: number } => {
    const f = footprint(cfg.blueprints[b.type], b.rot);
    return { x: grid.x0 + (b.tx + f.w / 2) * grid.tile, z: grid.z0 + (b.tz + f.d / 2) * grid.tile };
  };
  /** The room-local cell under world point (x, z) in room `b`. */
  const cellOf = (b: Building, x: number, z: number): { cx: number; cz: number } => {
    const rg = roomGrid(cfg, b)!, c = centre(b), [lx, lz] = turnLocal(x - c.x, z - c.z, (4 - b.rot) % 4);
    return { cx: Math.floor((lx - rg.x0) / rg.cell), cz: Math.floor((lz - rg.z0) / rg.cell) };
  };
  /** The corner cell that centres `kind` (turned `r`) on cell (cx, cz). */
  const cornerAt = (kind: string, r: number, c: { cx: number; cz: number }): { cx: number; cz: number } => {
    const s = objectSize(cfg.objects!.kinds[kind], r);
    return { cx: c.cx - Math.floor((s.w - 1) / 2), cz: c.cz - Math.floor((s.d - 1) / 2) };
  };
  /** The world point under a screen point on room `b`'s floor. */
  const floorPoint = (b: Building, x: number, y: number): { x: number; z: number } | null => {
    const c = centre(b), h = d.floorAt(c.x, c.z, b.level ?? 0);
    return h === null ? null : d.view.groundPoint(x, y, h);
  };
  const why = (): ObjectWhy | null => pick && spot ? objectWhy(grid, cfg, host(), pick, spot.cx, spot.cz, rot) : null;
  /** The fitting spot nearest a point 1 m in front of the explorer (turns tried from the current one); else there. */
  const startSpot = (kind: string, b: Building): void => {
    const p = me(), f = d.view.forward(), rg = roomGrid(cfg, b)!, aim = cellOf(b, p.x + f.x, p.z + f.z);
    let best: { cx: number; cz: number; r: number; dist: number } | null = null;
    for (let k = 0; k < 4; k++) {
      const r = (rot + k) % 4, s = objectSize(cfg.objects!.kinds[kind], r);
      for (let cz = 0; cz + s.d <= rg.nz; cz++) for (let cx = 0; cx + s.w <= rg.nx; cx++) {
        const dist = Math.hypot(cx + s.w / 2 - aim.cx - 0.5, cz + s.d / 2 - aim.cz - 0.5) + k * 0.01;
        if ((!best || dist < best.dist) && !objectWhy(grid, cfg, b, kind, cx, cz, r)) best = { cx, cz, r, dist };
      }
    }
    if (best) { rot = best.r; spot = { host: b.id, cx: best.cx, cz: best.cz }; }
    else spot = { host: b.id, ...cornerAt(kind, rot, aim) };
  };
  /** The placed object under a screen point on the explorer's floor: the ray tried at heights up to each one's top. */
  const objectAt = (x: number, y: number): number | null => {
    for (const b of state.buildings) {
      if (!b.objects?.length || (b.level ?? 0) !== floorOf(me())) continue;
      const c0 = centre(b), floorY = d.floorAt(c0.x, c0.z, b.level ?? 0);
      if (floorY === null) continue;
      for (const o of b.objects) {
        const def = cfg.objects!.kinds[o.kind], s = objectSize(def, o.rot), top = def.h ?? 1;
        for (let h = 0; h <= top + 1e-6; h += 0.1) {
          const w = d.view.groundPoint(x, y, floorY + h), c = w && cellOf(b, w.x, w.z);
          if (c && c.cx >= o.cx && c.cz >= o.cz && c.cx < o.cx + s.w && c.cz < o.cz + s.d) return o.id;
        }
      }
    }
    return null;
  };
  const input: ObjectInput = {
    isKind: (id) => !!cfg.objects?.kinds[id],
    active: () => !!pick || selected !== null,
    pick(kind) {
      selected = null; refused = null;
      if (pick === kind) { pick = null; spot = null; return; }
      const b = here();
      if (!b) { pick = null; spot = null; return; } // the card says "Go inside a room"
      pick = kind;
      startSpot(kind, b);
    },
    clear() { pick = null; spot = null; selected = null; refused = null; },
    confirm() {
      if (!pick || !spot || why()) return;
      d.send({ type: 'placeObject', player: d.me, host: spot.host, kind: pick, cx: spot.cx, cz: spot.cz, rot });
      pick = null; spot = null;
    },
    cancel() {
      if (!pick && selected === null) return false;
      input.clear();
      return true;
    },
    turn() {
      if (!pick || !spot) return;
      const s = objectSize(cfg.objects!.kinds[pick], rot), mid = { cx: spot.cx + Math.floor((s.w - 1) / 2), cz: spot.cz + Math.floor((s.d - 1) / 2) };
      rot = (rot + 1) % 4;
      spot = { host: spot.host, ...cornerAt(pick, rot, mid) };
    },
    takeDown() {
      if (selected === null) return false;
      const id = selected;
      d.send({ type: 'takeObject', player: d.me, id });
      refused = objectById(state.buildings, id) ? id : null;
      selected = refused;
      return true;
    },
    tap(x, y) {
      if (pick) {
        const b = host() ?? here(), w = b && floorPoint(b, x, y);
        if (b && w) spot = { host: b.id, ...cornerAt(pick, rot, cellOf(b, w.x, w.z)) };
        return true;
      }
      const id = objectAt(x, y);
      selected = id; refused = null;
      return id !== null;
    },
    grabs(x, y) {
      if (!pick || !spot) return false;
      const b = host(), w = b && floorPoint(b, x, y);
      if (!b || !w) return false;
      const c = cellOf(b, w.x, w.z), s = objectSize(cfg.objects!.kinds[pick], rot);
      return c.cx >= spot.cx - 1 && c.cz >= spot.cz - 1 && c.cx <= spot.cx + s.w && c.cz <= spot.cz + s.d; // a cell of slack
    },
    dragTo(x, y) { if (pick) input.tap(x, y); },
    nudge(dx, dz) {
      const b = host();
      if (!pick || !spot || !b) return;
      const [lx, lz] = turnLocal(dx, dz, (4 - b.rot) % 4);
      spot = { host: spot.host, cx: spot.cx + Math.round(lx), cz: spot.cz + Math.round(lz) };
    },
    cards(thumbs) {
      const inRoom = !!here(), pack = available(grid, cfg, state.buildings, me());
      return Object.entries(cfg.objects?.kinds ?? {}).map(([id, def]): CardView => ({
        id, label: d.labels[id] ?? def.label, thumb: thumbs?.[id] ?? '', group: 'Inside', ...(inRoom ? {} : { off: GO_INSIDE }),
        cost: Object.entries(def.cost).map(([k, n]) => ({ label: d.resources[k] ?? k, have: state.freeBuild ? n : pack[k] ?? 0, need: n })),
        ...(state.mode === 'free' ? { free: true } : {}),
      }));
    },
    frame() {
      if (selected !== null && !objectById(state.buildings, selected)) selected = null;
      if (pick && spot && !host()) { pick = null; spot = null; }
      d.objects.select(pick ? null : selected);
      if (!pick || !spot) {
        d.objects.ghost(null);
        const at = selected !== null ? objectById(state.buildings, selected) : null;
        if (!at) return false;
        d.ui.ghost(screenOf(at.b, at.o.kind, at.o.cx, at.o.cz, at.o.rot), 'selected', true, refused === at.o.id && me().note === 'full' ? 'Pack full' : '');
        return true;
      }
      const w = why(), def = cfg.objects!.kinds[pick], pack = available(grid, cfg, state.buildings, me());
      const paid = state.freeBuild || Object.entries(def.cost).every(([k, n]) => (pack[k] ?? 0) >= n);
      d.objects.ghost({ host: spot.host, kind: pick, cx: spot.cx, cz: spot.cz, rot, ok: !w });
      d.ui.ghost(screenOf(host()!, pick, spot.cx, spot.cz, rot), 'place', !w && paid, w ? OBJECT_WHY[w] : paid ? '' : 'Not enough materials');
      return true;
    },
    hint: () => pick ? 'Drag it or tap a spot, ⟳ to turn, ✓ to place' : selected !== null ? 'Take it down, or ✕' : '',
    debug: () => ({ pick, spot, rot, why: why(), selected }),
  };
  /** Screen point a little above an object's middle (the floating buttons go there). */
  const screenOf = (b: Building, kind: string, cx: number, cz: number, r: number): { x: number; y: number } => {
    const rg = roomGrid(cfg, b)!, s = objectSize(cfg.objects!.kinds[kind], r), c = centre(b);
    const [ox, oz] = turnLocal(rg.x0 + (cx + s.w / 2) * rg.cell, rg.z0 + (cz + s.d / 2) * rg.cell, b.rot);
    const p = d.view.toScreen(c.x + ox, c.z + oz, (d.floorAt(c.x, c.z, b.level ?? 0) ?? 0) + 1);
    return { x: p.x, y: p.y - 50 };
  };
  return input;
}
