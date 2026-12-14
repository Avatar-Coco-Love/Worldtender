// § view controls: on-screen zoom in / zoom out, reset view and the quality switch, bottom right, clear of the
// home bar. Touch targets 48 px (≥ 44 px rule). Hidden until the game starts. The reset button's needle turns with
// the spin (upright = the default view), so it also shows how far the view is turned.
import { CAMERA } from '../render/camera-rig';
import type { Quality } from '../render/quality';

const CSS = `
.wt-view { position: fixed; right: max(12px, var(--wt-safe-right)); bottom: max(16px, var(--wt-safe-bottom));
  display: flex; flex-direction: column; gap: 10px; z-index: 5; }
.wt-view button { width: 48px; height: 48px; padding: 0; border: 1px solid rgba(255,255,255,.25); border-radius: 24px;
  background: rgba(15,26,36,.62); color: #f3ead8; font: 600 24px/1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  cursor: pointer; touch-action: manipulation; -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
.wt-view[hidden] { display: none; }
.wt-view button.wt-q { font-size: 13px; letter-spacing: .02em; }
.wt-view button.wt-reset svg { width: 26px; height: 26px; display: block; margin: auto; }
.wt-view button:focus-visible { outline: 3px solid #f3ead8; outline-offset: 2px; }
`;

export interface ViewTarget {
  zoomBy(delta: number): void; resetView(): void; orbit: { azimuth: number; tilt: number };
  quality: Quality; setQuality(q: Quality): void;
}

/** A compass needle: the light half points "ahead" in the default view. Drawn in code (no image files). */
const NEEDLE = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="10.5" fill="none" stroke="currentColor" ' +
  'stroke-opacity=".45" stroke-width="1.5"/><path d="M0-9 4 0H-4Z" fill="#f3ead8"/><path d="M0 9 4 0H-4Z" fill="#c8794a"/></svg>';

export function showViewControls(parent: HTMLElement, target: ViewTarget): HTMLElement {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const root = document.createElement('div');
  root.className = 'wt-view';
  const button = (label: string, text: string, onClick: () => void): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.textContent = text;
    b.addEventListener('click', onClick);
    root.appendChild(b);
    return b;
  };
  button('Zoom in', '+', () => target.zoomBy(CAMERA.step));
  button('Zoom out', '−', () => target.zoomBy(-CAMERA.step));
  const reset = button('Reset view', '', () => target.resetView());
  reset.classList.add('wt-reset');
  reset.innerHTML = NEEDLE;
  const needle = reset.firstElementChild as SVGElement;
  let shownTurn = NaN;
  const turn = (): void => {
    const deg = Math.round(((target.orbit.azimuth - CAMERA.azimuth) * 180) / Math.PI);
    if (deg !== shownTurn && !root.hidden) { shownTurn = deg; needle.style.transform = `rotate(${deg}deg)`; }
    requestAnimationFrame(turn);
  };
  requestAnimationFrame(turn);
  const q = button('', '', () => target.setQuality(target.quality === 'high' ? 'low' : 'high'));
  q.classList.add('wt-q');
  const label = (): void => {
    q.textContent = target.quality === 'high' ? 'HQ' : 'LQ';
    q.setAttribute('aria-label', `Quality: ${target.quality} (tap to switch)`);
  };
  label();
  window.addEventListener('wt:quality', label); // also switched from the dev panel
  parent.appendChild(root);
  return root;
}
