// § Random base button (Build 37, systems/free-build.md § Build 37): in a free world, outside build mode, a button
// in the left column just above Build (56 px wide like it, 48 px high), key N. DOM only: main.ts sends the command.

const CSS = `
.wt-rbtn { position: fixed; z-index: 6; left: max(12px, var(--wt-safe-left)); bottom: calc(max(16px, var(--wt-safe-bottom)) + 64px);
  width: 56px; height: 48px; padding: 0; border-radius: 14px; border: 1px solid rgba(255,255,255,.25);
  background: rgba(15,26,36,.62); color: #f3ead8; cursor: pointer; touch-action: manipulation;
  font: 600 10px/1.05 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
.wt-rbtn svg { display: block; width: 18px; height: 18px; margin: 0 auto 2px; }
.wt-rbtn:active { background: #e9b44c; color: #1d2b3a; }
.wt-rbtn:focus-visible { outline: 3px solid #f3ead8; outline-offset: 2px; }
.wt-rbtn[hidden] { display: none; }
`;

/** A die over a roof line, drawn in code (no image files). */
const GLYPH = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">' +
  '<path d="M3 11 12 4l9 7"/><rect x="7.5" y="11" width="9" height="9" rx="2"/>' +
  '<circle cx="10.2" cy="13.7" r="1" fill="currentColor" stroke="none"/><circle cx="13.8" cy="17.3" r="1" fill="currentColor" stroke="none"/></svg>';

/** The button, hidden at first. `onTap` runs on a tap or N (while `canUse()`). */
export function showRandomBase(parent: HTMLElement, onTap: () => void, canUse: () => boolean): HTMLButtonElement {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'wt-rbtn';
  b.innerHTML = `${GLYPH}Random base`;
  b.setAttribute('aria-label', 'Random base (N)');
  b.hidden = true;
  b.addEventListener('click', (e) => { e.stopPropagation(); if (canUse()) onTap(); });
  parent.appendChild(b);
  window.addEventListener('keydown', (e) => {
    const el = e.target as HTMLElement | null;
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    if (e.key.toLowerCase() === 'n' && canUse()) onTap();
  });
  return b;
}
