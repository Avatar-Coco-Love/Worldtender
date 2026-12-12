// § title: the bare title screen, an HTML/CSS overlay. Name, version and a Start button.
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
.wt-title button { min-width: 160px; min-height: 52px; margin-top: 24px; padding: 0 28px; border: 0;
  border-radius: 12px; background: #e9b44c; color: #1d2b3a; font: inherit; font-size: 20px; font-weight: 700;
  cursor: pointer; touch-action: manipulation; }
.wt-title button:focus-visible { outline: 3px solid #f3ead8; outline-offset: 3px; }
`;

export interface TitleHandle {
  root: HTMLElement;
  hide(): void;
}

export function showTitle(parent: HTMLElement, version: string, onStart: () => void): TitleHandle {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'wt-title';
  root.innerHTML = `<h1>Worldtender</h1><p class="wt-version">v${version}</p>`;
  const start = document.createElement('button');
  start.type = 'button';
  start.textContent = 'Start';
  root.appendChild(start);
  parent.appendChild(root);

  const hide = (): void => { root.hidden = true; root.style.display = 'none'; };
  start.addEventListener('click', () => { hide(); onStart(); });
  // Keyboard players can press Enter at once. Not inside a frame (the playtest Artifact): browsers block
  // focus there without a tap and log an error.
  if (!isFramed()) start.focus();
  return { root, hide };
}
