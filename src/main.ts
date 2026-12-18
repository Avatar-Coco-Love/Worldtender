// § main: boots the game. Title screen first; Start (the story) or Free build (its own world, decided before the
// first tick: systems/free-build.md) shows the scene and runs the sim.
import { command, createState, step, TICK_SECONDS, type Command, type GameState, type World } from './sim/state';
import { ladderAt, type MoveConfig } from './sim/path';
import { floorOf } from './sim/walk';
import { tileCentre, tileOf } from './sim/grid';
import { gatheringAt, makeNodes, type GatherConfig } from './sim/gather';
import { attachWalkInput } from './input/walk-input';
import movement from './data/movement.json';
import resources from './data/resources.json';
import blueprints from './data/blueprints.json';
import objects from './data/objects.json';
import { buildingWorkedBy, type BuildConfig } from './sim/build';
import { baseStatus } from './sim/storage';
import { makeBuildingView } from './render/building-view';
import { buildingModel } from './render/building-models';
import { renderThumbs } from './render/thumbs';
import { showBuildUi } from './ui/build-ui';
import { attachBuildInput, buildSink, type BuildInput } from './input/build-input';
import { makeObjectInput } from './input/object-input';
import { makeObjectView, type ObjectView } from './render/object-view';
import { objectModel } from './render/object-models';
import { powerOf } from './sim/power';
import { placeNodes } from './world/nodes';
import { makeNodeView, type NodeView } from './render/node-view';
import { makeNodeMarks, type NodeMarks } from './render/node-marks';
import { showPackHud } from './ui/pack-hud';
import { createScene, type SceneHandle } from './render/scene';
import { attachCameraInput } from './input/camera-input';
import { handFeel } from './render/camera-settings';
import { attachStickInput } from './input/stick-input';
import { loadWalkOption, saveWalkOption, walkOption, type WalkOptionId } from './input/stick';
import { showStick } from './ui/stick-view';
import { showWalkOptions, type WalkOptionsUi } from './ui/walk-options';
import { showViewControls } from './ui/view-controls';
import { showCameraPanel, type CameraPanel } from './ui/camera-panel';
import { showTitle } from './ui/title';
import { showModeBadge } from './ui/mode-badge';
import { showRandomBase } from './ui/random-base';
import prefabs from './data/prefabs.json';
import survival from './data/survival.json';
import { fieldRings, objectFor, type SurvivalConfig } from './sim/survival';
import { showRationButton } from './ui/ration-button';
import touch from './data/touch.json';
import { makeTapResolver } from './input/tap-resolve';
import { nearbyAction } from './sim/actions';
import { showActionButton, type ActionButton } from './ui/action-button';
import { makeFieldView, type FieldView } from './render/field-view';
import { survivalOn } from './sim/mode';
import { showMeters, type MeterStrip } from './ui/meters';
import type { PrefabRecipe } from './sim/prefab';
import { registerServiceWorker } from './pwa/register';
import { loadMap } from './world/maps';
import type { GameMap } from './world/map-load';
import { startDev, type DevHandle } from './dev/boot';
import type { WebGLRenderer } from 'three';

const VERSION = __WT_VERSION__;

// § page style: full-screen canvas, no scroll or zoom gestures. --wt-safe-* are the notch/home-bar insets
// (viewport-fit=cover lets the canvas fill behind them; every UI overlay pads by them).
const base = document.createElement('style');
base.textContent = ':root{--wt-safe-top:env(safe-area-inset-top,0px);--wt-safe-right:env(safe-area-inset-right,0px);' +
  '--wt-safe-bottom:env(safe-area-inset-bottom,0px);--wt-safe-left:env(safe-area-inset-left,0px)}' +
  'html,body{margin:0;height:100%;overflow:hidden;background:#1d2b3a;-webkit-tap-highlight-color:transparent;' +
  '-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}' +
  '#app canvas{display:block;touch-action:none}';
document.head.appendChild(base);

const app = document.getElementById('app') ?? document.body;
const map = loadMap('test');
const gather: GatherConfig = { nodes: resources.nodes, pack: resources.pack, reach: resources.reach, standOff: resources.standOff };
const state: GameState = createState(map.recipe.waterLevel, map.spawn, makeNodes(placeNodes(map), gather));
const build = { ...blueprints, objects, packCapacity: gather.pack.capacity } as unknown as BuildConfig;
const world = { grid: map.grid, move: movement.walk as MoveConfig, gather, build, spawn: map.spawn,
  prefab: prefabs as unknown as PrefabRecipe, seed: map.recipe.seed, survival: survival as SurvivalConfig } satisfies World;
const ME = 'p1'; // the local player (co-op adds more, D-048)
let followHold = (): boolean => false; // set once build mode exists: no follow behind while building
let acc = 0; // time since the last tick: render blends players between ticks by acc / TICK_SECONDS
const view = createScene(app, map, () => state.water.level, () => {
  const p = state.players[0];
  const t = Math.min(1, acc / TICK_SECONDS);
  const target = p.target && { ...p.target, y: buildView.floorAt(p.target.x, p.target.z, p.target.level ?? 0) };
  return { x: p.prevX + (p.x - p.prevX) * t, z: p.prevZ + (p.z - p.prevZ) * t, heading: p.heading, moving: p.moving, target,
    steering: p.dir.x !== 0 || p.dir.z !== 0, hold: followHold(), // follow behind me (D-121)
    indoors: p.inBase >= 0 }; // auto-zoom indoors (Build 54): inside a finished piece
});
view.renderer.domElement.style.visibility = 'hidden';
// § resource nodes (M3 step 1): drawn once per kind; the sim's amounts drive their size each frame.
const nodeView = makeNodeView(map.grid, map.recipe.seed, () => state.nodes, null);
view.scene.add(nodeView.group);
const nodeMarks = makeNodeMarks(map.grid, () => state.nodes, (t) => gather.nodes[t]?.regrowSeconds ?? 0); // B-018, B-019
view.scene.add(nodeMarks.mesh);
const labels: Record<string, string> = { ...Object.fromEntries(Object.entries(resources.nodes).map(([k, v]) => [k, v.label])), ration: 'Ration' };
// § buildings (M3 steps 2–4): placed ones, the ghost and the build-mode grid; the explorer stands on their floors
// and scenery props under them are hidden (B-020).
const buildView = makeBuildingView(map.grid, build.blueprints, blueprints.gridRadius,
  { seconds: blueprints.fadeSeconds, wall: blueprints.wallFade }, blueprints.powerReach, build.slopes);
view.scene.add(buildView.group);
// § fields (M4 step 1b): faint rings round each beacon and powered link, in build mode and while the charge is low.
const fieldView = makeFieldView(map.grid);
view.scene.add(fieldView.group);
// § floors (M3 step 5b): the explorer stands on its own floor; on the ladder it rises (or drops) with the climb.
view.setFloor((x, z) => {
  const p = state.players[0], here = buildView.floorAt(x, z, p.level);
  if (!p.climb || here === null) return here;
  const there = buildView.floorAt(x, z, p.climb.to) ?? here;
  const t = Math.min(1, p.climb.t + acc / (world.move.climbSeconds ?? 1)); // blended between ticks
  return here + (there - here) * t;
});
let coverKey = '';
const buildLabels = Object.fromEntries(Object.entries(blueprints.blueprints).map(([k, v]) => [k, v.label]));

// § debug handle: tests and dev tools read the game through this.
declare global {
  interface Window {
    __wt: {
      version: string; state: GameState; map: GameMap; renderer: WebGLRenderer; view: SceneHandle; dev: DevHandle;
      /** The drawn resource nodes (`counts()`, `pick()`) and the gathering numbers the sim runs on. */
      nodes: NodeView; gather: GatherConfig;
      /** The glow and regrow ring under each node (B-018, B-019). */
      nodeMarks: NodeMarks;
      /** Building (M3 step 2): the numbers, the drawn buildings and the build-mode controller. */
      build: BuildConfig; buildings: ReturnType<typeof makeBuildingView>; buildMode: BuildInput;
      /** Objects in rooms (Build 56): the drawn ones and build mode's Inside controller. */
      objects: ObjectView; objectMode: ReturnType<typeof makeObjectInput>;
      /** Send a sim command (bots and tests): e.g. { type: 'moveTo', player: 'p1', x, z }. */
      command(cmd: Command): void;
      /** The survival numbers (data/survival.json) and the meter strip (M4, Build 38). */
      survival: SurvivalConfig; meters: MeterStrip;
      /** The field rings and the beacon lights' pulse (M4, Build 39). */
      fields: FieldView;
      /** The walking numbers (smokes scale walk timings by the real speed, Build 41). */
      move: MoveConfig;
      /** The walk options (Build 43): the current pick, `set(id)` as the sheet does, and the sheet itself. */
      walk?: { pick(): WalkOptionId; set(id: WalkOptionId): void; ui: WalkOptionsUi };
      /** What the last tap or click sent (B-033: smokes check the tap's decision, not only the route it got). */
      lastTap?: { type: 'moveTo' | 'gatherAt'; x?: number; z?: number; level?: number; node?: number; tick: number };
      /** The action button (Build 49): `kind()` is what it shows now (null: hidden), `el` the button. */
      action?: ActionButton;
    };
  }
}
const send = (cmd: Command): void => command(state, world, cmd);
// § dev tools: log and frame times from the start; the panel itself loads only in dev mode (systems/devtools.md).
const dev = startDev({
  game: { state, map, move: world.move, send },
  version: VERSION, parent: app, view,
  snapshot: () => `tick ${state.tick} · ${state.running ? 'playing' : 'title'} · zoom ${view.zoom.zoom.toFixed(2)} · spin ${Math.round(view.orbit.azimuth * 57.3)}° · ${view.quality}`,
});
// view.zoom.zoom / .target (0 overview … 1 close), view.orbit (spin, tilt), view.quality, view.setZoom(),
// view.spinBy(), view.tiltBy(), view.resetView(), view.setQuality(), view.preset(id), view.follow, view.setFollow(),
// view.cameraSettings, view.setCameraSettings(patch), view.indoor (auto-zoom indoors).
// dev: open(), close(), flags, log, perf (see src/dev/boot.ts). map: the baked map (map.grid is the sim grid).
let shown = false;
const buildUi = showBuildUi(app, buildSink);
buildUi.button.hidden = true;
const objectView = makeObjectView(build, buildView); // objects in rooms (Build 56)
const objectInput = makeObjectInput({ state, world, me: ME, send, view, floorAt: buildView.floorAt, objects: objectView, ui: buildUi,
  labels: Object.fromEntries(Object.entries(objects.kinds).map(([k, v]) => [k, v.label])), resources: labels });
const buildMode = attachBuildInput(view.renderer.domElement, {
  state, world, me: 'p1', send, view, buildings: buildView, ui: buildUi, labels: buildLabels, resources: labels, objects: objectInput,
  thumbs: () => renderThumbs(view.renderer, Object.fromEntries([...Object.keys(build.blueprints).map((k) => [k, buildingModel(k)]),
    ...Object.keys(objects.kinds).map((k) => [k, objectModel(k)])])),
  zoom: blueprints.buildZoom, liftPx: blueprints.liftPx, twistDeg: blueprints.twistDeg,
}, () => shown);
followHold = () => buildMode.active();
const hud = showPackHud(app, labels);
hud.el.hidden = true;
const meters = showMeters(app, hud.el); // the survival strip, top left (story world only); its note avoids the pack strip
window.__wt = { version: VERSION, state, map, renderer: view.renderer, view, dev, nodes: nodeView, nodeMarks, gather, command: send,
  build, buildings: buildView, buildMode, objects: objectView, objectMode: objectInput, survival: world.survival, meters, fields: fieldView, move: world.move };

// § walk stick (Build 43, D-108): the walk options pick the stick's half (or none) and whether a tap walks.
let walkPick = loadWalkOption();
const walking = (): boolean => shown && !buildMode.active();
const stick = attachStickInput(view.renderer.domElement, view.walkForward,
  { walk: (dx, dz) => send({ type: 'walk', player: ME, dx, dz }) }, showStick(app), () => walkOption(walkPick).stick, walking);
const turnView = attachCameraInput(view.renderer.domElement, view, () => shown,
  { grabs: buildMode.grabs, twisting: buildMode.twisting, stick, feel: () => handFeel(view.cameraSettings) });
// § forgiving taps (Build 49, D-118): a tap near the ladder, a doorway or a node snaps to it; a tap on a base's wall or
// roof from outside walks inside (B-040).
const taps = makeTapResolver({ state, world, view, nodes: nodeView, floorAt: buildView.floorAt, touch, pickPx: resources.pickPx });
/** Where a tap walks to (M3 step 5b): a shown upper floor first, then a base's wall or roof from outside (inside it),
 * else the ground (inside a room: its floor's plane). A tap on the ladder on the explorer's own floor climbs it. */
const tapPoint = (cx: number, cy: number): { x: number; z: number; level: number } | null => {
  const up = buildView.upperHit((y) => view.groundPoint(cx, cy, y));
  let g = up ? { ...up, level: 1 } : null;
  const room = g ? null : taps.roomPoint(cx, cy);
  if (room) return { ...room, level: 0 };
  if (!g) { // inside a room: its floor plane first, so a tap by the far wall does not fall through to the ground beyond (B-043)
    const me = state.players[0], mine = floorOf(me) ? null : buildView.floorAt(me.x, me.z);
    const plane = mine != null ? view.groundPoint(cx, cy, mine) : null;
    if (plane && buildView.floorAt(plane.x, plane.z) != null) g = { ...plane, level: 0 };
  }
  if (!g) {
    const ground = view.groundPoint(cx, cy), room = ground && buildView.floorAt(ground.x, ground.z);
    const onFloor = room != null ? view.groundPoint(cx, cy, room) : null;
    g = onFloor ?? ground ? { ...(onFloor ?? ground)!, level: 0 } : null;
  }
  if (!g) return null;
  const t = tileOf(map.grid, g.x, g.z);
  return ladderAt(map.grid, t.tx, t.tz) && g.level === floorOf(state.players[0]) ? { ...tileCentre(map.grid, t.tx, t.tz), level: 1 - g.level } : g;
};
const refreshWalk = attachWalkInput(view.renderer.domElement, {
  groundPoint: tapPoint, forward: view.walkForward, snap: taps.snap,
  // a shown upper floor in front wins over a node hidden behind the building (M3 step 5b)
  pickNode: (x, y) => buildView.upperHit((h) => view.groundPoint(x, y, h)) ? null
    : nodeView.pick(view.camera, view.renderer.domElement, x, y, taps.nodePx(x, y)), // B-042
  tapWalks: () => walkOption(walkPick).tap,
}, {
  moveTo: (x, z, level) => { window.__wt.lastTap = { type: 'moveTo', x, z, level: level ?? 0, tick: state.tick };
    send({ type: 'moveTo', player: ME, x, z, ...(level ? { level } : {}) }); },
  walk: (dx, dz) => send({ type: 'walk', player: ME, dx, dz }),
  gather: (node) => { window.__wt.lastTap = { type: 'gatherAt', node, tick: state.tick };
    send({ type: 'gatherAt', player: ME, node, view: view.forward() }); }, // stand beside it (B-017)
}, walking);
// § camera settings panel (Build 54): from the View card's Settings button or key C; edits view.cameraSettings.
let cameraPanel: CameraPanel | null = null;
const controls = showViewControls(app, view, () => cameraPanel?.open());
cameraPanel = showCameraPanel(app, view, () => shown, () => (controls.querySelector('.wt-reset') as HTMLElement | null)?.focus());
controls.hidden = true;
const pickWalk = (id: WalkOptionId): void => { walkPick = id; saveWalkOption(id); };
window.__wt.walk = { pick: () => walkPick, set: pickWalk, ui: showWalkOptions(app, controls, () => walkPick, pickWalk) };
const badge = showModeBadge(app);
// § Random base (Build 37): free world only, outside build mode (the sim refuses it in the story world too)
const canRandom = (): boolean => shown && state.mode === 'free' && !buildMode.active();
const randomBtn = showRandomBase(app, () => send({ type: 'randomBase', player: ME }), canRandom);
// § ration (Build 48): story world, by a food store (Build 56), outside build mode (the sim checks the rest)
const canRation = (): boolean => shown && survivalOn(state) && !buildMode.active() && !!objectFor(state, world, state.players[0], 'food');
const rationCost = Object.entries(survival.food.rationCost).map(([k, n]) => `${n} ${(labels[k] ?? k).toLowerCase()}`).join(' + ');
const rationBtn = showRationButton(app, rationCost, () => send({ type: 'makeRation', player: ME }), canRation);
// § action button (Build 49, D-118): Climb / Climb down / Enter / Exit for what the explorer stands next to
const action = (): ReturnType<typeof nearbyAction> =>
  shown && !buildMode.active() ? nearbyAction(state, world, state.players[0], touch.actionReach) : null;
const actionBtn: ActionButton = showActionButton(app, () => {
  const a = action();
  if (!a) return;
  window.__wt.lastTap = { type: 'moveTo', x: a.x, z: a.z, level: a.level, tick: state.tick };
  send({ type: 'moveTo', player: ME, x: a.x, z: a.z, ...(a.level ? { level: a.level } : {}) });
});
window.__wt.action = actionBtn;
showTitle(app, VERSION, (mode) => {
  if (mode === 'free') send({ type: 'startFree', player: ME }); // before the first tick: refused after it
  if (state.mode === 'free') badge.show();
  view.renderer.domElement.style.visibility = 'visible';
  controls.hidden = false;
  hud.el.hidden = false;
  meters.setHidden(!survivalOn(state)); // free build: no meters (systems/survival.md)
  buildUi.button.hidden = false;
  shown = true;
  state.running = true;
  dev.note('info', state.mode === 'free' ? 'Free build started' : 'Game started');
});

// § loop: fixed-step sim, render every frame (the water moves). Long gaps (hidden tab) are capped, not replayed.
let last = performance.now();
function frame(now: number): void {
  const gap = now - last;
  const dt = Math.min(0.25, gap / 1000);
  acc += dt;
  last = now;
  const t0 = performance.now();
  while (acc >= TICK_SECONDS) { step(state, world); acc -= TICK_SECONDS; }
  const t1 = performance.now();
  if (shown) {
    turnView(dt); // Q/E/R/F held
    refreshWalk(); // a held WASD direction follows the spun camera
    stick.refresh(); // so does a held stick
    const me = state.players[0], at = gatheringAt(me, state.nodes), site = buildingWorkedBy(me, map.grid, build, state.buildings);
    nodeView.update(dt, at?.id ?? null);
    nodeMarks.update(view.zoom.zoom);
    buildView.sync(state.buildings);
    objectView.sync(state.buildings, powerOf(build, state.buildings, map.grid.tile).powered);
    const feet = view.explorer();
    buildView.frame(dt, { x: feet.x, z: feet.z, level: floorOf(me) }, view.forward());
    const fp = buildView.footprints(), key = fp.join(';');
    if (key !== coverKey) { coverKey = key; view.coverProps(fp); }
    const mode = buildMode.frame();
    const low = survivalOn(state) && (me.suit ?? survival.max) <= survival.lowAt, rings = buildMode.active() || low;
    fieldView.sync(rings ? fieldRings(state, world) : [], rings);
    fieldView.frame(dt);
    randomBtn.hidden = !canRandom();
    rationBtn.hidden = !canRation();
    actionBtn.show(action()?.kind ?? null);
    hud.update({ pack: me.pack, capacity: gather.pack.capacity, note: me.note, mode, stored: me.stored, placed: me.placed, seq: state.prefabs, time: state.time,
      base: baseStatus(map.grid, build, state.buildings, me),
      working: at && me.gather ? { kind: at.type, progress: me.gather.progress / gather.nodes[at.type].gatherSeconds }
        : site ? { kind: site.type, progress: site.built, label: `Building ${(buildLabels[site.type] ?? site.type).toLowerCase()}` } : null });
    meters.update({ suit: me.suit ?? survival.max, water: me.water ?? survival.max, food: me.food ?? survival.max, max: survival.max, lowAt: survival.lowAt, time: state.time });
    view.frame(dt); // nothing to draw behind the title: saves battery
  }
  dev.perf.record(gap, t1 - t0, performance.now() - t1, now / 1000);
  requestAnimationFrame(frame);
}
window.addEventListener('resize', view.resize);
// § hidden page: frames stop while hidden; on show, restart the clock so the gap is not simulated at all. The
// part-tick in `acc` is kept, so the explorer's blended position does not jump back (systems/map.md step 2).
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) last = performance.now();
});
requestAnimationFrame(frame);

// § offline: the service worker caches the app shell (silent where it cannot run, e.g. the playtest Artifact).
window.addEventListener('load', registerServiceWorker);
