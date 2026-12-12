// § log store: a ring of the latest log lines (devtools.md tab 11). Pure: no DOM; the boot code feeds it.
export type LogLevel = 'info' | 'warn' | 'error';

export interface LogEntry {
  /** Seconds since the page started. */
  t: number;
  level: LogLevel;
  text: string;
  /** The game state at that moment, as a short summary. */
  state: string;
}

export const LOG_LIMIT = 200;
export const LOG_TEXT_MAX = 300;

export interface LogStore {
  add(level: LogLevel, text: string, t: number, state: string): void;
  /** Oldest first. */
  entries(): LogEntry[];
  clear(): void;
  counts(): Record<LogLevel, number>;
  listen(fn: () => void): () => void;
}

export function createLogStore(limit = LOG_LIMIT): LogStore {
  const lines: LogEntry[] = [];
  const counts: Record<LogLevel, number> = { info: 0, warn: 0, error: 0 };
  const listeners = new Set<() => void>();
  return {
    add(level, text, t, state) {
      const short = text.length > LOG_TEXT_MAX ? `${text.slice(0, LOG_TEXT_MAX - 1)}…` : text;
      lines.push({ t, level, text: short, state });
      if (lines.length > limit) lines.splice(0, lines.length - limit);
      counts[level]++;
      for (const fn of listeners) fn();
    },
    entries: () => lines.slice(),
    clear() { lines.length = 0; counts.info = counts.warn = counts.error = 0; for (const fn of listeners) fn(); },
    counts: () => ({ ...counts }),
    listen(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}

/** One line per entry, for "Copy log": `12.3s ERROR text [state]`. */
export function formatLog(entries: LogEntry[]): string {
  return entries.map((e) => `${e.t.toFixed(1)}s ${e.level.toUpperCase()} ${e.text} [${e.state}]`).join('\n');
}

/** Any thrown value or console argument as short text. */
export function describe(value: unknown): string {
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (typeof value === 'string') return value;
  try { return JSON.stringify(value) ?? String(value); } catch { return String(value); }
}
