// § dev panel: the shell (badge, sheet/dock, tabs) and the flag-driven overlays. Its own Vite chunk: boot.ts loads
// it with import() only in dev mode. Tabs: Flags, Log, Performance (T1), Assets (T2), Map (T3); later steps add to TABS.
import { DEV_CSS } from './style';
import { flagsTab } from './tab-flags';
import { logTab } from './tab-log';
import { perfTab, createPerfOverlay } from './tab-perf';
import { assetsTab } from './tab-assets';
import { mapTab } from './tab-map';
import type { DevContext, DevHandle, DevUi } from './boot';

export interface DevTab {
  id: string;
  label: string;
  /** Fills `body`; returns a clean-up that stops timers and listeners when the tab closes. */
  mount(body: HTMLElement, ctx: DevContext, dev: DevHandle): () => void;
}

export const TABS: DevTab[] = [flagsTab, logTab, perfTab, assetsTab, mapTab];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

export function mountDev(ctx: DevContext, dev: DevHandle): DevUi {
  const style = el('style');
  style.textContent = DEV_CSS;
  document.head.appendChild(style);

  // § badge: shows while dev mode is on; tapping it opens or closes the panel.
  const badge = el('button', 'wt-dev-badge', 'DEV');
  badge.type = 'button';
  badge.setAttribute('aria-label', 'Dev tools');
  badge.setAttribute('aria-expanded', 'false');
  badge.addEventListener('click', () => { if (panel.hidden) open(); else close(); });

  // § shell
  const panel = el('aside', 'wt-dev');
  panel.setAttribute('aria-label', 'Dev tools');
  panel.hidden = true;
  const head = el('div', 'wt-dev-head');
  const title = el('h2', '', 'Dev tools ');
  title.appendChild(el('small', '', `v${ctx.version}`));
  const closeBtn = el('button', '', '×');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Close dev tools');
  closeBtn.addEventListener('click', () => close());
  head.append(title, closeBtn);
  const tabBar = el('div', 'wt-dev-tabs');
  tabBar.setAttribute('role', 'tablist');
  const body = el('div', 'wt-dev-body');
  body.setAttribute('role', 'tabpanel');
  panel.append(head, tabBar, body);

  let current = TABS[0];
  let cleanup: (() => void) | null = null;
  const tabButtons = TABS.map((tab) => {
    const b = el('button', '', tab.label);
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.addEventListener('click', () => show(tab));
    tabBar.appendChild(b);
    return b;
  });
  function show(tab: DevTab): void {
    cleanup?.();
    current = tab;
    TABS.forEach((t, i) => tabButtons[i].setAttribute('aria-selected', String(t === tab)));
    // Keep the chosen tab in view when the row scrolls sideways (narrow phones).
    const b = tabButtons[TABS.indexOf(tab)], at = b.offsetLeft - tabBar.offsetLeft;
    if (at < tabBar.scrollLeft) tabBar.scrollLeft = at;
    else if (at + b.offsetWidth > tabBar.scrollLeft + tabBar.clientWidth) tabBar.scrollLeft = at + b.offsetWidth - tabBar.clientWidth;
    body.replaceChildren();
    cleanup = tab.mount(body, ctx, dev);
  }
  function open(): void {
    if (!panel.hidden) return;
    panel.hidden = false;
    badge.setAttribute('aria-expanded', 'true');
    show(current);
  }
  function close(): void {
    if (panel.hidden) return;
    panel.hidden = true;
    badge.setAttribute('aria-expanded', 'false');
    cleanup?.();
    cleanup = null;
  }

  // § overlays switched by flags
  const overlay = createPerfOverlay(dev);
  const safe = el('div', 'wt-dev-safe');
  const apply = (): void => {
    overlay.show(dev.flags.on('perfOverlay'));
    safe.hidden = !dev.flags.on('safeArea');
    ctx.view.setChunkBorders(dev.flags.on('chunkBorders'));
  };
  const unlisten = dev.flags.listen(apply);
  apply();

  ctx.parent.append(safe, overlay.root, badge, panel);
  return {
    open, close,
    isOpen: () => !panel.hidden,
    remove() { close(); unlisten(); overlay.show(false); ctx.view.setChunkBorders(false); for (const n of [safe, overlay.root, badge, panel, style]) n.remove(); },
  };
}
