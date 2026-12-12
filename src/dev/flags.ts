// § flags: feature flags (devtools.md tab 12). Definitions are data (src/data/flags.json); values live in
// localStorage `wt.flags` (every access in try/catch). Game code reads `flags.on(id)`; only dev mode changes them.
import FLAG_DEFS from '../data/flags.json';

export interface FlagDef { id: string; label: string; about: string; default: boolean }
export const FLAGS: FlagDef[] = FLAG_DEFS;
export const FLAGS_KEY = 'wt.flags';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
export function defaultStore(): Store | null {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

export interface Flags {
  on(id: string): boolean;
  set(id: string, value: boolean): void;
  /** Called after every change with the flag id and its new value. Returns an unsubscribe function. */
  listen(fn: (id: string, value: boolean) => void): () => void;
  all(): Record<string, boolean>;
}

/** Stored values for known flags only; unknown ids and non-boolean values fall back to each flag's default. */
export function parseFlags(raw: string | null | undefined, defs: FlagDef[] = FLAGS): Record<string, boolean> {
  let stored: Record<string, unknown> = {};
  try { const v = raw ? JSON.parse(raw) : {}; if (v && typeof v === 'object' && !Array.isArray(v)) stored = v; } catch { /* corrupt: defaults */ }
  return Object.fromEntries(defs.map((d) => [d.id, typeof stored[d.id] === 'boolean' ? stored[d.id] as boolean : d.default]));
}

export function createFlags(store: Store | null = defaultStore(), defs: FlagDef[] = FLAGS): Flags {
  let raw: string | null = null;
  try { raw = store?.getItem(FLAGS_KEY) ?? null; } catch { /* blocked storage: defaults */ }
  const values = parseFlags(raw, defs);
  const listeners = new Set<(id: string, value: boolean) => void>();
  return {
    on: (id) => values[id] === true,
    set(id, value) {
      if (!(id in values) || values[id] === value) return;
      values[id] = value;
      try { store?.setItem(FLAGS_KEY, JSON.stringify(values)); } catch { /* kept for this session only */ }
      for (const fn of listeners) fn(id, value);
    },
    listen(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    all: () => ({ ...values }),
  };
}
