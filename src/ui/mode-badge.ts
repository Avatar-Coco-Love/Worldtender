// § mode badge (Build 36, systems/free-build.md): a small "Free build" pill at the top left in a free world. A label,
// not a button (no taps), clear of the safe area and of the pack strip (top centre, 75 px in from each side).
const CSS = `
.wt-mode-badge { position: fixed; z-index: 5; top: max(12px, var(--wt-safe-top)); left: max(10px, var(--wt-safe-left));
  padding: 4px 9px; border-radius: 999px; background: rgba(15,26,36,.62); border: 1px solid #e9b44c; color: #e9b44c;
  font: 700 12px/1.2 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; white-space: nowrap; pointer-events: none;
  -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
.wt-mode-badge[hidden] { display: none; }
`;

/** The badge, hidden until `show()`. */
export function showModeBadge(parent: HTMLElement, text = 'Free build'): { el: HTMLElement; show(): void } {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const el = document.createElement('div');
  el.className = 'wt-mode-badge';
  el.textContent = text;
  el.hidden = true;
  parent.appendChild(el);
  return { el, show: () => { el.hidden = false; } };
}
