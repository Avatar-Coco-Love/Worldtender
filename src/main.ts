// § main: boots the game. Title screen first; Start shows the scene and runs the sim.
import { createState, step, TICK_SECONDS, type GameState } from './sim/state';
import { createScene } from './render/scene';
import { showTitle } from './ui/title';
import type { WebGLRenderer } from 'three';

const VERSION = __WT_VERSION__;

// § page style: full-screen canvas, no scroll or zoom gestures.
const base = document.createElement('style');
base.textContent = 'html,body{margin:0;height:100%;overflow:hidden;background:#1d2b3a}' +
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

showTitle(app, VERSION, () => {
  view.renderer.domElement.style.visibility = 'visible';
  state.running = true;
});

// § loop: fixed-step sim, render every frame. Long gaps (hidden tab) are capped, not replayed.
let last = performance.now();
let acc = 0;
function frame(now: number): void {
  acc += Math.min(0.25, (now - last) / 1000);
  last = now;
  while (acc >= TICK_SECONDS) { step(state); acc -= TICK_SECONDS; }
  view.render();
  requestAnimationFrame(frame);
}
window.addEventListener('resize', view.resize);
requestAnimationFrame(frame);
