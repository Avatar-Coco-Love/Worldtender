// § pack readout (M3 step 1, D-072): a small read-only strip, top centre, clear of the notch: units carried out of
// the capacity, each resource carried, and what the explorer is doing ("Gathering stone" with a progress bar, "Pack
// full", "Nothing left here"). Not a button, so it takes no taps (pointer-events: none). Redrawn only on change.

const CSS = `
.wt-pack { position: fixed; z-index: 5; top: max(10px, var(--wt-safe-top)); left: 50%; transform: translateX(-50%);
  max-width: calc(100vw - 150px); padding: 6px 12px; border-radius: 14px; background: rgba(15,26,36,.62);
  border: 1px solid rgba(255,255,255,.18); color: #f3ead8; pointer-events: none; text-align: center;
  font: 600 13px/1.3 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
.wt-pack[hidden] { display: none; }
.wt-pack-items { font-weight: 500; font-size: 12px; opacity: .88; }
.wt-pack-status { font-size: 12px; color: #e9b44c; }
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
}

const NOTES: Record<string, string> = { full: 'Pack full', empty: 'Nothing left here', done: 'Nothing left here', unreachable: "Can't reach that",
  built: 'Built', badSite: "Can't build there", short: 'Not enough in the pack' };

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
  const bar = document.createElement('div');
  bar.className = 'wt-pack-bar';
  const fill = document.createElement('i');
  bar.appendChild(fill);
  el.append(count, items, status, bar);
  parent.appendChild(el);
  let shown = '';
  return {
    el,
    update(v) {
      const total = Object.values(v.pack).reduce((a, b) => a + b, 0);
      const pct = v.working ? Math.round(Math.min(1, v.working.progress) * 20) * 5 : -1; // 5 % steps: few redraws
      const key = `${JSON.stringify(v.pack)}|${v.capacity}|${v.working?.kind ?? ''}|${v.working?.label ?? ''}|${pct}|${v.note}|${v.mode ?? ''}`;
      if (key === shown) return;
      shown = key;
      count.textContent = `Pack ${total} / ${v.capacity}`;
      el.classList.toggle('wt-pack-full', total >= v.capacity);
      const list = Object.entries(v.pack).filter(([, n]) => n > 0).map(([k, n]) => `${labels[k] ?? k} ${n}`);
      items.textContent = list.join(' · ');
      items.hidden = !list.length;
      status.textContent = v.mode || (v.working ? v.working.label ?? `Gathering ${(labels[v.working.kind] ?? v.working.kind).toLowerCase()}`
        : NOTES[v.note] ?? '');
      status.hidden = !status.textContent;
      bar.hidden = !v.working;
      fill.style.width = `${Math.max(0, pct)}%`;
    },
  };
}
