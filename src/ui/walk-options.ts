// § walk options (Build 43, D-108): a "Walk" button in the view controls opens a small sheet with the four ways to
// walk on a phone (stick left + tap, stick right + tap, tap only, stick only). The pick is stored (`wt.walk`) and
// applies at once. Touch targets ≥ 48 px; Escape or Done closes; arrow keys move between the choices.
import { WALK_OPTIONS, walkOption, type WalkOption, type WalkOptionId } from '../input/stick';

const CSS = `
.wt-walk-sheet { position: fixed; left: 50%; bottom: max(16px, var(--wt-safe-bottom)); transform: translateX(-50%);
  width: min(360px, calc(100vw - 24px)); box-sizing: border-box; padding: 14px; border-radius: 16px; z-index: 8;
  background: rgba(15,26,36,.9); color: #f3ead8; border: 1px solid rgba(255,255,255,.2);
  font: 15px/1.3 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
.wt-walk-sheet[hidden] { display: none; }
.wt-walk-sheet h2 { margin: 0 0 10px; font-size: 17px; }
.wt-walk-sheet button { display: block; width: 100%; min-height: 48px; margin: 0 0 8px; padding: 8px 12px;
  text-align: left; border-radius: 12px; border: 1px solid rgba(255,255,255,.22); background: rgba(255,255,255,.06);
  color: inherit; font: inherit; cursor: pointer; touch-action: manipulation; }
.wt-walk-sheet button[aria-checked="true"] { border-color: #e0b072; background: rgba(224,176,114,.2); }
.wt-walk-sheet button b { display: block; font-weight: 600; }
.wt-walk-sheet button small { display: block; opacity: .8; font-size: 13px; margin-top: 2px; }
.wt-walk-sheet button.done { text-align: center; margin: 4px 0 0; font-weight: 600; }
.wt-walk-sheet button:focus-visible { outline: 3px solid #f3ead8; outline-offset: 2px; }
.wt-view button.wt-walk svg { width: 28px; height: 28px; display: block; margin: auto; }
`;

/** A stick seen from above: the ring and the knob pushed up. Drawn in code (no image files). */
const ICON = '<svg viewBox="-14 -14 28 28" aria-hidden="true"><circle r="11.5" fill="none" stroke="currentColor" ' +
  'stroke-opacity=".6" stroke-width="1.6"/><circle cy="-3.5" r="5.5" fill="#f3ead8"/></svg>';

export interface WalkOptionsUi { button: HTMLButtonElement; sheet: HTMLElement; open(): void; close(): void }

/** Adds the Walk button to the view controls `column` and the sheet to `parent`. `onPick` stores and applies one. */
export function showWalkOptions(
  parent: HTMLElement, column: HTMLElement, current: () => WalkOptionId, onPick: (id: WalkOptionId) => void,
): WalkOptionsUi {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'wt-walk';
  button.innerHTML = ICON;
  const label = (): void => button.setAttribute('aria-label', `Walk options: ${walkOption(current()).label}`);
  label();
  column.insertBefore(button, column.firstChild);

  const sheet = document.createElement('div');
  sheet.className = 'wt-walk-sheet';
  sheet.hidden = true;
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-label', 'Walk options');
  sheet.innerHTML = '<h2>How to walk</h2>';
  const group = document.createElement('div');
  group.setAttribute('role', 'radiogroup');
  sheet.appendChild(group);
  const choices = WALK_OPTIONS.map((o: WalkOption) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.walk = o.id;
    b.innerHTML = `<b>${o.label}</b><small>${o.hint}</small>`;
    b.addEventListener('click', () => { onPick(o.id); mark(); label(); });
    group.appendChild(b);
    return b;
  });
  const mark = (): void => { for (const b of choices) b.setAttribute('aria-checked', String(b.dataset.walk === current())); };
  const done = document.createElement('button');
  done.type = 'button';
  done.className = 'done';
  done.textContent = 'Done';
  sheet.appendChild(done);
  parent.appendChild(sheet);

  const open = (): void => { mark(); sheet.hidden = false; (choices.find((b) => b.dataset.walk === current()) ?? choices[0]).focus(); };
  const close = (): void => { if (sheet.hidden) return; sheet.hidden = true; button.focus(); };
  button.addEventListener('click', () => (sheet.hidden ? open() : close()));
  done.addEventListener('click', close);
  sheet.addEventListener('keydown', (e) => {
    e.stopPropagation(); // arrows here pick a choice; they must not also walk the explorer
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    const i = choices.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0 || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    choices[(i + (e.key === 'ArrowDown' ? 1 : choices.length - 1)) % choices.length].focus();
  });
  return { button, sheet, open, close };
}
