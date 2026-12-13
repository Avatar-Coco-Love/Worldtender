// § main: boots the game. Title screen first; Start shows the scene and runs the sim.
import { createState, step, TICK_SECONDS, type GameState } from './sim/state';
import { createScene, type SceneHandle } from './render/scene';
import { attachZoomInput } from './input/zoom-input';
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
const state: GameState = createState(map.recipe.waterLevel);
const view = createScene(app, map, () => state.water.level);
view.renderer.domElement.style.visibility = 'hidden';

// § debug handle: tests and dev tools read the game through this.
declare global {
  interface Window {
    __wt: { version: string; state: GameState; map: GameMap; renderer: WebGLRenderer; view: SceneHandle; dev: DevHandle };
  }
}
// § dev tools: log and frame times from the start; the panel itself loads only in dev mode (systems/devtools.md).
const dev = startDev({
  version: VERSION, parent: app, view,
  snapshot: () => `tick ${state.tick} · ${state.running ? 'playing' : 'title'} · zoom ${view.zoom.zoom.toFixed(2)} · ${view.quality}`,
});
// view.zoom.zoom / .target (0 overview … 1 close), view.quality, view.setZoom(), view.setQuality().
// dev: open(), close(), flags, log, perf (see src/dev/boot.ts). map: the baked map (map.grid is the sim grid).
window.__wt = { version: VERSION, state, map, renderer: view.renderer, view, dev };

let shown = false;
attachZoomInput(view.renderer.domElement, view, () => shown);
const controls = showViewControls(app, view);
controls.hidden = true;
showTitle(app, VERSION, () => {
  view.renderer.domElement.style.visibility = 'visible';
  controls.hidden = false;
  shown = true;
  state.running = true;
  dev.note('info', 'Game started');
});

// § loop: fixed-step sim, render every frame (the water moves). Long gaps (hidden tab) are capped, not replayed.
let last = performance.now();
let acc = 0;
function frame(now: number): void {
  const gap = now - last;
  const dt = Math.min(0.25, gap / 1000);
  acc += dt;
  last = now;
  const t0 = performance.now();
  while (acc >= TICK_SECONDS) { step(state); acc -= TICK_SECONDS; }
  const t1 = performance.now();
  if (shown) view.frame(dt); // nothing to draw behind the title: saves battery
  dev.perf.record(gap, t1 - t0, performance.now() - t1, now / 1000);
  requestAnimationFrame(frame);
}
window.addEventListener('resize', view.resize);
// § hidden page: frames stop while hidden; on show, restart the clock so the gap is not simulated at all.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { last = performance.now(); acc = 0; }
});
requestAnimationFrame(frame);

// § offline: the service worker caches the app shell (silent where it cannot run, e.g. the playtest Artifact).
window.addEventListener('load', registerServiceWorker);
