// § main: boots the game. Title screen first; Start shows the scene and runs the sim.
import { command, createState, step, TICK_SECONDS, type Command, type GameState, type World } from './sim/state';
import type { MoveConfig } from './sim/path';
import { gatheringAt, makeNodes, type GatherConfig } from './sim/gather';
import { attachWalkInput } from './input/walk-input';
import movement from './data/movement.json';
import resources from './data/resources.json';
import blueprints from './data/blueprints.json';
import { buildingWorkedBy, type BuildConfig } from './sim/build';
import { baseStatus } from './sim/storage';
import { makeBuildingView } from './render/building-view';
import { buildingModel } from './render/building-models';
import { renderThumbs } from './render/thumbs';
import { showBuildUi } from './ui/build-ui';
import { attachBuildInput, buildSink, type BuildInput } from './input/build-input';
import { placeNodes } from './world/nodes';
import { makeNodeView, type NodeView } from './render/node-view';
import { makeNodeMarks, type NodeMarks } from './render/node-marks';
import { showPackHud } from './ui/pack-hud';
import { createScene, type SceneHandle } from './render/scene';
import { attachCameraInput } from './input/camera-input';
import { showViewControls } from './ui/view-controls';
import { showTitle } from './ui/title';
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
const build = { ...blueprints, packCapacity: gather.pack.capacity } as unknown as BuildConfig;
const world = { grid: map.grid, move: movement.walk as MoveConfig, gather, build, spawn: map.spawn } satisfies World;
const ME = 'p1'; // the local player (co-op adds more, D-048)
let acc = 0; // time since the last tick: render blends players between ticks by acc / TICK_SECONDS
const view = createScene(app, map, () => state.water.level, () => {
  const p = state.players[0];
  const t = Math.min(1, acc / TICK_SECONDS);
  return { x: p.prevX + (p.x - p.prevX) * t, z: p.prevZ + (p.z - p.prevZ) * t, heading: p.heading, moving: p.moving, target: p.target };
});
view.renderer.domElement.style.visibility = 'hidden';
// § resource nodes (M3 step 1): drawn once per kind; the sim's amounts drive their size each frame.
const nodeView = makeNodeView(map.grid, map.recipe.seed, () => state.nodes, null);
view.scene.add(nodeView.group);
const nodeMarks = makeNodeMarks(map.grid, () => state.nodes, (t) => gather.nodes[t]?.regrowSeconds ?? 0); // B-018, B-019
view.scene.add(nodeMarks.mesh);
const labels = Object.fromEntries(Object.entries(resources.nodes).map(([k, v]) => [k, v.label]));
// § buildings (M3 steps 2–4): placed ones, the ghost and the build-mode grid; the explorer stands on their floors
// and scenery props under them are hidden (B-020).
const buildView = makeBuildingView(map.grid, build.blueprints, blueprints.gridRadius,
  { seconds: blueprints.fadeSeconds, wall: blueprints.wallFade }, blueprints.powerReach);
view.scene.add(buildView.group);
view.setFloor(buildView.floorAt);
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
      /** Send a sim command (bots and tests): e.g. { type: 'moveTo', player: 'p1', x, z }. */
      command(cmd: Command): void;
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
// view.spinBy(), view.tiltBy(), view.resetView(), view.setQuality().
// dev: open(), close(), flags, log, perf (see src/dev/boot.ts). map: the baked map (map.grid is the sim grid).
let shown = false;
const buildUi = showBuildUi(app, buildSink);
buildUi.button.hidden = true;
const buildMode = attachBuildInput(view.renderer.domElement, {
  state, world, me: 'p1', send, view, buildings: buildView, ui: buildUi, labels: buildLabels, resources: labels,
  thumbs: () => renderThumbs(view.renderer, Object.fromEntries(Object.keys(build.blueprints).map((k) => [k, buildingModel(k)]))),
  zoom: blueprints.buildZoom, liftPx: blueprints.liftPx,
}, () => shown);
window.__wt = { version: VERSION, state, map, renderer: view.renderer, view, dev, nodes: nodeView, nodeMarks, gather, command: send,
  build, buildings: buildView, buildMode };

const turnView = attachCameraInput(view.renderer.domElement, view, () => shown);
const refreshWalk = attachWalkInput(view.renderer.domElement, {
  groundPoint: view.groundPoint, forward: view.forward,
  pickNode: (x, y) => nodeView.pick(view.camera, view.renderer.domElement, x, y, resources.pickPx),
}, {
  moveTo: (x, z) => send({ type: 'moveTo', player: ME, x, z }),
  walk: (dx, dz) => send({ type: 'walk', player: ME, dx, dz }),
  gather: (node) => send({ type: 'gatherAt', player: ME, node, view: view.forward() }), // stand beside it (B-017)
}, () => shown && !buildMode.active());
const controls = showViewControls(app, view);
controls.hidden = true;
const hud = showPackHud(app, labels);
hud.el.hidden = true;
showTitle(app, VERSION, () => {
  view.renderer.domElement.style.visibility = 'visible';
  controls.hidden = false;
  hud.el.hidden = false;
  buildUi.button.hidden = false;
  shown = true;
  state.running = true;
  dev.note('info', 'Game started');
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
    const me = state.players[0], at = gatheringAt(me, state.nodes), site = buildingWorkedBy(me, map.grid, build, state.buildings);
    nodeView.update(dt, at?.id ?? null);
    nodeMarks.update(view.zoom.zoom);
    buildView.sync(state.buildings);
    const feet = view.explorer();
    buildView.frame(dt, { x: feet.x, z: feet.z }, view.forward());
    const fp = buildView.footprints(), key = fp.join(';');
    if (key !== coverKey) { coverKey = key; view.coverProps(fp); }
    const mode = buildMode.frame();
    hud.update({ pack: me.pack, capacity: gather.pack.capacity, note: me.note, mode, stored: me.stored,
      base: baseStatus(map.grid, build, state.buildings, me),
      working: at && me.gather ? { kind: at.type, progress: me.gather.progress / gather.nodes[at.type].gatherSeconds }
        : site ? { kind: site.type, progress: site.built, label: `Building ${(buildLabels[site.type] ?? site.type).toLowerCase()}` } : null });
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
