// § perf meter: frame, sim and render times in a fixed ring (devtools.md tab 9). Pure and cheap: the game loop
// calls record() every frame (three numbers into typed arrays); stats() runs only when an overlay asks.
export const PERF = {
  /** Frames kept: about 4 s at 60 fps. */
  size: 240,
  /** A frame longer than this is logged as long. */
  longMs: 50,
  /** Gaps longer than this are a pause (hidden tab, breakpoint), not a frame. */
  gapMs: 1000,
  longKept: 20,
};

export interface PerfStats { frames: number; median: number; p95: number; fps: number; sim: number; render: number; longFrames: number }

export interface PerfMeter {
  record(frameMs: number, simMs: number, renderMs: number, t: number): void;
  stats(): PerfStats;
  /** Frame times oldest first, for the graph. */
  history(): number[];
  /** The latest long frames: page time in seconds and length in ms. */
  longs(): { t: number; ms: number }[];
}

export function createPerfMeter(size = PERF.size): PerfMeter {
  const frame = new Float32Array(size), sim = new Float32Array(size), render = new Float32Array(size);
  let next = 0, count = 0, longTotal = 0;
  const longs: { t: number; ms: number }[] = [];
  const recent = (a: Float32Array): number[] => {
    const out: number[] = [];
    for (let i = count; i > 0; i--) out.push(a[(next - i + size) % size]);
    return out;
  };
  const mean = (a: Float32Array): number => { let s = 0; for (let i = 0; i < count; i++) s += a[i]; return count ? s / count : 0; };
  return {
    record(frameMs, simMs, renderMs, t) {
      if (!(frameMs > 0) || frameMs > PERF.gapMs) return;
      frame[next] = frameMs; sim[next] = simMs; render[next] = renderMs;
      next = (next + 1) % size;
      count = Math.min(size, count + 1);
      if (frameMs > PERF.longMs) {
        longTotal++;
        longs.push({ t, ms: frameMs });
        if (longs.length > PERF.longKept) longs.shift();
      }
    },
    stats() {
      const sorted = recent(frame).sort((a, b) => a - b);
      const pick = (f: number): number => sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * f))] : 0;
      const median = pick(0.5);
      return { frames: count, median, p95: pick(0.95), fps: median > 0 ? 1000 / median : 0,
        sim: mean(sim), render: mean(render), longFrames: longTotal };
    },
    history: () => recent(frame),
    longs: () => longs.slice(),
  };
}
