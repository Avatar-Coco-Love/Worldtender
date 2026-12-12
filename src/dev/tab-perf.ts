// § performance tab and overlay: frame time (median, p95, fps), sim vs render ms, renderer counts, memory where
// the browser shows it, long frames, and the quality switch. Both repaint 4× a second, only while shown.
import type { DevHandle } from './boot';
import type { DevTab } from './panel';

const REPAINT_MS = 250;
/** Graph scale: the top of the graph is this many ms (two 30 fps frames). */
const GRAPH_MAX_MS = 66.7;

function graph(canvas: HTMLCanvasElement, history: number[]): void {
  const g = canvas.getContext('2d');
  if (!g) return;
  const { width: w, height: h } = canvas;
  g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.08)';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,.35)'; // 16.7 ms and 33.3 ms lines (60 and 30 fps)
  for (const ms of [16.7, 33.3]) { const y = h - (ms / GRAPH_MAX_MS) * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  const n = Math.min(history.length, w);
  for (let i = 0; i < n; i++) {
    const ms = history[history.length - n + i];
    g.fillStyle = ms > 33.4 ? '#ff8f7a' : ms > 16.8 ? '#f0c96a' : '#8fd19e';
    const bar = Math.min(h, (ms / GRAPH_MAX_MS) * h);
    g.fillRect(w - n + i, h - bar, 1, bar);
  }
}

const line = (dev: DevHandle): string => {
  const s = dev.perf.stats();
  return `${s.median.toFixed(1)} ms · ${Math.round(s.fps)} fps · p95 ${s.p95.toFixed(1)} ms`;
};

// § overlay
export function createPerfOverlay(dev: DevHandle): { root: HTMLElement; show(on: boolean): void } {
  const root = document.createElement('div');
  root.className = 'wt-dev-perf';
  root.hidden = true;
  root.setAttribute('aria-hidden', 'true');
  const text = document.createElement('div');
  const canvas = document.createElement('canvas');
  canvas.width = 120; canvas.height = 30;
  root.append(text, canvas);
  let timer = 0;
  const paint = (): void => { text.textContent = line(dev); graph(canvas, dev.perf.history()); };
  return {
    root,
    show(on) {
      root.hidden = !on;
      clearInterval(timer);
      timer = 0;
      if (on) { paint(); timer = window.setInterval(paint, REPAINT_MS); }
    },
  };
}

// § tab
export const perfTab: DevTab = {
  id: 'perf',
  label: 'Performance',
  mount(body, ctx, dev) {
    const grid = document.createElement('div');
    grid.className = 'wt-dev-grid';
    const canvas = document.createElement('canvas');
    canvas.width = 240; canvas.height = 60;
    canvas.style.width = '100%';
    canvas.style.maxWidth = '360px';
    const actions = document.createElement('div');
    actions.className = 'wt-dev-actions';
    const quality = document.createElement('button');
    quality.type = 'button';
    quality.addEventListener('click', () => {
      ctx.view.setQuality(ctx.view.quality === 'high' ? 'low' : 'high');
      dev.note('info', `Quality ${ctx.view.quality}`);
      paint();
    });
    actions.appendChild(quality);
    const longs = document.createElement('ul');
    longs.className = 'wt-dev-log';
    body.append(grid, canvas, actions, longs);

    const paint = (): void => {
      const s = dev.perf.stats();
      const info = ctx.view.renderer.info;
      const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
      const rows: [string, string][] = [
        ['Frame', line(dev)],
        ['Sim / render', `${s.sim.toFixed(2)} / ${s.render.toFixed(2)} ms`],
        ['Draw calls', String(info.render.calls)],
        ['Triangles', info.render.triangles.toLocaleString('en')],
        ['Geometries', String(info.memory.geometries)],
        ['Textures', String(info.memory.textures)],
        ['Memory', mem ? `${(mem.usedJSHeapSize / 1048576).toFixed(0)} MB` : 'not shown by this browser'],
        ['Pixel ratio', ctx.view.renderer.getPixelRatio().toFixed(2)],
        ['Long frames', `${s.longFrames} over 50 ms`],
      ];
      grid.replaceChildren(...rows.flatMap(([k, v]) => {
        const a = document.createElement('span'); a.textContent = k;
        const b = document.createElement('span'); b.textContent = v;
        return [a, b];
      }));
      graph(canvas, dev.perf.history());
      quality.textContent = `Quality: ${ctx.view.quality === 'high' ? 'HQ' : 'LQ'} (switch)`;
      longs.replaceChildren(...dev.perf.longs().slice(-8).reverse().map((l) => {
        const li = document.createElement('li');
        li.textContent = `${l.t.toFixed(1)}s long frame ${l.ms.toFixed(0)} ms`;
        return li;
      }));
    };
    paint();
    const timer = window.setInterval(paint, REPAINT_MS);
    return () => clearInterval(timer);
  },
};
