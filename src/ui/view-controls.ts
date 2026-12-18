// § view controls: on-screen zoom in / zoom out, the View button and the quality switch, bottom right, clear of the
// home bar. Touch targets 48 px (≥ 44 px rule). Hidden until the game starts. The View button's needle turns with
// the spin (upright = the default view), so it also shows how far the view is turned; a tap opens a small card
// beside it with the view presets, the Follow switch (D-121) and Settings (the camera panel, Build 54). Keys: 1 Overview,
// 2 Close, 3 Top-down, V follow, C settings (ui/camera-panel.ts).
import { CAMERA } from '../render/camera-rig';
import { PRESET_IDS, PRESET_LABELS, type PresetId } from '../render/camera-presets';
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
.wt-view button:focus-visible, .wt-view-card button:focus-visible { outline: 3px solid #f3ead8; outline-offset: 2px; }
.wt-view button.wt-reset[aria-expanded="true"] { border-color: #e0b072; }
.wt-view-card { position: fixed; z-index: 6; display: grid; grid-template-columns: repeat(2, 96px); gap: 8px; padding: 8px;
  border-radius: 16px; background: rgba(15,26,36,.86); border: 1px solid rgba(255,255,255,.2);
  -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
.wt-view-card[hidden] { display: none; }
.wt-view-card button { min-height: 48px; padding: 4px 6px; border-radius: 12px; border: 1px solid rgba(255,255,255,.22);
  background: rgba(255,255,255,.06); color: #f3ead8; font: 600 14px/1.15 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  cursor: pointer; touch-action: manipulation; }
.wt-view-card button small { display: block; font-weight: 400; font-size: 12px; opacity: .8; }
@media (hover: none) and (pointer: coarse) { .wt-view-card .k { display: none; } }
.wt-view-card button.wt-set { grid-column: 1 / -1; }
.wt-view-card button[aria-checked="true"] { border-color: #e0b072; background: rgba(224,176,114,.2); }
`;

export interface ViewTarget {
  zoomBy(delta: number): void; resetView(): void; orbit: { azimuth: number; tilt: number };
  quality: Quality; setQuality(q: Quality): void;
  preset(id: PresetId): void; cameraSettings: { follow: boolean }; setFollow(on: boolean): void;
}

/** Keys for the presets (Home also goes to Overview, camera-input.ts) and the Follow switch. */
const PRESET_KEYS: Record<string, PresetId> = { 1: 'overview', 2: 'close', 3: 'top' };
const FOLLOW_KEY = 'v';

/** A compass needle: the light half points "ahead" in the default view. Drawn in code (no image files). */
const NEEDLE = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="10.5" fill="none" stroke="currentColor" ' +
  'stroke-opacity=".45" stroke-width="1.5"/><path d="M0-9 4 0H-4Z" fill="#f3ead8"/><path d="M0 9 4 0H-4Z" fill="#c8794a"/></svg>';

/** `onSettings`: the card's Settings button opens the camera settings panel. */
export function showViewControls(parent: HTMLElement, target: ViewTarget, onSettings?: () => void): HTMLElement {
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
  const reset = button('View: presets and follow', '', () => (card.hidden ? open() : close()));
  reset.classList.add('wt-reset');
  reset.setAttribute('aria-expanded', 'false');
  reset.setAttribute('aria-haspopup', 'true');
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

  // § the View card (D-121): beside the View button, its bottom level with the button's; closes on a pick, a tap
  // elsewhere, Escape or the button again. 2 × 2 grid of 48 px buttons: fits a 320 px phone and a phone on its side.
  const card = document.createElement('div');
  card.className = 'wt-view-card';
  card.hidden = true;
  card.setAttribute('role', 'group');
  card.setAttribute('aria-label', 'View');
  for (const id of PRESET_IDS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.preset = id;
    b.innerHTML = `${PRESET_LABELS[id]}<small class="k">key ${Object.keys(PRESET_KEYS).find((k) => PRESET_KEYS[k] === id)}</small>`;
    b.setAttribute('aria-label', `${PRESET_LABELS[id]} view`);
    b.addEventListener('click', () => { target.preset(id); close(); });
    card.appendChild(b);
  }
  const follow = document.createElement('button');
  follow.type = 'button';
  follow.setAttribute('role', 'switch');
  follow.setAttribute('aria-label', 'Follow behind me');
  const mark = (): void => {
    const on = target.cameraSettings.follow;
    follow.setAttribute('aria-checked', String(on));
    follow.innerHTML = `Follow me<small>${on ? 'on' : 'off'}<span class="k"> · key V</span></small>`;
  };
  mark();
  follow.addEventListener('click', () => { target.setFollow(!target.cameraSettings.follow); mark(); });
  card.appendChild(follow);
  if (onSettings) {
    const set = document.createElement('button');
    set.type = 'button';
    set.className = 'wt-set';
    set.setAttribute('aria-label', 'Camera settings');
    set.innerHTML = 'Settings<small class="k">key C</small>';
    set.addEventListener('click', () => { close(); onSettings(); });
    card.appendChild(set);
  }
  parent.appendChild(card);
  function open(): void {
    const r = reset.getBoundingClientRect();
    card.style.right = `${Math.max(8, window.innerWidth - r.left + 8)}px`;
    card.style.bottom = `${Math.max(8, window.innerHeight - r.bottom)}px`;
    mark();
    card.hidden = false;
    reset.setAttribute('aria-expanded', 'true');
  }
  function close(): void {
    if (card.hidden) return;
    card.hidden = true;
    reset.setAttribute('aria-expanded', 'false');
  }
  document.addEventListener('pointerdown', (e) => {
    const t = e.target as Node | null;
    if (!card.hidden && t && !card.contains(t) && !reset.contains(t)) close();
  }, true);
  window.addEventListener('keydown', (e) => {
    if (root.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target as HTMLElement | null;
    if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === 'escape' && !card.hidden) { close(); reset.focus(); return; }
    if (e.repeat) return;
    if (k in PRESET_KEYS) { target.preset(PRESET_KEYS[k]); close(); }
    else if (k === FOLLOW_KEY) { target.setFollow(!target.cameraSettings.follow); mark(); }
  });
  return root;
}
