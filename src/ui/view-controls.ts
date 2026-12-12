// § view controls: on-screen zoom in / zoom out and the quality switch, bottom right, clear of the home bar.
// Touch targets 48 px (≥ 44 px rule). Hidden until the game starts.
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
.wt-view button:focus-visible { outline: 3px solid #f3ead8; outline-offset: 2px; }
`;

export interface ViewTarget { zoomBy(delta: number): void; quality: Quality; setQuality(q: Quality): void }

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
