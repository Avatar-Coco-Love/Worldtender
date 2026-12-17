// § ration button (M4 step 2b, Build 48, systems/survival.md § Build 48): in the story world, standing in the shelter
// (the habitat) outside build mode, a button in the left column just above Build (where Random base sits in a free
// world; 56 px wide, 52 px high), key M. It reads "Ration" over its cost ("3 fibre"). DOM only: main.ts sends the
// command; the sim checks the pack and the cost and says why not in the pack strip. "Ration" is a working name (Q-009).

const CSS = `
.wt-ration { position: fixed; z-index: 6; left: max(12px, var(--wt-safe-left)); bottom: calc(max(16px, var(--wt-safe-bottom)) + 64px);
  width: 56px; height: 52px; padding: 0; border-radius: 14px; border: 1px solid rgba(255,255,255,.25);
  background: rgba(15,26,36,.62); color: #f3ead8; cursor: pointer; touch-action: manipulation;
  font: 600 10px/1.05 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
.wt-ration svg { display: block; width: 18px; height: 18px; margin: 0 auto 2px; }
.wt-ration small { display: block; font-weight: 500; font-size: 9px; opacity: .85; margin-top: 1px; }
.wt-ration:active { background: #e9b44c; color: #1d2b3a; }
.wt-ration:focus-visible { outline: 3px solid #f3ead8; outline-offset: 2px; }
.wt-ration[hidden] { display: none; }
`;

/** A wrapped bar with a plus, drawn in code (no image files). */
const GLYPH = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">' +
  '<rect x="3.5" y="8" width="17" height="9" rx="2.5"/><path d="M8 8v9M16 8v9"/><path d="M12 2.5v4M10 4.5h4" stroke-linecap="round"/></svg>';

/** The button, hidden at first. `cost`: e.g. "3 fibre". `onTap` runs on a tap or M (while `canUse()`). */
export function showRationButton(parent: HTMLElement, cost: string, onTap: () => void, canUse: () => boolean): HTMLButtonElement {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'wt-ration';
  b.innerHTML = `${GLYPH}Ration<small>${cost}</small>`;
  b.setAttribute('aria-label', `Make a ration for ${cost} (M)`);
  b.hidden = true;
  b.addEventListener('click', (e) => { e.stopPropagation(); if (canUse()) onTap(); });
  parent.appendChild(b);
  window.addEventListener('keydown', (e) => {
    const el = e.target as HTMLElement | null;
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    if (e.key.toLowerCase() === 'm' && canUse()) onTap();
  });
  return b;
}
