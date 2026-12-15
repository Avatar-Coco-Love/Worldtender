// § build input (M3 step 2, systems/build-mode.md, D-073): the build-mode flow. Tap Build (or B); tap a tile; pick
// a blueprint; ✓, Enter or a second tap on the same tile places it (the sim takes the cost and the explorer builds).
// T turns, ✗ or Esc cancels (Esc again leaves). In build mode a finger on a building that moves 10 px lifts it: the
// ghost follows, snapped to tiles, and drops on release where it fits (otherwise it stays put). Keyboard: tap/click
// selects a building, the arrows move it a tile, Enter drops it. Walking taps and walk keys are off in build mode.
// M3 step 3: a ghost within one tile of a free opening snaps to it (the joint glows); the door part goes in the
// free opening nearest the tapped tile.
import { available } from '../sim/storage';
import { buildingAtTile, cornerFor, footprint, missing, siteProblem, type BuildConfig, type SiteProblem } from '../sim/build';
import { doorTarget, snapSite, SIDES, type Opening } from '../sim/modules';
import { tileOf } from '../sim/grid';
import type { Command, GameState, World } from '../sim/state';
import type { BuildingView } from '../render/building-view';
import { footprintPose } from '../render/building-view';
import type { BuildUi, CardView } from '../ui/build-ui';

/** The one-line reasons shown over a ghost that does not fit (Claude-led wording). */
export type GhostWhy = SiteProblem | 'noOpening' | 'joined' | 'hasDoor';
export const WHY: Record<GhostWhy, string> = {
  '': '', unknown: '', outside: 'Off the map', closed: 'Not open yet', water: 'Under water', steep: 'Too steep',
  inTheWay: 'Something is in the way', spawn: 'Too close to the landing spot',
  noOpening: 'Tap next to an opening', joined: 'Already a passage', hasDoor: 'Already has a door',
};

interface Ghost { type: string; tx: number; tz: number; rot: number; why: GhostWhy; ignore: number; joints: Opening[];
  door: { id: number; opening: Opening } | null }

export interface BuildViewLike {
  groundPoint(clientX: number, clientY: number): { x: number; z: number } | null;
  toScreen(x: number, z: number): { x: number; y: number };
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
  /** Camera zoom while building, and how far a finger moves before a building lifts (px). */
  zoom: number; liftPx: number;
}

export interface BuildInput {
  active(): boolean;
  /** Toggle build mode (the Build button and key B). */
  toggle(): void;
  /** Per frame: ghost, grid, cards, floating buttons. Returns the HUD's status line ('' = none). */
  frame(): string;
  /** Why blueprint `type` centred on tile (cx, cz) would not fit ('' = it fits). Tests and bots look for spots. */
  check(type: string, cx: number, cz: number, rot?: number): SiteProblem;
  /** Tests: the controller's picks, and the ghost now (corner, turn, joints it would make, the door's opening). */
  debug(): { site: { cx: number; cz: number } | null; pick: string | null; rot: number; selected: number | null; lifted: boolean;
    ghost: { tx: number; tz: number; rot: number; why: GhostWhy; joints: number; door: number | null } | null };
}

export function attachBuildInput(surface: HTMLElement, d: BuildDeps, shown: () => boolean): BuildInput {
  const { state, world, view } = d, grid = world.grid, cfg = world.build;
  let on = false, site: { cx: number; cz: number } | null = null, pick: string | null = null, rot = 0;
  let selected: number | null = null, lift: { id: number; cx: number; cz: number; rot: number } | null = null;
  let refused: number | null = null; // the piece a take-down was just refused for (its refund would not fit)
  let thumbs: Record<string, string> | null = null, zoomBefore = 0;
  const me = () => state.players.find((p) => p.id === d.me)!;
  const tileAt = (x: number, y: number): { tx: number; tz: number } | null => {
    const g = view.groundPoint(x, y);
    return g ? tileOf(grid, g.x, g.z) : null;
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
    if (!lift && cfg.blueprints[type]?.part) {
      const t = doorTarget(cfg, state.buildings, at.cx, at.cz);
      return { type, tx: at.cx, tz: at.cz, rot: 0, why: t ? t.why : 'noOpening', ignore: -1, joints: [], door: t };
    }
    const ignore = lift ? lift.id : -1, spawn = world.spawn ?? null;
    let r = lift ? lift.rot : rot, c = cornerFor(cfg.blueprints[type], r, at.cx, at.cz), joints: Opening[] = [];
    const snap = snapSite(cfg, state.buildings, type, c.tx, c.tz, r,
      (tx, tz, rr) => !siteProblem(state, grid, cfg, spawn, type, tx, tz, rr, ignore), ignore);
    if (snap) { c = { tx: snap.tx, tz: snap.tz }; r = snap.rot; joints = snap.joints; }
    return { type, ...c, rot: r, why: siteProblem(state, grid, cfg, spawn, type, c.tx, c.tz, r, ignore), ignore, joints, door: null };
  };
  const have = (): Record<string, number> => available(grid, cfg, state.buildings, me()); // the pack and nearby storage
  const canPay = (type: string): boolean => state.freeBuild || !Object.keys(missing(me(), cfg, type, have())).length;

  const setOn = (v: boolean): void => {
    if (v === on) return;
    on = v;
    site = null; pick = null; selected = null; lift = null; refused = null;
    if (on) {
      thumbs ??= d.thumbs();
      zoomBefore = view.zoom.target;
      view.setZoom(d.zoom);
      d.send({ type: 'walk', player: d.me, dx: 0, dz: 0 }); // held walk keys stop
    } else view.setZoom(zoomBefore);
    d.ui.setOn(on);
  };
  const confirm = (): void => {
    const g = ghost();
    if (!g || g.why) return;
    if (lift) {
      d.send({ type: 'moveBuilding', player: d.me, id: lift.id, tx: g.tx, tz: g.tz, rot: g.rot });
      selected = lift.id; lift = null;
      return;
    }
    if (!canPay(g.type)) return;
    if (g.door) { d.send({ type: 'placeDoor', player: d.me, id: g.door.id, opening: g.door.opening.index }); site = null; return; }
    d.send({ type: 'placeAt', player: d.me, blueprint: g.type, tx: g.tx, tz: g.tz, rot: g.rot });
    site = null; pick = null;
  };
  const cancel = (): void => {
    if (lift) { lift = null; return; }
    if (pick || site || selected !== null) { pick = null; site = null; selected = null; return; }
    setOn(false);
  };
  const tapTile = (t: { tx: number; tz: number }): void => {
    if (pick && site && site.cx === t.tx && site.cz === t.tz) { confirm(); return; }
    const b = buildingAtTile(cfg, state.buildings, t.tx, t.tz);
    if (b && !pick) { selected = b.id; site = null; return; }
    selected = null;
    site = { cx: t.tx, cz: t.tz };
  };
  const ui = { toggle: () => setOn(!on), pick: (id: string) => {
    pick = pick === id ? null : id;
    selected = null;
    if (pick && !site) { // nothing tapped yet: start a few tiles in front of the explorer
      const p = me(), f = view.forward(), t = tileOf(grid, p.x + f.x * 8, p.z + f.z * 8);
      site = { cx: t.tx, cz: t.tz };
    }
  }, confirm, cancel, turn: () => { if (lift) lift.rot = (lift.rot + 1) % 4; else rot = (rot + 1) % 4; },
  takeDown: () => { // a refused take-down (the refund will not fit) keeps the piece selected and says why
    if (selected === null) return;
    const id = selected;
    d.send({ type: 'takeDown', player: d.me, id });
    refused = state.buildings.some((b) => b.id === id) ? id : null;
    selected = refused;
  } };
  sinkTarget = ui;

  // § pointer: taps pick tiles; a one-finger drag that starts on a building lifts it.
  const down = new Map<number, { x: number; y: number; t: number; on: number | null }>();
  let multi = false, dragging = false;
  surface.addEventListener('pointerdown', (e) => {
    if (!on || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const t = tileAt(e.clientX, e.clientY), b = t ? buildingAtTile(cfg, state.buildings, t.tx, t.tz) : null;
    down.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp, on: b?.id ?? null });
    multi = down.size > 1;
    if (multi && dragging) { lift = null; dragging = false; } // a second finger is the camera's
  });
  surface.addEventListener('pointermove', (e) => {
    const s = down.get(e.pointerId);
    if (!on || !s || multi) return;
    if (!dragging && s.on !== null && Math.hypot(e.clientX - s.x, e.clientY - s.y) > d.liftPx) {
      const b = state.buildings.find((q) => q.id === s.on);
      if (b) { dragging = true; selected = b.id; pick = null; site = null; lift = { id: b.id, ...centreOf(b.id)!, rot: b.rot }; }
    }
    if (dragging && lift) {
      const t = tileAt(e.clientX, e.clientY);
      if (t) { lift.cx = t.tx; lift.cz = t.tz; }
    }
  });
  const up = (e: PointerEvent): void => {
    const s = down.get(e.pointerId);
    down.delete(e.pointerId);
    if (!on || !s) return;
    if (dragging) { // a drop on a fitting spot moves it; a cancelled touch (system gesture, call) puts it back
      dragging = false;
      if (lift) { const g = ghost(); if (e.type === 'pointerup' && g && !g.why) confirm(); else lift = null; }
      return;
    }
    if (multi) { if (!down.size) multi = false; return; }
    if (e.type !== 'pointerup' || Math.hypot(e.clientX - s.x, e.clientY - s.y) > d.liftPx) return;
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
    if (k === 'b') { setOn(!on); return; }
    if (!on) return;
    if (k === 't') ui.turn();
    else if (k === 'enter') { e.preventDefault(); confirm(); }
    else if (k === 'escape') cancel();
    else if (k.startsWith('arrow')) {
      e.preventDefault();
      const f = view.forward(), fwd = k === 'arrowup' ? 1 : k === 'arrowdown' ? -1 : 0, right = k === 'arrowright' ? 1 : k === 'arrowleft' ? -1 : 0;
      const x = f.x * fwd - f.z * right, z = f.z * fwd + f.x * right;
      const dx = Math.abs(x) >= Math.abs(z) ? Math.sign(x) : 0, dz = Math.abs(z) > Math.abs(x) ? Math.sign(z) : 0;
      if (!lift && selected !== null) { const b = state.buildings.find((q) => q.id === selected); if (b) lift = { id: b.id, ...centreOf(b.id)!, rot: b.rot }; }
      const at = lift ?? site;
      if (at) { at.cx += dx; at.cz += dz; }
    }
  });

  return {
    active: () => on,
    toggle: () => setOn(!on),
    debug: () => {
      const g = ghost();
      return { site, pick, rot, selected, lifted: !!lift, ghost: g && { tx: g.tx, tz: g.tz, rot: g.rot, why: g.why,
        joints: g.joints.length, door: g.door ? g.door.opening.index : null } };
    },
    check(type, cx, cz, r = 0) {
      if (!cfg.blueprints[type]) return 'unknown';
      const c = cornerFor(cfg.blueprints[type], r, cx, cz);
      return siteProblem(state, grid, cfg, world.spawn ?? null, type, c.tx, c.tz, r);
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
      })), pick);
      if (g) {
        const ok = !g.why && (lift !== null || canPay(g.type));
        let s: { x: number; y: number };
        if (g.door || cfg.blueprints[g.type].part) {
          d.buildings.ghost(null);
          const o = g.door?.opening;
          d.buildings.doorGhost(o ? { tx: o.tx, tz: o.tz, side: o.side, ok: !g.why } : null);
          const x = grid.x0 + ((o?.tx ?? g.tx) + 0.5 + (o ? SIDES[o.side][0] * 0.5 : 0)) * grid.tile;
          s = view.toScreen(x, grid.z0 + ((o?.tz ?? g.tz) + 0.5 + (o ? SIDES[o.side][1] * 0.5 : 0)) * grid.tile);
        } else {
          d.buildings.doorGhost(null);
          d.buildings.ghost({ type: g.type, tx: g.tx, tz: g.tz, rot: g.rot, ok: !g.why, joints: g.joints });
          const f = footprint(cfg.blueprints[g.type], g.rot), pose = footprintPose(grid, g.tx, g.tz, f.w, f.d);
          s = view.toScreen(pose.x, pose.z);
        }
        d.ui.ghost({ x: s.x, y: s.y - 60 }, 'place', ok, g.why ? WHY[g.why] : ok ? '' : 'Not enough materials');
      } else {
        d.buildings.ghost(null);
        d.buildings.doorGhost(null);
        const b = selected !== null ? state.buildings.find((q) => q.id === selected) : null;
        if (b) {
          const f = footprint(cfg.blueprints[b.type], b.rot), pose = footprintPose(grid, b.tx, b.tz, f.w, f.d);
          const s = view.toScreen(pose.x, pose.z);
          d.ui.ghost({ x: s.x, y: s.y - 60 }, 'selected', true, refused === b.id && p.note === 'full' ? 'Pack full' : '');
        } else d.ui.ghost(null, 'place', false, '');
      }
      d.ui.hint(lift ? 'Drop it on a free spot' : pick && cfg.blueprints[pick]?.part ? 'Tap next to an opening, then ✓'
        : pick ? 'Tap again or ✓ to build' : selected !== null
        ? 'Drag to move, or take it down' : site ? 'Pick what to build' : 'Tap a spot, or drag a building');
      return 'Build mode';
    },
  };
}

/** The controller the build UI calls back into (set by attachBuildInput; the UI is made first). */
let sinkTarget: { toggle(): void; pick(id: string): void; confirm(): void; cancel(): void; turn(): void; takeDown(): void } | null = null;
export const buildSink = {
  toggle: () => sinkTarget?.toggle(), pick: (id: string) => sinkTarget?.pick(id), confirm: () => sinkTarget?.confirm(),
  cancel: () => sinkTarget?.cancel(), turn: () => sinkTarget?.turn(), takeDown: () => sinkTarget?.takeDown(),
};
