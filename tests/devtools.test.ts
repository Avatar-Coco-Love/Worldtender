// § dev tools T1: flags, log store, perf meter, ways in, and the panel staying out of the main chunk.
import { describe, expect, it } from 'vitest';
import { createFlags, parseFlags, FLAGS, FLAGS_KEY, type FlagDef } from '../src/dev/flags';
import { createLogStore, formatLog, LOG_TEXT_MAX } from '../src/dev/log-store';
import { createPerfMeter, PERF } from '../src/dev/perf-meter';
import { devFromQuery, tapHint, tapsLeft, tapsReached } from '../src/dev/boot';
import { assertNone, read, walk } from './files';

const DEFS: FlagDef[] = [{ id: 'a', label: 'A', about: '', default: false }, { id: 'b', label: 'B', about: '', default: true }];
const memory = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m };
};

describe('flags', () => {
  it('data defines unique ids with labels', () => {
    const ids = FLAGS.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(FLAGS.every((f) => f.label && f.about && typeof f.default === 'boolean')).toBe(true);
  });
  it('parse keeps known booleans, defaults the rest, survives junk', () => {
    expect(parseFlags('{"a":true,"b":"yes","z":true}', DEFS)).toEqual({ a: true, b: true });
    expect(parseFlags('not json', DEFS)).toEqual({ a: false, b: true });
    expect(parseFlags('[1]', DEFS)).toEqual({ a: false, b: true });
    expect(parseFlags(null, DEFS)).toEqual({ a: false, b: true });
  });
  it('set stores, notifies once, ignores unknown ids', () => {
    const store = memory();
    const flags = createFlags(store, DEFS);
    const seen: string[] = [];
    flags.listen((id, v) => seen.push(`${id}=${v}`));
    flags.set('a', true); flags.set('a', true); flags.set('nope', true);
    expect(seen).toEqual(['a=true']);
    expect(createFlags(store, DEFS).on('a')).toBe(true);
    expect(JSON.parse(store.m.get(FLAGS_KEY)!)).toEqual({ a: true, b: true });
  });
  it('blocked storage still works for the session', () => {
    const blocked = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
    const flags = createFlags(blocked, DEFS);
    expect(flags.on('b')).toBe(true);
    flags.set('b', false);
    expect(flags.on('b')).toBe(false);
  });
});

describe('log store', () => {
  it('keeps the newest lines, counts all, shortens long text', () => {
    const log = createLogStore(3);
    for (let i = 0; i < 5; i++) log.add(i === 4 ? 'error' : 'info', `line ${i}`, i, 'tick 0');
    expect(log.entries().map((e) => e.text)).toEqual(['line 2', 'line 3', 'line 4']);
    expect(log.counts()).toEqual({ info: 4, warn: 0, error: 1 });
    log.add('warn', 'x'.repeat(1000), 5, '');
    expect(log.entries().at(-1)!.text.length).toBe(LOG_TEXT_MAX);
    expect(formatLog(log.entries().slice(0, 1))).toBe('3.0s INFO line 3 [tick 0]');
    log.clear();
    expect(log.entries()).toEqual([]);
  });
});

describe('perf meter', () => {
  it('median, p95 and fps over the ring; pauses skipped; long frames listed', () => {
    const m = createPerfMeter(10);
    for (let i = 0; i < 20; i++) m.record(i < 10 ? 100 : 16, 1, 2, i);
    m.record(5000, 0, 0, 21); // hidden tab gap: not a frame
    m.record(0, 0, 0, 22);
    const s = m.stats();
    expect(s.frames).toBe(10);
    expect(s.median).toBeCloseTo(16);
    expect(s.fps).toBeCloseTo(62.5);
    expect(s.sim).toBeCloseTo(1);
    expect(s.render).toBeCloseTo(2);
    expect(s.longFrames).toBe(10);
    expect(m.longs().length).toBe(10);
    m.record(40, 0, 0, 23);
    expect(m.history().at(-1)).toBeCloseTo(40);
    expect(m.stats().p95).toBeCloseTo(40);
  });
  it('keeps at most PERF.longKept long frames', () => {
    const m = createPerfMeter();
    for (let i = 0; i < 50; i++) m.record(PERF.longMs + 1, 0, 0, i);
    expect(m.longs().length).toBe(PERF.longKept);
  });
});

describe('ways in', () => {
  it('five taps within the window, not slower', () => {
    const taps: number[] = [];
    expect([0, 500, 1000, 1500].map((t) => tapsReached(taps, t))).toEqual([false, false, false, false]);
    expect(tapsReached(taps, 2000)).toBe(true);
    const slow: number[] = [];
    expect([0, 1000, 2000, 3000, 4000].some((t) => tapsReached(slow, t))).toBe(false);
  });
  it('counts down from the second tap, then resets', () => {
    const taps: number[] = [];
    const left = [0, 100, 200, 300, 400].map((t) => tapsLeft(taps, t));
    expect(left).toEqual([4, 3, 2, 1, 0]);
    expect(left.map((n) => tapHint(n))).toEqual(['', '3 more taps for dev tools', '2 more taps for dev tools', '1 more tap for dev tools', '']);
    expect(taps.length).toBe(0);
  });
  it('?dev turns on, ?dev=0 off, nothing leaves it alone', () => {
    expect(devFromQuery('?dev')).toBe(true);
    expect(devFromQuery('?x=1&dev=1')).toBe(true);
    expect(devFromQuery('?dev=0')).toBe(false);
    expect(devFromQuery('')).toBeNull();
  });
  it('the panel loads only through import() in boot.ts', () => {
    // The viewer (T2) is panel code too; the gallery page is its own entry and may import it.
    const lazy = /from\s+['"][^'"]*dev\/(panel|tab-|style|viewer)/;
    const problems = walk('src').filter((f) => /\.ts$/.test(f) && !/^src\/dev\/(panel|tab-|style|viewer|gallery)/.test(f))
      .filter((f) => lazy.test(read(f)) || (f === 'src/dev/boot.ts' && /from\s+['"]\.\/(panel|tab-|style|viewer)/.test(read(f))))
      .map((f) => `${f} imports panel code statically (it must stay in its own chunk)`);
    if (/asset-catalog/.test(read('src/main.ts')) || /asset-catalog/.test(read('src/render/scene.ts'))) {
      problems.push('the game imports the asset catalog (it belongs to the viewer chunk)');
    }
    if (!/import\(\s*['"]\.\/panel['"]\s*\)/.test(read('src/dev/boot.ts'))) problems.push('boot.ts no longer loads ./panel with import()');
    assertNone(problems);
  });
});
