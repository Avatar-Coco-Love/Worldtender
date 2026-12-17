// § action button (Build 49, D-118; layout and wording Claude-led): one context button, bottom centre between the
// Build button and the view controls, that does what the explorer stands next to: "Climb" or "Climb down" by the
// ladder, "Enter" outside a doorway, "Exit" inside one. Hidden in build mode and when nothing is near. 52 px high
// (≥ 44 px), 104 px wide or more, kept within 100vw − 150 px so it fits between the corner buttons on a 320 px phone. Key: Enter (unless a button or
// a text field has the focus: Enter is theirs then). DOM only: main.ts asks the sim what is near and sends the move.
import type { ActionKind } from '../sim/actions';

const CSS = `
.wt-act { position: fixed; z-index: 6; left: 50%; transform: translateX(-50%); bottom: max(16px, var(--wt-safe-bottom));
  min-width: 104px; max-width: calc(100vw - 150px); height: 52px; padding: 0 16px 0 12px; border-radius: 26px; cursor: pointer;
  display: flex; align-items: center; justify-content: center; gap: 8px; touch-action: manipulation; white-space: nowrap;
  border: 1px solid rgba(243,234,216,.55); background: rgba(15,26,36,.74); color: #f3ead8;
  font: 600 16px/1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; box-shadow: 0 2px 10px rgba(0,0,0,.3);
  -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
.wt-act svg { width: 22px; height: 22px; flex: none; }
.wt-act kbd { font: 500 10px/1 system-ui, sans-serif; opacity: .6; border: 1px solid currentColor; border-radius: 4px; padding: 2px 3px; }
.wt-act:active { background: #e9b44c; color: #1d2b3a; }
.wt-act:focus-visible { outline: 3px solid #f3ead8; outline-offset: 2px; }
.wt-act[hidden] { display: none; }
@media (hover: none), (max-width: 360px) { .wt-act kbd { display: none; } }
`;

/** Arrows and a doorway, drawn in code (no image files). */
const UP = '<path d="M12 4v16M6 10l6-6 6 6"/>', DOWN = '<path d="M12 20V4M6 14l6 6 6-6"/>';
const DOOR = '<path d="M5 21V4h9v17M14 6h5v15"/>';
const GLYPHS: Record<ActionKind, string> = {
  climb: UP, climbDown: DOWN, enter: `${DOOR}<path d="M2 13h8M7 10l3 3-3 3"/>`, exit: `${DOOR}<path d="M10 13h12M19 10l3 3-3 3"/>`,
};
/** What the button says for each action (Claude-led wording, change any with one line). */
export const ACTION_LABELS: Record<ActionKind, string> = { climb: 'Climb', climbDown: 'Climb down', enter: 'Enter', exit: 'Exit' };

export interface ActionButton {
  el: HTMLButtonElement;
  /** Show the button for `kind`, or hide it (null). */
  show(kind: ActionKind | null): void;
  /** What it shows now (tests and smokes). */
  kind(): ActionKind | null;
}

/** The button, hidden at first. `onPress` runs on a tap, a click or Enter while it shows. */
export function showActionButton(parent: HTMLElement, onPress: (kind: ActionKind) => void): ActionButton {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'wt-act';
  b.hidden = true;
  let now: ActionKind | null = null;
  const press = (): void => { if (now && !b.hidden) onPress(now); };
  b.addEventListener('click', (e) => { e.stopPropagation(); press(); });
  b.addEventListener('pointerdown', (e) => e.stopPropagation()); // not a tap on the map under it
  parent.appendChild(b);
  window.addEventListener('keydown', (e) => {
    const el = e.target as HTMLElement | null;
    if (e.key !== 'Enter' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (el && /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(el.tagName)) return; // Enter is theirs
    if (now && !b.hidden) { e.preventDefault(); press(); }
  });
  return {
    el: b,
    show(kind) {
      b.hidden = !kind;
      if (kind === now) return;
      now = kind;
      if (!kind) return;
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" ' +
        `stroke-linecap="round" stroke-linejoin="round">${GLYPHS[kind]}</svg><span>${ACTION_LABELS[kind]}</span><kbd>Enter</kbd>`;
      b.setAttribute('aria-label', `${ACTION_LABELS[kind]} (Enter)`);
    },
    kind: () => (b.hidden ? null : now),
  };
}
