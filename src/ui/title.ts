// § title: the bare title screen, an HTML/CSS overlay. Name, version, Start (the story) and Free build below it
// (systems/free-build.md, D-090). Keys: Enter starts (Start has the first focus), F opens free build.
import { isFramed } from './framed';

const CSS = `
.wt-title { position: fixed; inset: 0; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 16px; box-sizing: border-box;
  padding: max(24px, var(--wt-safe-top)) max(24px, var(--wt-safe-right))
    max(24px, var(--wt-safe-bottom)) max(24px, var(--wt-safe-left));
  background: linear-gradient(#1d2b3a, #34506a); color: #f3ead8; text-align: center;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; z-index: 10; }
.wt-title h1 { margin: 0; font-size: clamp(36px, 11vw, 64px); font-weight: 700; letter-spacing: 0.02em; }
.wt-title .wt-version { margin: 0; padding: 14px 18px; font-size: 14px; opacity: 0.75; cursor: pointer;
  touch-action: manipulation; } /* 5 taps: dev tools (src/dev/boot.ts) */
.wt-title .wt-version[data-hint]:not([data-hint=""])::after { content: " · " attr(data-hint); }
.wt-title .wt-modes { display: flex; flex-direction: column; gap: 12px; margin-top: 24px; }
.wt-title button { min-width: 200px; min-height: 52px; padding: 0 28px; border: 2px solid #e9b44c;
  border-radius: 12px; background: #e9b44c; color: #1d2b3a; font: inherit; font-size: 20px; font-weight: 700;
  cursor: pointer; touch-action: manipulation; }
.wt-title button.wt-free { background: transparent; color: #e9b44c; }
.wt-title button:focus-visible { outline: 3px solid #f3ead8; outline-offset: 3px; }
`;

export interface TitleHandle {
  root: HTMLElement;
  hide(): void;
}

/** Which world the player picked: the story, or free build (its own world, D-090). */
export type StartMode = 'story' | 'free';

export function showTitle(parent: HTMLElement, version: string, onStart: (mode: StartMode) => void): TitleHandle {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'wt-title';
  root.innerHTML = `<h1>Worldtender</h1><p class="wt-version">v${version}</p>`;
  const modes = document.createElement('div');
  modes.className = 'wt-modes';
  const button = (text: string, cls: string): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    if (cls) b.className = cls;
    modes.appendChild(b);
    return b;
  };
  const start = button('Start', '');
  const free = button('Free build', 'wt-free');
  root.appendChild(modes);
  parent.appendChild(root);

  let gone = false;
  const hide = (): void => { root.hidden = true; root.style.display = 'none'; };
  const go = (mode: StartMode): void => {
    if (gone) return;
    gone = true;
    window.removeEventListener('keydown', onKey);
    hide();
    onStart(mode);
  };
  const onKey = (e: KeyboardEvent): void => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || root.hidden) return;
    if (e.key === 'f' || e.key === 'F') { e.preventDefault(); go('free'); }
  };
  start.addEventListener('click', () => go('story'));
  free.addEventListener('click', () => go('free'));
  window.addEventListener('keydown', onKey);
  // Keyboard players can press Enter at once. Not inside a frame (the playtest Artifact): browsers block
  // focus there without a tap and log an error.
  if (!isFramed()) start.focus();
  return { root, hide };
}
