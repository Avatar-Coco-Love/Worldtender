// § meter strip (M4 step 1a, systems/survival.md § Build 38; layout Claude-led): four short bars stacked at the top
// left under the safe area, each with a code-drawn icon and a letter so no meter is told by colour alone (D-025):
// bolt S (suit charge), drop W (water), bowl F (food), cross H (health). Charge, water and food are live (water and
// food since Build 47); health is drawn dimmed at full until its slice. It fits in the 75 px the pack strip leaves free at each side
// (pack-hud.ts), so bars are 34 × 6 px. The whole strip is one button (≥ 44 px): a tap (or Enter) shows the numbers
// for 3 s of game time (B-029: game time, not the clock). Below it one note line, the worst meter first (empty before
// low; suit, water, food): e.g. "Suit charge low: head back to base" (the bar pulses) or "Out of water: moving
// slowly"; it drops below the pack strip (`avoid`) when the two would
// meet. Hidden in a free world. Redrawn only on change.

const CSS = `
.wt-meters { position: fixed; z-index: 5; top: max(10px, var(--wt-safe-top)); left: max(8px, var(--wt-safe-left));
  display: flex; flex-direction: column; gap: 4px; width: 64px; min-height: 48px; box-sizing: border-box; padding: 6px 5px;
  border-radius: 12px; background: rgba(15,26,36,.62); border: 1px solid rgba(255,255,255,.18); color: #f3ead8;
  font: 700 9px/1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; cursor: pointer; margin: 0; text-align: left;
  -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
.wt-meters[hidden], .wt-meter-note[hidden] { display: none; }
.wt-meters:focus-visible { outline: 2px solid #e9b44c; outline-offset: 2px; }
.wt-meter { display: flex; align-items: center; gap: 2px; height: 7px; }
.wt-meter svg { width: 9px; height: 9px; flex: none; }
.wt-meter b { width: 7px; flex: none; font-weight: 700; }
.wt-meter span { position: relative; flex: none; width: 34px; height: 6px; margin-left: 1px; border-radius: 3px;
  background: rgba(255,255,255,.18); overflow: hidden; }
.wt-meter span i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 3px; background: var(--c); }
.wt-meter-off { opacity: .38; }
.wt-meter-low span { box-shadow: 0 0 0 1px #ff8a5c; animation: wt-meter-pulse 1.2s ease-in-out infinite; }
.wt-meter-low b { color: #ff8a5c; }
@keyframes wt-meter-pulse { 50% { opacity: .35; } }
@media (prefers-reduced-motion: reduce) { .wt-meter-low span { animation: none; box-shadow: 0 0 0 2px #ff8a5c; } }
.wt-meter-note { position: fixed; z-index: 5; left: max(8px, var(--wt-safe-left)); max-width: 150px; padding: 4px 8px;
  top: calc(max(10px, var(--wt-safe-top)) + 54px); border-radius: 10px; background: rgba(15,26,36,.72); color: #f3ead8;
  font: 600 12px/1.3 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; pointer-events: none; }
.wt-meter-note.wt-warn { color: #ffb08c; }
`;

/** Icon paths on a 10 × 10 box (stroke or fill drawn in `currentColor`). */
const ICONS: Record<string, string> = {
  suit: '<path d="M6 0.5 1.5 5.8h3L3.6 9.5 8.5 4H5.4z" fill="currentColor"/>',
  water: '<path d="M5 0.8C3.4 3.4 2 5 2 6.6a3 3 0 0 0 6 0C8 5 6.6 3.4 5 0.8z" fill="currentColor"/>',
  food: '<path d="M0.8 4.6h8.4A4.2 4.2 0 0 1 5 8.8 4.2 4.2 0 0 1 0.8 4.6z" fill="currentColor"/><path d="M3.2 3.4 4 1M6 3.4 6.8 1" stroke="currentColor" stroke-width="0.9" stroke-linecap="round"/>',
  health: '<path d="M3.7 1h2.6v2.7H9v2.6H6.3V9H3.7V6.3H1V3.7h2.7z" fill="currentColor"/>',
};
/** Order, letter and bar colour (icon and letter carry the meaning; colour is a help only, D-025). */
const METERS: { id: string; letter: string; name: string; colour: string }[] = [
  { id: 'suit', letter: 'S', name: 'Suit charge', colour: '#5fd6c4' },
  { id: 'water', letter: 'W', name: 'Water', colour: '#6aaee8' },
  { id: 'food', letter: 'F', name: 'Food', colour: '#e9b44c' },
  { id: 'health', letter: 'H', name: 'Health', colour: '#e9766a' },
];
export const NUMBERS_SECONDS = 3;
export const LOW_NOTE = 'Suit charge low: head back to base';
export const EMPTY_NOTE = 'Suit empty: moving slowly';
export const LATER_NOTE = 'Health: comes in a later update';
/** The live meters (Build 47) with their notes, in the order a tie is told. */
const LIVE: { id: 'suit' | 'water' | 'food'; name: string; low: string; empty: string }[] = [
  { id: 'suit', name: 'Suit charge', low: LOW_NOTE, empty: EMPTY_NOTE },
  { id: 'water', name: 'Water', low: 'Water low: find a water unit or tap', empty: 'Out of water: moving slowly' },
  { id: 'food', name: 'Food', low: 'Food low: find a food store', empty: 'Out of food: moving slowly' },
];

export interface MeterView {
  /** Suit charge, water and food now, 0–max (water and food since Build 47). */
  suit: number;
  water: number;
  food: number;
  max: number;
  /** At or below this the charge is low. */
  lowAt: number;
  /** Sim seconds now: the numbers show for 3 s of game time after a tap. */
  time: number;
}

export interface MeterStrip { el: HTMLButtonElement; note: HTMLElement; update(v: MeterView): void; setHidden(h: boolean): void }

/** The strip and its note line, hidden until `setHidden(false)`. `avoid`: the pack strip, kept clear of the note. */
export function showMeters(parent: HTMLElement, avoid?: HTMLElement): MeterStrip {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'wt-meters';
  el.setAttribute('aria-label', 'Meters: tap for numbers');
  const fills: Record<string, HTMLElement> = {}, rows: Record<string, HTMLElement> = {};
  for (const m of METERS) {
    const row = document.createElement('div');
    row.className = `wt-meter${m.id === 'health' ? ' wt-meter-off' : ''}`;
    row.dataset.meter = m.id;
    row.style.setProperty('--c', m.colour);
    row.innerHTML = `<svg viewBox="0 0 10 10" aria-hidden="true" style="color:${m.colour}">${ICONS[m.id]}</svg><b>${m.letter}</b><span><i></i></span>`;
    fills[m.id] = row.querySelector('i')!;
    fills[m.id].style.width = '100%';
    rows[m.id] = row;
    el.appendChild(row);
  }
  const note = document.createElement('div');
  note.className = 'wt-meter-note';
  note.setAttribute('role', 'status');
  note.setAttribute('aria-live', 'polite');
  note.hidden = true;
  el.hidden = true;
  parent.append(el, note);
  let now = 0, tapAt = -Infinity, shown = '', hidden = true;
  el.addEventListener('click', () => { tapAt = now; shown = ''; });
  /** The note sits under the strip, or under `avoid` where they would overlap (its height changes with the pack). */
  const place = (): void => {
    const top = el.getBoundingClientRect().bottom + 4, a = avoid && !avoid.hidden ? avoid.getBoundingClientRect() : null;
    const n = note.getBoundingClientRect(), meets = a && a.left < n.right && n.left < a.right && a.bottom + 4 > top;
    const want = `${Math.round(meets ? a.bottom + 4 : top)}px`;
    if (note.style.top !== want) note.style.top = want;
  };
  const update = (v: MeterView): void => {
    now = v.time;
    if (hidden) return;
    if (!note.hidden) place();
    const numbers = now - tapAt <= NUMBERS_SECONDS;
    const live = LIVE.map((m) => {
      const v0 = v[m.id], pct = Math.round((Math.max(0, Math.min(v.max, v0)) / v.max) * 100);
      return { ...m, pct, state: v0 <= 0 ? 'empty' : v0 <= v.lowAt ? 'low' : 'ok' };
    });
    const key = `${live.map((m) => `${m.pct}${m.state}`).join('|')}|${numbers}`;
    if (key === shown) return;
    shown = key;
    for (const m of live) {
      fills[m.id].style.width = `${m.pct}%`;
      rows[m.id].classList.toggle('wt-meter-low', m.state !== 'ok');
    }
    el.setAttribute('aria-label', `${live.map((m) => `${m.name} ${m.pct}`).join(', ')} of 100. Tap for numbers`);
    const worst = live.find((m) => m.state === 'empty') ?? live.find((m) => m.state === 'low');
    const text = numbers ? `${live.map((m) => `${m.name} ${m.pct} / 100`).join('\n')}\n${LATER_NOTE}`
      : worst ? (worst.state === 'empty' ? worst.empty : worst.low) : '';
    note.textContent = text;
    note.style.whiteSpace = 'pre-line';
    note.classList.toggle('wt-warn', !numbers && !!worst);
    note.hidden = !text;
    if (text) place();
  };
  return {
    el, note, update,
    setHidden(h) { hidden = h; el.hidden = h; if (h) note.hidden = true; shown = ''; },
  };
}
