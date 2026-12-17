// § pack readout (M3 step 1, D-072): a small read-only strip, top centre, clear of the notch: units carried out of
// the capacity, each resource carried, and what the explorer is doing ("Gathering stone" with a progress bar, "Pack
// full", "Nothing left here", "Stored 23"), and near a base (M3 step 4) a fourth line: "Power 6 / 10 · Storage 23 / 120".
// Not a button, so it takes no taps (pointer-events: none). Redrawn only on change. Its width counts padding and
// border and stays 78 px clear of each side, clear of the 64 px meter strip at 320 px wide (B-044).

const CSS = `
.wt-pack { position: fixed; z-index: 5; top: max(10px, var(--wt-safe-top)); left: 50%; transform: translateX(-50%);
  box-sizing: border-box; max-width: calc(100vw - 156px); padding: 6px 12px; border-radius: 14px; background: rgba(15,26,36,.62);
  border: 1px solid rgba(255,255,255,.18); color: #f3ead8; pointer-events: none; text-align: center;
  font: 600 13px/1.3 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
.wt-pack[hidden] { display: none; }
.wt-pack-items { font-weight: 500; font-size: 12px; opacity: .88; }
.wt-pack-status { font-size: 12px; color: #e9b44c; }
.wt-pack-base { font-weight: 500; font-size: 12px; color: #bfe9e1; }
.wt-pack-base span { white-space: nowrap; }
.wt-pack-bar { height: 3px; margin-top: 3px; border-radius: 2px; background: rgba(255,255,255,.18); overflow: hidden; }
.wt-pack-bar i { display: block; height: 100%; background: #e9b44c; }
.wt-pack-full .wt-pack-count { color: #e9b44c; }
`;

export interface PackView {
  /** Units per resource id. */
  pack: Record<string, number>;
  capacity: number;
  /** The resource being gathered and how far into the current unit (0–1), or null. `label` replaces "Gathering …"
   * (building: "Building shelter", progress = the work done). */
  working: { kind: string; progress: number; label?: string } | null;
  /** Why the last errand ended ('' = say nothing). */
  note: string;
  /** Replaces the third line while set ("Build mode"). */
  mode?: string;
  /** Units put away, for the 'stored' note. */
  stored?: number;
  /** Pieces the last Random base built, for the 'prefab' note; `seq` (the tap count) restarts its timer. */
  placed?: number;
  seq?: number;
  /** Sim seconds now: timed notes count game time, so a slow frame (or a paused game) does not cut them short. */
  time?: number;
  /** Near a base: its power (used, output) and storage (held, capacity), each null when it has none. */
  base?: { power: [number, number] | null; storage: [number, number] | null } | null;
}

const NOTES: Record<string, string> = { full: 'Pack full', empty: 'Nothing left here', done: 'Nothing left here', unreachable: "Can't reach that",
  built: 'Built', badSite: "Can't build there", short: 'Not enough materials', storeFull: 'Storage full',
  onTop: 'Something stands on it', noRoom: 'No room here: try open ground', ration: 'Made a ration', ate: 'Ate a ration' };
/** Notes that show for a few seconds of game time only (Build 37), then clear. */
const TIMED = new Set(['prefab', 'noRoom']);
export const TIMED_SECONDS = 3;

/** `labels`: resource id → working name (data/resources.json). Returns the element and `update`. */
export function showPackHud(parent: HTMLElement, labels: Record<string, string>): { el: HTMLElement; update(v: PackView): void } {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const el = document.createElement('div');
  el.className = 'wt-pack';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  const count = document.createElement('div');
  count.className = 'wt-pack-count';
  const items = document.createElement('div');
  items.className = 'wt-pack-items';
  const status = document.createElement('div');
  status.className = 'wt-pack-status';
  const baseLine = document.createElement('div');
  baseLine.className = 'wt-pack-base';
  const bar = document.createElement('div');
  bar.className = 'wt-pack-bar';
  const fill = document.createElement('i');
  bar.appendChild(fill);
  el.append(count, items, status, baseLine, bar);
  parent.appendChild(el);
  let shown = '', timedKey = '', timedUntil = 0;
  return {
    el,
    update(v) {
      if (TIMED.has(v.note)) { // a Random base note: 3 s from each tap, then nothing
        const k = `${v.note}|${v.seq ?? 0}`, now = v.time ?? performance.now() / 1000;
        if (k !== timedKey) { timedKey = k; timedUntil = now + TIMED_SECONDS; }
        if (now > timedUntil) v = { ...v, note: '' };
      }
      const total = Object.values(v.pack).reduce((a, b) => a + b, 0);
      const pct = v.working ? Math.round(Math.min(1, v.working.progress) * 20) * 5 : -1; // 5 % steps: few redraws
      const key = `${JSON.stringify(v.pack)}|${v.capacity}|${v.working?.kind ?? ''}|${v.working?.label ?? ''}|${pct}|${v.note}|${v.mode ?? ''}|${v.stored ?? 0}|${v.placed ?? 0}|${v.seq ?? 0}|${JSON.stringify(v.base ?? null)}`;
      if (key === shown) return;
      shown = key;
      count.textContent = `Pack ${total} / ${v.capacity}`;
      el.classList.toggle('wt-pack-full', total >= v.capacity);
      const list = Object.entries(v.pack).filter(([, n]) => n > 0).map(([k, n]) => `${labels[k] ?? k} ${n}`);
      items.textContent = list.join(' · ');
      items.hidden = !list.length;
      status.textContent = v.mode || (v.working ? v.working.label ?? `Gathering ${(labels[v.working.kind] ?? v.working.kind).toLowerCase()}`
        : v.note === 'stored' ? `Stored ${v.stored ?? 0}` : v.note === 'prefab' ? `Random base: ${v.placed ?? 0} pieces` : NOTES[v.note] ?? '');
      status.hidden = !status.textContent;
      const parts = [v.base?.power && `Power ${v.base.power[0]} / ${v.base.power[1]}`,
        v.base?.storage && `Storage ${v.base.storage[0]} / ${v.base.storage[1]}`].filter((x): x is string => !!x);
      // wraps between parts only: the space after "·" sits outside the no-wrap spans (inside one it never broke, B-044)
      baseLine.replaceChildren(...parts.flatMap((t, i) => { const e = document.createElement('span');
        e.textContent = i < parts.length - 1 ? `${t} ·` : t; return i ? [' ', e] : [e]; }));
      baseLine.hidden = !baseLine.textContent;
      bar.hidden = !v.working;
      fill.style.width = `${Math.max(0, pct)}%`;
    },
  };
}
