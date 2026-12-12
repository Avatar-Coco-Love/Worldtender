// § main: boots the game. Title screen first; Start shows the scene and runs the sim.
import { createState, step, TICK_SECONDS, type GameState } from './sim/state';
import { createScene } from './render/scene';
import { showTitle } from './ui/title';
import { registerServiceWorker } from './pwa/register';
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
const state: GameState = createState();
const view = createScene(app);
view.renderer.domElement.style.visibility = 'hidden';

// § debug handle: tests and dev tools read the game through this.
declare global {
  interface Window { __wt: { version: string; state: GameState; renderer: WebGLRenderer } }
}
window.__wt = { version: VERSION, state, renderer: view.renderer };

let shown = false;
showTitle(app, VERSION, () => {
  view.renderer.domElement.style.visibility = 'visible';
  shown = true;
  state.running = true;
});

// § loop: fixed-step sim, render every frame. Long gaps (hidden tab) are capped, not replayed.
let last = performance.now();
let acc = 0;
function frame(now: number): void {
  acc += Math.min(0.25, (now - last) / 1000);
  last = now;
  while (acc >= TICK_SECONDS) { step(state); acc -= TICK_SECONDS; }
  if (shown) view.render(); // nothing to draw behind the title: saves battery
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
