// § build input (M3 step 2, systems/build-mode.md, D-073): the build-mode flow. Tap Build (or B); tap a tile; pick
// a blueprint; ✓, Enter or a second tap on the same tile places it (the sim takes the cost and the explorer builds).
// T turns, ✗ or Esc cancels (Esc again leaves). In build mode a finger on a building that moves 10 px lifts it: the
// ghost follows, snapped to tiles, and drops on release where it fits (otherwise it stays put). Keyboard: tap/click
// selects a building, the arrows move it a tile, Enter drops it. Walking taps and walk keys are off in build mode.
// M3 step 3: a ghost within one tile of a free opening snaps to it (the joint glows); the door part goes in the
// free opening nearest the tapped tile. M3 step 5a (systems/floors.md): the floor switch (PageUp / PageDown) picks the
// floor shown and edited; on the upper floor taps land on a flat plane at the wall tops, pieces need a finished room
// under them, and a piece with something on it cannot be lifted or taken down. Step 5b: the ladder part goes on the
// tapped tile of a finished ground room with a finished room over it; build mode opens on the explorer's floor.
// Step 5c: the window part goes in a wall side of the tapped tile on the floor shown (sim/windows.ts); valid sides and
// those facing the camera come first, and turn (⟳, T) steps through the others.
// Build 44 (D-104, D-109): drag the ghost to slide it (it keeps where the finger grabbed it and snaps to an opening it
// nears); a second finger's twist turns the held piece; ⟳ and T turn it clockwise on screen, Shift+T back.
// Build 56: the Inside cards, taps, drags, keys and buttons for objects go to input/object-input.ts first.
import { available } from '../sim/storage';
import { buildingAtTile, cornerFor, footprint, LADDER_PART, ladderTarget, levelOf, missing, pieceSupport, siteProblem, standingOn, type BuildConfig,
  type LadderWhy, type SiteProblem } from '../sim/build';
import { floorOf } from '../sim/walk';
import { doorTarget, snapSite, SIDES, type Opening } from '../sim/modules';
import { tileOf } from '../sim/grid';
import { WINDOW_PART, windowSides, type WallSide, type WindowWhy } from '../sim/windows';
import type { Command, GameState, World } from '../sim/state';
import type { BuildingView } from '../render/building-view';
import { footprintPose } from '../render/building-view';
import type { BuildUi, CardView } from '../ui/build-ui';
import { GestureTracker, type Two } from './camera-gesture';
import { onGhost, rotStep, TwistSteps } from './place-gesture';
import type { ObjectInput } from './object-input';

/** The one-line reasons shown over a ghost that does not fit (Claude-led wording). */
export type GhostWhy = SiteProblem | Exclude<LadderWhy, ''> | Exclude<WindowWhy, ''> | 'noOpening' | 'joined' | 'hasDoor' | 'upperDoor';
export const WHY: Record<GhostWhy, string> = {
  '': '', unknown: '', outside: 'Off the map', closed: 'Not open yet', water: 'Under water', steep: 'Too steep',
  inTheWay: 'Something is in the way', spawn: 'Too close to the landing spot',
  noOpening: 'Tap next to an opening', joined: 'Already a passage', hasDoor: 'Already has a door',
  noSupport: 'Needs a finished room under it', groundOnly: 'Goes on the ground floor', upperDoor: 'Doors go on the ground floor',
  noRoom: 'Tap inside a finished room', noRoomAbove: 'Needs a finished room above', hasLadder: 'Already has a ladder',
  noWall: 'Tap next to a wall', opening: 'An opening: doors go there', hasWindow: 'Already has a window', facesRoom: 'Faces another room',
};
/** Said over a selected piece that holds another up. */
export const ON_TOP = 'Something stands on it';

interface Ghost { type: string; tx: number; tz: number; rot: number; why: GhostWhy; ignore: number; joints: Opening[];
  door: { id: number; opening: Opening } | null; level: number; ladder: { id: number; tx: number; tz: number } | null;
  window?: WallSide | null }

export interface BuildViewLike {
  groundPoint(clientX: number, clientY: number, y?: number): { x: number; z: number } | null;
  toScreen(x: number, z: number, y?: number): { x: number; y: number };
  forward(): { x: number; z: number };
  setZoom(z: number): void;
  zoom: { target: number };
}

export interface BuildDeps {
  state: GameState; world: World & { build: BuildConfig }; me: string; send(cmd: Command): void;
  view: BuildViewLike; buildings: BuildingView; ui: BuildUi;
  /** Blueprint id → working name; resource id → working name. */
  labels: Record<string, string>; resources: Record<string, string>;
  /** Thumbnails for the cards, made the first time build mode opens. */
  thumbs(): Record<string, string>;
  /** Camera zoom while building, how far a finger moves before a building lifts or the ghost slides (px), and the
   * two-finger twist (degrees) that turns the piece a quarter turn (Build 44). */
  zoom: number; liftPx: number; twistDeg: number;
  /** Objects in rooms (Build 56): the Inside cards and their ghost. */
  objects?: ObjectInput;
}

export interface BuildInput {
  active(): boolean;
  /** Toggle build mode (the Build button and key B). */
  toggle(): void;
  /** Per frame: ghost, grid, cards, floating buttons. Returns the HUD's status line ('' = none). */
  frame(): string;
  /** Why blueprint `type` centred on tile (cx, cz) on floor `level` would not fit ('' = it fits). Tests and bots
   * look for spots. */
  check(type: string, cx: number, cz: number, rot?: number, level?: number): SiteProblem;
  /** Support legs blueprint `type` centred on tile (cx, cz) would stand on (Build 46; 0 on an upper floor). */
  legs(type: string, cx: number, cz: number, rot?: number, level?: number): number;
  /** `check`, but a spot that needs legs reads 'steep' (smokes written before Build 46 look for level ground). */
  checkFlat(type: string, cx: number, cz: number, rot?: number, level?: number): SiteProblem;
  /** The floor switch: show and edit floor `level` (0 ground, 1 upper). */
  setFloor(level: number): void;
  /** Would a drag starting at this screen point be build mode's (it is on and the point is on a building or the
   * ghost)? Then a one-finger drag does not turn the camera (D-107). */
  grabs(clientX: number, clientY: number): boolean;
  /** Does build mode hold a two-finger twist now (it turns the held piece, so the camera must not spin)? */
  twisting(): boolean;
  /** Tests: the controller's picks, and the ghost now (corner, turn, joints it would make, the door's opening). */
  debug(): { site: { cx: number; cz: number } | null; pick: string | null; rot: number; selected: number | null; lifted: boolean;
    ghost: { tx: number; tz: number; rot: number; why: GhostWhy; joints: number; door: number | null; level: number;
      window: { id: number; side: string; at: number } | null; legs: number; extra: Record<string, number> } | null; floor: number };
}

export function attachBuildInput(surface: HTMLElement, d: BuildDeps, shown: () => boolean): BuildInput {
  const { state, world, view } = d, grid = world.grid, cfg = world.build, obj = d.objects;
  let on = false, site: { cx: number; cz: number } | null = null, pick: string | null = null, rot = 0;
  let selected: number | null = null, lift: { id: number; cx: number; cz: number; rot: number } | null = null;
  let refused: number | null = null; // the piece a take-down was just refused for (its refund would not fit)
  let thumbs: Record<string, string> | null = null, zoomBefore = 0, floor = 0;
  const me = () => state.players.find((p) => p.id === d.me)!;
  /** The tile under a screen point on the floor shown. Upper floor: the plane at the wall tops of the base nearest
   * the ground point (then once more from the plane point, which lies nearer the base drawn under the finger). */
  const tileAt = (x: number, y: number): { tx: number; tz: number } | null => {
    let g = view.groundPoint(x, y);
    for (let i = 0; i < 2 && g && floor > 0; i++) {
      const t = tileOf(grid, g.x, g.z), h = d.buildings.upperY(t.tx, t.tz, 1, 1, 12);
      if (h === null) break;
      g = view.groundPoint(x, y, h + 0.3) ?? g;
    }
    return g ? tileOf(grid, g.x, g.z) : null;
  };
  const locked = (id: number): boolean => {
    const b = state.buildings.find((q) => q.id === id);
    return !!b && standingOn(cfg, state.buildings, b).length > 0;
  };
  const centreOf = (id: number): { cx: number; cz: number } | null => {
    const b = state.buildings.find((q) => q.id === id);
    if (!b) return null;
    const f = footprint(cfg.blueprints[b.type], b.rot);
    return { cx: b.tx + Math.floor((f.w - 1) / 2), cz: b.tz + Math.floor((f.d - 1) / 2) };
  };
  /** The ghost now: a lifted building or a picked blueprint on the chosen tile, snapped to a free opening when one
   * is within a tile; or, for the door part, the opening it would go in. */
  const ghost = (): Ghost | null => {
    const type = lift ? state.buildings.find((b) => b.id === lift!.id)?.type : pick;
    const at = lift ?? site;
    if (!type || !at) return null;
    if (!lift && type === LADDER_PART) { // the ladder: on the tapped tile, from either floor
      const t = ladderTarget(cfg, state.buildings, at.cx, at.cz);
      return { type, tx: at.cx, tz: at.cz, rot: 0, why: t.why, ignore: -1, joints: [], door: null, level: 0,
        ladder: t.why ? null : { id: t.id, tx: at.cx, tz: at.cz } };
    }
    if (!lift && type === WINDOW_PART) { // a wall side of the tapped tile on the floor shown; turn steps through them
      const f = view.forward(), facing = (w: WallSide): number => -(SIDES[w.side][0] * f.x + SIDES[w.side][1] * f.z);
      const list = windowSides(cfg, state.buildings, at.cx, at.cz, floor).sort((a, b) => (a.why ? 1 : 0) - (b.why ? 1 : 0) || facing(b) - facing(a));
      const w = list.length ? list[rot % list.length] : null;
      return { type, tx: at.cx, tz: at.cz, rot: 0, why: w ? w.why : 'noWall', ignore: -1, joints: [], door: null, level: floor, ladder: null, window: w };
    }
    if (!lift && cfg.blueprints[type]?.part) {
      const t = floor ? null : doorTarget(cfg, state.buildings, at.cx, at.cz);
      return { type, tx: at.cx, tz: at.cz, rot: 0, why: floor ? 'upperDoor' : t ? t.why : 'noOpening', ignore: -1, joints: [], door: t, level: floor, ladder: null };
    }
    const ignore = lift ? lift.id : -1, spawn = world.spawn ?? null;
    const level = lift ? levelOf(state.buildings.find((b) => b.id === lift!.id)!) : floor;
    let r = lift ? lift.rot : rot, c = cornerFor(cfg.blueprints[type], r, at.cx, at.cz), joints: Opening[] = [];
    const snap = snapSite(cfg, state.buildings, type, c.tx, c.tz, r,
      (tx, tz, rr) => !siteProblem(state, grid, cfg, spawn, type, tx, tz, rr, ignore, level), ignore, level);
    if (snap) { c = { tx: snap.tx, tz: snap.tz }; r = snap.rot; joints = snap.joints; }
    return { type, ...c, rot: r, why: siteProblem(state, grid, cfg, spawn, type, c.tx, c.tz, r, ignore, level), ignore, joints, door: null, level, ladder: null };
  };
  const have = (): Record<string, number> => available(grid, cfg, state.buildings, me()); // the pack and nearby storage
  const canPay = (type: string, extra: Record<string, number> = {}): boolean =>
    state.freeBuild || !Object.keys(missing(me(), cfg, lift ? '' : type, have(), extra)).length; // a move pays only the legs' difference
  /** § support: the ghost's legs (the sign names a resource by its label's first word: "+5 metal", ≤ 26 characters) and what they add (a lifted piece: only what its new spot needs more; free build: nothing). */
  const support = (g: { type: string; tx: number; tz: number; rot: number; level: number }): { legs: number; extra: Record<string, number> } => {
    const s = pieceSupport(grid, cfg, g.type, g.tx, g.tz, g.rot, g.level), extra: Record<string, number> = {};
    const b = lift ? state.buildings.find((q) => q.id === lift!.id) : null;
    const was = b ? pieceSupport(grid, cfg, b.type, b.tx, b.tz, b.rot, levelOf(b))?.extra ?? {} : {};
    if (!state.freeBuild) for (const [k, n] of Object.entries(s?.extra ?? {})) if (n - (was[k] ?? 0) > 0) extra[k] = n - (was[k] ?? 0);
    return { legs: s?.legs.length ?? 0, extra };
  };

  const setOn = (v: boolean): void => {
    if (v === on) return;
    on = v;
    site = null; pick = null; selected = null; lift = null; held = null; refused = null; floor = floorOf(me()); // opens on the explorer's floor
    obj?.clear();
    if (on) {
      thumbs ??= d.thumbs();
      zoomBefore = view.zoom.target;
      view.setZoom(d.zoom); // held walk keys stop on the next frame (walk-input.ts); a tap route goes on (Audit 40)
    } else view.setZoom(zoomBefore);
    d.ui.setOn(on);
    d.ui.floor(floor);
    d.buildings.level(on ? floor : null);
  };
  const setFloor = (level: number): void => {
    const l = Math.max(0, Math.min((cfg.levels ?? 1) - 1, Math.round(level)));
    if (l !== floor) { floor = l; site = null; selected = null; lift = null; held = null; refused = null; }
    d.ui.floor(floor);
    if (on) d.buildings.level(floor);
  };
  const confirm = (): void => {
    if (obj?.active()) { obj.confirm(); return; }
    const g = ghost();
    if (!g || g.why) return;
    if (lift) {
      d.send({ type: 'moveBuilding', player: d.me, id: lift.id, tx: g.tx, tz: g.tz, rot: g.rot });
      selected = lift.id; lift = null;
      return;
    }
    if (!canPay(g.type)) return;
    if (g.door) { d.send({ type: 'placeDoor', player: d.me, id: g.door.id, opening: g.door.opening.index }); site = null; return; }
    if (g.window) { d.send({ type: 'placeWindow', player: d.me, id: g.window.id, side: g.window.def.side, at: g.window.def.at }); site = null; return; }
    if (g.ladder) { d.send({ type: 'placeLadder', player: d.me, ...g.ladder }); site = null; return; }
    d.send({ type: 'placeAt', player: d.me, blueprint: g.type, tx: g.tx, tz: g.tz, rot: g.rot, ...(g.level ? { level: g.level } : {}) });
    site = null; pick = null;
  };
  const cancel = (): void => {
    if (obj?.cancel()) return;
    if (lift) { lift = null; return; }
    if (pick || site || selected !== null) { pick = null; site = null; selected = null; return; }
    setOn(false);
  };
  const tapTile = (t: { tx: number; tz: number }): void => {
    if (pick && site && site.cx === t.tx && site.cz === t.tz) { confirm(); return; }
    const b = buildingAtTile(cfg, state.buildings, t.tx, t.tz, floor);
    if (b && !pick) { selected = b.id; site = null; return; }
    selected = null;
    site = { cx: t.tx, cz: t.tz };
  };
  /** Turn the ghost (or the lifted building) a quarter turn, clockwise on screen (`dir` 1) or back (-1), whichever
   * way the camera faces (Build 44). The window part steps on through its wall sides either way. */
  const turnBy = (dir: 1 | -1): void => {
    if (obj?.active()) { obj.turn(); return; }
    const g = ghost();
    if (!lift && pick === WINDOW_PART) { rot = (rot + 1) % 4; return; }
    let r: 1 | -1 = 1;
    if (g) {
      const x = grid.x0 + (g.tx + 0.5) * grid.tile, z = grid.z0 + (g.tz + 0.5) * grid.tile, c = view.toScreen(x, z);
      const pz = view.toScreen(x, z + grid.tile), px = view.toScreen(x + grid.tile, z);
      r = rotStep(dir, { x: pz.x - c.x, y: pz.y - c.y }, { x: px.x - c.x, y: px.y - c.y });
    }
    if (lift) lift.rot = (lift.rot + r + 4) % 4; else rot = (rot + r + 4) % 4;
  };
  const ui = { toggle: () => setOn(!on), pick: (id: string) => {
    if (obj?.isKind(id)) { pick = null; site = null; selected = null; obj.pick(id); return; }
    obj?.clear();
    pick = pick === id ? null : id;
    selected = null;
    if (pick && !site) { // nothing tapped yet: start a few tiles in front of the explorer (upstairs: on the nearest
      const p = me(), f = view.forward(), t = tileOf(grid, p.x + f.x * 8, p.z + f.z * 8); // free room)
      site = { cx: t.tx, cz: t.tz };
      const free = floor ? state.buildings.filter((b) => !levelOf(b) && b.built >= 1 && !locked(b.id)).map((b) => centreOf(b.id)!)
        .sort((a, b) => Math.hypot(a.cx - t.tx, a.cz - t.tz) - Math.hypot(b.cx - t.tx, b.cz - t.tz))[0] : null;
      if (free) site = free;
    }
  }, floor: setFloor, confirm, cancel, turn: () => turnBy(1),
  takeDown: () => { // a refused take-down (the refund will not fit) keeps the piece selected and says why
    if (obj?.takeDown()) return;
    if (selected === null) return;
    const id = selected;
    d.send({ type: 'takeDown', player: d.me, id });
    refused = state.buildings.some((b) => b.id === id) ? id : null;
    selected = refused;
  } };
  sinkTarget = ui;

  // § pointer: taps pick tiles; a one-finger drag that starts on the ghost slides it (Build 44, D-104), one that starts
  // on a building lifts it; either way the piece keeps where the finger grabbed it and snaps to an opening it nears.
  // A second finger while the first holds the ghost or a building: a twist turns it a quarter turn per `twistDeg`
  // (pinch and tilt stay the camera's). Mouse: the left button drags; keys and the ⟳ button turn.
  const down = new Map<number, { x: number; y: number; sx: number; sy: number; tile: { tx: number; tz: number } | null;
    on: number | null; ghost: boolean; obj: boolean }>();
  let multi = false, held: 'ghost' | 'lift' | 'obj' | null = null, off = { dx: 0, dz: 0 }, twist: { g: GestureTracker; steps: TwistSteps } | null = null;
  let snapped = 0; // joints the held ghost made last move: a new snap buzzes once (phones that can)
  const two = (): Two => { const [a, b] = [...down.values()]; return { ax: a.x, ay: a.y, bx: b.x, by: b.y }; };
  const grabbed = (t: { tx: number; tz: number }): boolean => { // is tile t on the ghost of a picked piece?
    if (lift || !pick || !site || !cfg.blueprints[pick]) return false;
    const g = ghost(), bp = cfg.blueprints[pick];
    if (!g) return false;
    const f = footprint(bp, g.rot);
    return onGhost(t.tx, t.tz, bp.part ? { gx: site.cx, gz: site.cz, w: 1, d: 1, part: true } : { gx: g.tx, gz: g.tz, w: f.w, d: f.d, part: false });
  };
  const liftUp = (id: number, from: { tx: number; tz: number } | null): boolean => { // false: something stands on it
    const b = state.buildings.find((q) => q.id === id);
    if (!b) return false;
    selected = b.id; pick = null; site = null;
    if (locked(b.id)) return false;
    const c = centreOf(b.id)!;
    lift = { id: b.id, ...c, rot: b.rot }; held = 'lift';
    off = from ? { dx: c.cx - from.tx, dz: c.cz - from.tz } : { dx: 0, dz: 0 };
    return true;
  };
  surface.addEventListener('pointerdown', (e) => {
    if (!on || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const t = tileAt(e.clientX, e.clientY), onG = !!t && grabbed(t), onObj = !!obj?.grabs(e.clientX, e.clientY);
    const b = t && !onG && !obj?.active() ? buildingAtTile(cfg, state.buildings, t.tx, t.tz, floor) : null;
    down.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, tile: t, on: b?.id ?? null, ghost: onG, obj: onObj });
    multi = down.size > 1;
    const first = [...down.values()][0];
    twist = down.size === 2 && (held || first.ghost || first.on !== null) ? { g: new GestureTracker(two()), steps: new TwistSteps(d.twistDeg) } : null;
  });
  surface.addEventListener('pointermove', (e) => {
    const s = down.get(e.pointerId);
    if (!on || !s) return;
    s.x = e.clientX; s.y = e.clientY;
    if (twist && down.size === 2) {
      const step = twist.g.move(two());
      if (step.kind !== 'twist') return; // a pinch or a tilt: the camera's
      const n = twist.steps.turn(step.turn);
      if (n && !held) { // a twist on a building not yet lifted lifts it first
        const first = [...down.values()][0];
        if (first.on !== null && !liftUp(first.on, null)) { twist = null; return; }
        if (first.ghost) held = 'ghost';
      }
      for (let i = 0; i < Math.abs(n); i++) turnBy(n > 0 ? 1 : -1);
      return;
    }
    if (multi) return;
    if (held === 'obj') { obj?.dragTo(e.clientX, e.clientY); return; }
    if (!held && Math.hypot(e.clientX - s.sx, e.clientY - s.sy) > d.liftPx) {
      if (s.obj) { held = 'obj'; obj?.dragTo(e.clientX, e.clientY); return; }
      if (s.ghost && site && s.tile) { held = 'ghost'; off = { dx: site.cx - s.tile.tx, dz: site.cz - s.tile.tz }; snapped = ghost()?.joints.length ?? 0; }
      else if (s.on !== null) { if (!liftUp(s.on, s.tile)) s.on = null; }
    }
    const at = held === 'lift' ? lift : held === 'ghost' ? site : null;
    if (at) {
      const t = tileAt(e.clientX, e.clientY);
      if (t) { at.cx = t.tx + off.dx; at.cz = t.tz + off.dz; }
      const j = ghost()?.joints.length ?? 0;
      if (j > snapped) try { navigator.vibrate?.(12); } catch { /* no buzz here */ }
      snapped = j;
    }
  });
  const up = (e: PointerEvent): void => {
    const s = down.get(e.pointerId);
    down.delete(e.pointerId);
    if (!on || !s) return;
    twist = null; // a lift ends the twist; the next second finger starts a new one
    if (held) {
      if (down.size) return; // the other finger still holds it
      const was = held;
      held = null; multi = false;
      // a lifted building dropped on a fitting spot moves; a cancelled touch (system gesture, call) puts it back. A
      // slid ghost stays where it is: ✓ or a tap on it builds.
      if (was === 'lift' && lift) { const g = ghost(); if (e.type === 'pointerup' && g && !g.why) confirm(); else lift = null; }
      return;
    }
    if (multi) { if (!down.size) multi = false; return; }
    if (e.type !== 'pointerup' || Math.hypot(e.clientX - s.sx, e.clientY - s.sy) > d.liftPx) return;
    if (!pick && !lift && obj?.tap(e.clientX, e.clientY)) { site = null; selected = null; return; } // an object (Build 56)
    const t = tileAt(e.clientX, e.clientY);
    if (t) tapTile(t);
  };
  surface.addEventListener('pointerup', up);
  surface.addEventListener('pointercancel', up);

  // § keys: B toggles; in build mode T, Enter, Esc and the arrows (one tile, turned with the camera).
  window.addEventListener('keydown', (e) => {
    const el = e.target as HTMLElement | null;
    if (!shown() || e.ctrlKey || e.metaKey || e.altKey || (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    const k = e.key.toLowerCase();
    if (k === 'b') { if (!e.repeat) setOn(!on); return; } // held B: one toggle
    if (!on) return;
    if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); setFloor(e.key === 'PageUp' ? floor + 1 : floor - 1); return; }
    if (k === 't') turnBy(e.shiftKey ? -1 : 1); // Shift+T turns back
    else if (k === 'enter') { e.preventDefault(); confirm(); }
    else if (k === 'escape') cancel();
    else if (k.startsWith('arrow')) {
      e.preventDefault();
      const f = view.forward(), fwd = k === 'arrowup' ? 1 : k === 'arrowdown' ? -1 : 0, right = k === 'arrowright' ? 1 : k === 'arrowleft' ? -1 : 0;
      const x = f.x * fwd - f.z * right, z = f.z * fwd + f.x * right;
      const dx = Math.abs(x) >= Math.abs(z) ? Math.sign(x) : 0, dz = Math.abs(z) > Math.abs(x) ? Math.sign(z) : 0;
      if (obj?.active()) { obj.nudge(dx, dz); return; }
      if (!lift && selected !== null && !locked(selected)) { const b = state.buildings.find((q) => q.id === selected); if (b) lift = { id: b.id, ...centreOf(b.id)!, rot: b.rot }; }
      const at = lift ?? site;
      if (at) { at.cx += dx; at.cz += dz; }
    }
  });

  const input: BuildInput = {
    active: () => on,
    toggle: () => setOn(!on),
    setFloor,
    grabs: (x, y) => {
      if (!on) return false;
      const t = tileAt(x, y);
      return !!obj?.grabs(x, y) || (!!t && (grabbed(t) || !!buildingAtTile(cfg, state.buildings, t.tx, t.tz, floor)));
    },
    twisting: () => twist?.g.kind === 'twist',
    debug: () => {
      const g = ghost();
      return { site, pick, rot, selected, lifted: !!lift, floor, ghost: g && { tx: g.tx, tz: g.tz, rot: g.rot, why: g.why,
        joints: g.joints.length, door: g.door ? g.door.opening.index : null, level: g.level,
        window: g.window ? { id: g.window.id, side: g.window.def.side, at: g.window.def.at } : null, ...support(g) } };
    },
    legs(type, cx, cz, r = 0, level = 0) {
      if (!cfg.blueprints[type]) return 0;
      const c = cornerFor(cfg.blueprints[type], r, cx, cz);
      return pieceSupport(grid, cfg, type, c.tx, c.tz, r, level)?.legs.length ?? 0;
    },
    checkFlat(type, cx, cz, r = 0, level = 0) { return input.check(type, cx, cz, r, level) || (input.legs(type, cx, cz, r, level) ? 'steep' : ''); },
    check(type, cx, cz, r = 0, level = 0) {
      if (!cfg.blueprints[type]) return 'unknown';
      const c = cornerFor(cfg.blueprints[type], r, cx, cz);
      return siteProblem(state, grid, cfg, world.spawn ?? null, type, c.tx, c.tz, r, -1, level);
    },
    frame() {
      if (!on) { d.buildings.ghost(null); d.buildings.doorGhost(null); d.buildings.grid(null); return ''; }
      if (selected !== null && !state.buildings.some((b) => b.id === selected)) selected = null;
      const p = me(), g = ghost();
      d.buildings.grid({ x: p.x, z: p.z });
      const pack = have();
      d.ui.cards(Object.entries(cfg.blueprints).map(([id, bp]): CardView => ({
        id, label: d.labels[id] ?? id, thumb: thumbs?.[id] ?? '',
        cost: Object.entries(bp.cost).map(([k, n]) => ({ label: d.resources[k] ?? k, have: state.freeBuild ? n : pack[k] ?? 0, need: n })),
        ...(state.mode === 'free' ? { free: true } : {}), group: 'Rooms',
      })).concat(obj?.cards(thumbs) ?? []), pick ?? obj?.debug().pick ?? null);
      if (obj?.frame()) { d.buildings.ghost(null); d.buildings.doorGhost(null); }
      else if (g) {
        const sup = support(g), paid = canPay(g.type, sup.extra), ok = !g.why && paid;
        let s: { x: number; y: number };
        if (g.type === LADDER_PART) { // a see-through ladder standing on the room's floor
          d.buildings.doorGhost(null);
          const c = { x: grid.x0 + (g.tx + 0.5) * grid.tile, z: grid.z0 + (g.tz + 0.5) * grid.tile }, y = d.buildings.floorAt(c.x, c.z) ?? undefined;
          d.buildings.ghost({ type: g.type, tx: g.tx, tz: g.tz, rot: 0, ok: !g.why, y });
          s = view.toScreen(c.x, c.z, y);
        } else if (g.type === WINDOW_PART) { // a pane-sized box in the wall side, on the floor shown
          d.buildings.ghost(null);
          const w = g.window, c = w ?? { tx: g.tx, tz: g.tz, side: 0 }, k = w ? 0.5 : 0;
          d.buildings.doorGhost(w ? { tx: w.tx, tz: w.tz, side: w.side, ok: !g.why, window: true, level: g.level } : null);
          const x = grid.x0 + (c.tx + 0.5 + SIDES[c.side][0] * k) * grid.tile, z = grid.z0 + (c.tz + 0.5 + SIDES[c.side][1] * k) * grid.tile;
          s = view.toScreen(x, z, g.level ? d.buildings.floorAt(grid.x0 + (c.tx + 0.5) * grid.tile, grid.z0 + (c.tz + 0.5) * grid.tile, 1) ?? undefined : undefined);
        } else if (g.door || cfg.blueprints[g.type].part) {
          d.buildings.ghost(null);
          const o = g.door?.opening;
          d.buildings.doorGhost(o ? { tx: o.tx, tz: o.tz, side: o.side, ok: !g.why } : null);
          const x = grid.x0 + ((o?.tx ?? g.tx) + 0.5 + (o ? SIDES[o.side][0] * 0.5 : 0)) * grid.tile;
          s = view.toScreen(x, grid.z0 + ((o?.tz ?? g.tz) + 0.5 + (o ? SIDES[o.side][1] * 0.5 : 0)) * grid.tile);
        } else {
          d.buildings.doorGhost(null);
          d.buildings.ghost({ type: g.type, tx: g.tx, tz: g.tz, rot: g.rot, ok: !g.why, joints: g.joints, level: g.level });
          const f = footprint(cfg.blueprints[g.type], g.rot), pose = footprintPose(grid, g.tx, g.tz, f.w, f.d);
          s = view.toScreen(pose.x, pose.z, g.level ? d.buildings.upperY(g.tx, g.tz, f.w, f.d, 12) ?? undefined : undefined);
        }
        const sign = !g.why && sup.legs ? { extra: Object.entries(sup.extra).map(([k, n]) => `+${n} ${(d.resources[k] ?? k).split(' ')[0].toLowerCase()}`).join(', '),
          short: !paid } : undefined;
        d.ui.ghost({ x: s.x, y: s.y - 60 }, 'place', ok, g.why ? WHY[g.why] : ok || sign ? '' : 'Not enough materials', sign);
      } else {
        d.buildings.ghost(null);
        d.buildings.doorGhost(null);
        const b = selected !== null ? state.buildings.find((q) => q.id === selected) : null;
        if (b) {
          const f = footprint(cfg.blueprints[b.type], b.rot), pose = footprintPose(grid, b.tx, b.tz, f.w, f.d);
          const s = view.toScreen(pose.x, pose.z, levelOf(b) ? d.buildings.upperY(b.tx, b.tz, f.w, f.d) ?? undefined : undefined);
          d.ui.ghost({ x: s.x, y: s.y - 60 }, 'selected', !locked(b.id), locked(b.id) ? ON_TOP
            : refused === b.id && p.note === 'full' ? 'Pack full' : '');
        } else d.ui.ghost(null, 'place', false, '');
      }
      d.ui.hint(obj?.hint() || (lift ? 'Drop it on a free spot' : pick === LADDER_PART ? 'Tap inside a room with a room above, then ✓'
        : pick === WINDOW_PART ? 'Tap by a wall, then ✓ (⟳ picks the side)'
        : pick && cfg.blueprints[pick]?.part ? 'Tap next to an opening, then ✓'
        : pick ? 'Drag it, twist or ⟳ to turn, ✓ to build' : selected !== null ? (locked(selected) ? 'Take the floor above down first'
        : 'Drag to move, or take it down') : site ? 'Pick what to build'
        : floor ? 'Upper floor: tap a finished room' : 'Tap a spot, or drag a building'));
      return floor ? 'Build mode · upper floor' : 'Build mode';
    },
  };
  return input;
}

/** The controller the build UI calls back into (set by attachBuildInput; the UI is made first). */
let sinkTarget: { toggle(): void; pick(id: string): void; confirm(): void; cancel(): void; turn(): void; takeDown(): void;
  floor(level: number): void } | null = null;
export const buildSink = {
  toggle: () => sinkTarget?.toggle(), pick: (id: string) => sinkTarget?.pick(id), confirm: () => sinkTarget?.confirm(),
  floor: (level: number) => sinkTarget?.floor(level),
  cancel: () => sinkTarget?.cancel(), turn: () => sinkTarget?.turn(), takeDown: () => sinkTarget?.takeDown(),
};
