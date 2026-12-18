// § build UI (M3 steps 2–3, D-073): the Build button (bottom left, 56 px, key B), the blueprint tray (a bottom sheet
// of cards: three rooms, the corridor, the door, ladder and window parts, the beacon (M4); a right-hand column in landscape), and the ✓ / ✗ / turn buttons
// (48 px) that float above the ghost with a one-line reason when the spot does not fit. DOM only: input/build-input.ts decides what each press does.
// M3 step 5a (systems/floors.md, D-087): in build mode a floor switch, "Upper" over "Ground" (56 × 44 px), stands
// above the Build button (keys PageUp / PageDown); the pressed one is the floor shown and edited.
// Step 5c: seven cards no longer fit a phone's width: the row scrolls sideways, each card at least 60 px wide (D-089).
// Build 56: cards come in groups, Rooms then Inside, each labelled where it starts; an Inside card is dimmed with "Go
// inside a room" until the explorer stands in a finished room.

const CSS = `
.wt-bbtn { position: fixed; z-index: 6; left: max(12px, var(--wt-safe-left)); bottom: max(16px, var(--wt-safe-bottom));
  width: 56px; height: 56px; padding: 0; border-radius: 28px; border: 1px solid rgba(255,255,255,.25);
  background: rgba(15,26,36,.62); color: #f3ead8; cursor: pointer; touch-action: manipulation;
  font: 600 10px/1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
.wt-bbtn svg { display: block; width: 26px; height: 26px; margin: 2px auto 2px; }
.wt-bbtn[aria-pressed="true"] { background: #e9b44c; color: #1d2b3a; }
.wt-bbtn[hidden], .wt-tray[hidden], .wt-ghost[hidden], .wt-floors[hidden] { display: none; }
.wt-floors { position: fixed; z-index: 6; left: max(12px, var(--wt-safe-left)); display: flex; flex-direction: column; gap: 6px;
  bottom: calc(max(10px, var(--wt-safe-bottom)) + 190px + 64px); }
.wt-floors button { width: 56px; height: 44px; padding: 0; border-radius: 12px; border: 1px solid rgba(255,255,255,.25);
  background: rgba(15,26,36,.72); color: #f3ead8; cursor: pointer; touch-action: manipulation;
  font: 600 11px/1.1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
.wt-floors button span { display: block; font-size: 13px; line-height: 1; margin-bottom: 1px; }
.wt-floors button[aria-pressed="true"] { background: #52d6c4; color: #10202b; border-color: #52d6c4; }
.wt-floors button:focus-visible { outline: 3px solid #f3ead8; outline-offset: 2px; }
.wt-tray { position: fixed; z-index: 6; left: max(10px, var(--wt-safe-left)); right: max(10px, var(--wt-safe-right));
  bottom: max(10px, var(--wt-safe-bottom)); padding: 8px; border-radius: 16px; background: rgba(15,26,36,.78);
  border: 1px solid rgba(255,255,255,.18); color: #f3ead8; font: 500 12px/1.25 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
.wt-tray-hint { text-align: center; margin: 0 0 6px; opacity: .9; }
.wt-tray-cards { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain; }
.wt-tray-cards::-webkit-scrollbar { display: none; }
.wt-card:first-child { margin-left: auto; } .wt-card:last-child { margin-right: auto; }
.wt-group { flex: none; align-self: center; writing-mode: vertical-rl; transform: rotate(180deg); font-size: 10px; font-weight: 700;
  letter-spacing: .06em; text-transform: uppercase; opacity: .75; margin-right: 2px; }
.wt-group:first-child { margin-left: auto; }
.wt-card { flex: 1 0 60px; min-width: 60px; max-width: 132px; min-height: 44px; padding: 4px 2px 6px; border-radius: 12px; cursor: pointer;
  border: 2px solid rgba(255,255,255,.18); background: rgba(255,255,255,.06); color: inherit; font: inherit; touch-action: manipulation; }
.wt-card img, .wt-card .wt-thumb { display: block; width: 100%; max-width: 72px; aspect-ratio: 1; height: auto; margin: 0 auto; }
.wt-card b { display: block; font-size: 11px; margin: 2px 0; overflow-wrap: break-word; }
.wt-card .wt-cost { font-size: 10px; opacity: .9; }
.wt-card .wt-cost .wt-short { color: #e9a23b; font-weight: 700; }
.wt-card[aria-pressed="true"] { border-color: #52d6c4; background: rgba(82,214,196,.16); }
.wt-card.wt-cant { opacity: .5; }
.wt-card:focus-visible, .wt-bbtn:focus-visible, .wt-ghost button:focus-visible { outline: 3px solid #f3ead8; outline-offset: 2px; }
.wt-ghost { position: fixed; z-index: 6; transform: translate(-50%, -100%); display: flex; flex-direction: column;
  align-items: center; gap: 4px; pointer-events: none; }
.wt-ghost-row { display: flex; gap: 10px; pointer-events: auto; }
.wt-ghost button { min-width: 48px; height: 48px; padding: 0 10px; border-radius: 24px; border: 1px solid rgba(255,255,255,.3);
  background: rgba(15,26,36,.78); color: #f3ead8; font: 600 20px/1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  cursor: pointer; touch-action: manipulation; }
.wt-ghost button.wt-ok { background: #2f8f83; }
.wt-ghost button.wt-ok:disabled, .wt-ghost button.wt-words:disabled { background: rgba(15,26,36,.78); opacity: .45; cursor: default; }
.wt-ghost button.wt-words { font-size: 13px; }
.wt-ghost-why { padding: 3px 9px; border-radius: 10px; background: rgba(15,26,36,.82); color: #f6c873;
  font: 600 12px/1.3 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
.wt-ghost-why:empty { display: none; }
.wt-ghost-why.wt-support { color: #7ff5e4; }
.wt-ghost-why.wt-support b { color: #f6c873; } .wt-ghost-why.wt-support b.wt-short { color: #ff7a59; text-decoration: underline; }
body.wt-build-on .wt-view { bottom: calc(max(10px, var(--wt-safe-bottom)) + 190px); }
body.wt-build-on .wt-bbtn { bottom: calc(max(10px, var(--wt-safe-bottom)) + 190px); }
@media (orientation: landscape) {
  .wt-tray { left: auto; top: max(10px, var(--wt-safe-top)); width: 170px; overflow-y: auto; }
  .wt-tray-cards { flex-direction: column; overflow-x: visible; }
  .wt-card:first-child, .wt-card:last-child { margin: 0; }
  .wt-group, .wt-group:first-child { writing-mode: horizontal-tb; transform: none; margin: 4px 0 0; }
  .wt-card { max-width: none; flex: none; display: grid; grid-template-columns: 44px 1fr; column-gap: 6px; align-items: center; text-align: left; }
  .wt-card img, .wt-card .wt-thumb { width: 44px; height: 44px; grid-row: span 2; }
  body.wt-build-on .wt-view { bottom: max(16px, var(--wt-safe-bottom)); right: calc(max(10px, var(--wt-safe-right)) + 188px); }
  body.wt-build-on .wt-bbtn { bottom: max(16px, var(--wt-safe-bottom)); }
  .wt-floors { bottom: calc(max(16px, var(--wt-safe-bottom)) + 64px); }
}
`;

/** Hammer over a floor plate, drawn in code (no image files). */
const GLYPH = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" ' +
  'stroke-linecap="round"><path d="M3 20h18"/><path d="M5 17h14" stroke-opacity=".6"/><path d="M8 14 15 7"/>' +
  '<path d="M12.5 4.5l5 5 2-2-5-5z" fill="currentColor"/></svg>';

/** `free`: a free build world (systems/free-build.md): the cost line reads "Free". */
/** `group` (Build 56): the tray's group ("Rooms", "Inside"), labelled where it starts; `off`: dimmed with this line
 * in place of the cost ("Go inside a room"). */
export interface CardView { id: string; label: string; thumb: string; cost: { label: string; have: number; need: number }[]; free?: boolean;
  group?: string; off?: string }

export interface BuildUi {
  button: HTMLButtonElement;
  tray: HTMLElement;
  /** Show build mode on or off (tray, pressed button, the moved view controls). */
  setOn(on: boolean): void;
  /** Redraw the cards (on change only): which one is picked. */
  cards(list: CardView[], picked: string | null): void;
  hint(text: string): void;
  /** The floor switch (Upper over Ground). */
  floors: HTMLElement;
  /** Show which floor build mode is on (0 = ground, 1 = upper). */
  floor(level: number): void;
  /** Float the ghost buttons at a screen point; `mode` 'place' shows ✓ ✗ turn, 'selected' shows Take down ✗; null hides.
   * `sign` (Build 46): the teal "Needs support" sign in the reason's place, with the extra ("+5 metal") in bold, the
   * short colour when it cannot be paid. */
  ghost(at: { x: number; y: number } | null, mode: 'place' | 'selected', ok: boolean, why: string, sign?: { extra: string; short: boolean }): void;
}

export interface BuildUiSink {
  toggle(): void; pick(id: string): void; confirm(): void; cancel(): void; turn(): void; takeDown(): void;
  /** The floor switch: show and edit floor `level`. */
  floor(level: number): void;
}

export function showBuildUi(parent: HTMLElement, sink: BuildUiSink): BuildUi {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const btn = (cls: string, html: string, label: string, onClick: () => void): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.innerHTML = html;
    b.setAttribute('aria-label', label);
    b.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
    return b;
  };
  const button = btn('wt-bbtn', `${GLYPH}Build`, 'Build (B)', sink.toggle);
  button.setAttribute('aria-pressed', 'false');
  const tray = document.createElement('div');
  tray.className = 'wt-tray';
  tray.hidden = true;
  tray.setAttribute('role', 'group');
  tray.setAttribute('aria-label', 'Blueprints');
  const hintEl = document.createElement('p');
  hintEl.className = 'wt-tray-hint';
  const row = document.createElement('div');
  row.className = 'wt-tray-cards';
  tray.append(hintEl, row);
  const ghostEl = document.createElement('div');
  ghostEl.className = 'wt-ghost';
  ghostEl.hidden = true;
  const why = document.createElement('div');
  why.className = 'wt-ghost-why';
  const ghostRow = document.createElement('div');
  ghostRow.className = 'wt-ghost-row';
  const ok = btn('wt-ok', '✓', 'Build here (Enter)', sink.confirm);
  const turn = btn('', '⟳', 'Turn (T)', sink.turn);
  const down = btn('wt-words', 'Take down', 'Take down', sink.takeDown);
  const no = btn('', '✕', 'Cancel (Esc)', sink.cancel);
  ghostRow.append(ok, turn, down, no);
  ghostEl.append(why, ghostRow);
  const floors = document.createElement('div');
  floors.className = 'wt-floors';
  floors.hidden = true;
  floors.setAttribute('role', 'group');
  floors.setAttribute('aria-label', 'Floor');
  const upper = btn('', '<span aria-hidden="true">▲</span>Upper', 'Upper floor (Page Up)', () => sink.floor(1));
  const ground = btn('', '<span aria-hidden="true">▼</span>Ground', 'Ground floor (Page Down)', () => sink.floor(0));
  upper.dataset.level = '1';
  ground.dataset.level = '0';
  floors.append(upper, ground);
  parent.append(button, floors, tray, ghostEl);
  let cardsKey = '';
  return {
    button, tray, floors,
    floor(level) {
      upper.setAttribute('aria-pressed', String(level === 1));
      ground.setAttribute('aria-pressed', String(level !== 1));
    },
    setOn(on) {
      tray.hidden = !on;
      floors.hidden = !on;
      button.setAttribute('aria-pressed', String(on));
      document.body.classList.toggle('wt-build-on', on);
      if (!on) ghostEl.hidden = true;
    },
    cards(list, picked) {
      const key = JSON.stringify([list, picked]);
      if (key === cardsKey) return;
      cardsKey = key;
      row.replaceChildren(...list.flatMap((c, i) => {
        const short = c.cost.filter((x) => x.have < x.need);
        const cost = c.off ? `<div>${c.off}</div>` : c.free ? '<div>Free</div>' : c.cost.map((x) => `<div${x.have < x.need ? ' class="wt-short"' : ''}>${x.label} ${Math.min(x.have, x.need)} / ${x.need}</div>`).join('');
        const pic = c.thumb ? `<img alt="" src="${c.thumb}">` : '<span class="wt-thumb"></span>';
        const b = btn(`wt-card${short.length || c.off ? ' wt-cant' : ''}`, `${pic}<b>${c.label}</b><div class="wt-cost">${cost}</div>`,
          `${c.label}: ${c.off ? c.off.toLowerCase() : short.length ? `needs ${short.map((x) => `${x.need - x.have} more ${x.label.toLowerCase()}`).join(', ')}` : 'ready'}`,
          () => sink.pick(c.id));
        b.dataset.id = c.id;
        b.setAttribute('aria-pressed', String(c.id === picked));
        if (!c.group || c.group === list[i - 1]?.group) return [b];
        const tag = document.createElement('span'); // the group's name where it starts (Build 56)
        tag.className = 'wt-group';
        tag.textContent = c.group;
        return [tag, b];
      }));
    },
    hint(text) { if (hintEl.textContent !== text) hintEl.textContent = text; },
    ghost(at, mode, good, reason, sign) {
      ghostEl.hidden = !at;
      if (!at) return;
      ghostEl.style.left = `${Math.min(innerWidth - 110, Math.max(110, at.x))}px`;
      ghostEl.style.top = `${Math.min(innerHeight - 10, Math.max(170, at.y))}px`; // below the pack readout
      ok.hidden = turn.hidden = mode !== 'place';
      down.hidden = mode !== 'selected';
      ok.disabled = !good;
      down.disabled = mode === 'selected' && !good; // something stands on it
      const key = sign ? `s|${sign.extra}|${sign.short}` : `r|${reason}`;
      if (why.dataset.key === key) return;
      why.dataset.key = key;
      why.classList.toggle('wt-support', !!sign);
      if (!sign) { why.textContent = reason; return; }
      why.textContent = sign.extra ? 'Needs support · ' : 'Needs support'; // free build: no extra
      if (sign.extra) { const b = document.createElement('b'); b.textContent = sign.extra; b.classList.toggle('wt-short', sign.short); why.append(b); }
    },
  };
}
