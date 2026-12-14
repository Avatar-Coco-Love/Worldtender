// § dev boot: the small always-loaded part of the dev tools (devtools.md "Opening and safety"). It records the
// log and frame times from page start, watches the three ways in (`?dev`, five taps on the version, the backtick
// key) and loads the panel (src/dev/panel.ts, its own chunk) only when dev mode is on. `sim` never imports this.
import { createFlags, defaultStore, type Flags } from './flags';
import { createLogStore, describe, type LogLevel, type LogStore } from './log-store';
import { createPerfMeter, type PerfMeter } from './perf-meter';
import type { SceneHandle } from '../render/scene';
import type { Command, GameState } from '../sim/state';
import type { MoveConfig } from '../sim/path';
import type { GameMap } from '../world/map-load';

export const DEV_KEY = 'wt.dev';
export const DEV_TAPS = { need: 5, withinMs: 3000 };

export interface DevContext {
  version: string;
  parent: HTMLElement;
  view: SceneHandle;
  /** A one-line summary of the game state, stored with each log line. */
  snapshot(): string;
  /** The game the tabs read and change: changes go through sim commands only (`send`). */
  game: { state: GameState; map: GameMap; move: MoveConfig; send(cmd: Command): void };
}

export interface DevHandle {
  flags: Flags;
  log: LogStore;
  perf: PerfMeter;
  /** True once the panel chunk has loaded. */
  loaded: boolean;
  active(): boolean;
  open(): Promise<void>;
  close(): void;
  toggle(): Promise<void>;
  /** Leaves dev mode: hides the badge, panel and overlays, and forgets it across reloads. */
  leave(): void;
  note(level: LogLevel, text: string): void;
}

/** The panel chunk's side: what boot calls once it has loaded. */
export interface DevUi { open(): void; close(): void; isOpen(): boolean; remove(): void }

/** Taps still needed after this one (0 = open now): the last `need` taps must fall within `withinMs`. */
export function tapsLeft(taps: number[], now: number, need = DEV_TAPS.need, withinMs = DEV_TAPS.withinMs): number {
  taps.push(now);
  while (taps.length && now - taps[0] > withinMs) taps.shift();
  if (taps.length < need) return need - taps.length;
  taps.length = 0;
  return 0;
}

export function tapsReached(taps: number[], now: number, need = DEV_TAPS.need, withinMs = DEV_TAPS.withinMs): boolean {
  return tapsLeft(taps, now, need, withinMs) === 0;
}

/** Shown on the version while tapping, from the second tap: "3 more taps for dev tools". */
export function tapHint(left: number, need = DEV_TAPS.need): string {
  if (left <= 0 || left >= need - 1) return '';
  return `${left} more tap${left === 1 ? '' : 's'} for dev tools`;
}

/** `?dev`, `?dev=1` or `&dev` in the query turn dev mode on; `?dev=0` leaves it. */
export function devFromQuery(search: string): boolean | null {
  const q = new URLSearchParams(search);
  if (!q.has('dev')) return null;
  return q.get('dev') !== '0';
}

function readStored(): boolean {
  try { return defaultStore()?.getItem(DEV_KEY) === '1'; } catch { return false; }
}
function writeStored(on: boolean): void {
  try { const s = globalThis.localStorage; if (on) s?.setItem(DEV_KEY, '1'); else s?.removeItem(DEV_KEY); } catch { /* session only */ }
}

// § start
export function startDev(ctx: DevContext): DevHandle {
  const t0 = performance.now();
  const log = createLogStore();
  const perf = createPerfMeter();
  const flags = createFlags();
  const now = (): number => (performance.now() - t0) / 1000;
  const note = (level: LogLevel, text: string): void => {
    let state = '';
    try { state = ctx.snapshot(); } catch { state = '?'; }
    log.add(level, text, now(), state);
  };

  // § capture: console warnings and errors (still printed), uncaught errors and rejected promises.
  for (const level of ['warn', 'error'] as const) {
    const original = console[level].bind(console);
    console[level] = (...args: unknown[]) => { note(level, args.map(describe).join(' ')); original(...args); };
  }
  window.addEventListener('error', (e) => note('error', e.error ? describe(e.error) : e.message));
  window.addEventListener('unhandledrejection', (e) => note('error', `Unhandled rejection: ${describe(e.reason)}`));

  // § panel: loaded on first use, then kept.
  let on = false;
  let ui: DevUi | null = null;
  let loading: Promise<DevUi> | null = null;
  const load = (): Promise<DevUi> => {
    loading ??= import('./panel').then((m) => {
      ui = m.mountDev(ctx, handle);
      handle.loaded = true;
      return ui;
    });
    return loading;
  };
  const activate = async (): Promise<DevUi> => {
    if (!on) { on = true; writeStored(true); note('info', 'Dev mode on'); }
    return load();
  };

  const handle: DevHandle = {
    flags, log, perf, loaded: false,
    active: () => on,
    async open() { (await activate()).open(); },
    close() { ui?.close(); },
    async toggle() { if (ui?.isOpen()) ui.close(); else await handle.open(); },
    leave() {
      if (!on) return;
      on = false;
      writeStored(false);
      ui?.remove();
      ui = null;
      loading = null;
      note('info', 'Dev mode off');
    },
    note,
  };

  // § ways in
  const query = devFromQuery(location.search);
  if (query === false) writeStored(false);
  if (query === true) void handle.open();
  else if (readStored()) void activate(); // badge only; the panel opens on a tap

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '`') { e.preventDefault(); void handle.toggle(); }
    else if (e.key === 'Escape' && ui?.isOpen()) handle.close();
  });
  // pointerup, not click: iPhone Safari sends no click to the page for a tap on plain text (B-013).
  const taps: number[] = [];
  let hintTimer = 0;
  document.addEventListener('pointerup', (e) => {
    if (e.button > 0) return;
    const el = (e.target as Element | null)?.closest?.('.wt-version');
    if (!el) return;
    const left = tapsLeft(taps, performance.now());
    el.setAttribute('data-hint', tapHint(left));
    clearTimeout(hintTimer);
    hintTimer = window.setTimeout(() => el.setAttribute('data-hint', ''), DEV_TAPS.withinMs);
    if (left === 0) void handle.open();
  });
  return handle;
}
