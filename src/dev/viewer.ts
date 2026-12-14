// § asset viewer v1 (devtools.md, T2): the thumbnail grid by category, the turntable with light presets, wireframe,
// game angle, triangle and draw-call counts with a budget bar, size, palette swatches, and the palette page.
// Mounted by the dev panel's Assets tab and by the standalone gallery page (tools/gallery.html).
import {
  ASSETS, CATEGORIES, DEFAULT_SEED, LIGHTS, assetById, budgetFor, budgetUse, paletteName, type AssetStats,
} from '../render/asset-catalog';
import { PALETTE } from '../render/materials';
import { MIN_SHAPE_CONTRAST, UI_DARK, contrastRatio, hexString } from '../render/contrast';
import { createStage, renderThumbnails, type Stage } from './viewer-stage';
import { VIEWER_CSS } from './viewer-style';

export interface ViewerState {
  asset: string; light: string; wireframe: boolean; mode: 'orbit' | 'game'; spin: boolean; seed: number;
  stats: AssetStats; budget: number; thumbs: number;
}
export interface ViewerHandle {
  select(id: string): void;
  setLight(id: string): void;
  state(): ViewerState;
  /** Resolves once every thumbnail is drawn. */
  ready: Promise<void>;
  dispose(): void;
}

/** Thumbnail side in CSS pixels. */
const THUMB_PX = 84;
/** The budget bar turns amber from this share of the budget, red over 1. */
const BUDGET_WARN = 0.8;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}
function button(text: string, onClick: () => void, label = ''): HTMLButtonElement {
  const b = el('button', '', text);
  b.type = 'button';
  if (label) b.setAttribute('aria-label', label);
  b.addEventListener('click', onClick);
  return b;
}
function toggle(text: string, onFlip: (on: boolean) => void): { b: HTMLButtonElement; set(on: boolean): void } {
  const b = button(text, () => { const on = b.getAttribute('aria-checked') !== 'true'; set(on); onFlip(on); });
  b.setAttribute('role', 'switch');
  const set = (on: boolean): void => b.setAttribute('aria-checked', String(on));
  set(false);
  return { b, set };
}

let styled = false;
function addStyle(): void {
  if (styled || document.querySelector('style[data-wt-av]')) return;
  const s = el('style');
  s.dataset.wtAv = '';
  s.textContent = VIEWER_CSS;
  document.head.appendChild(s);
  styled = true;
}

export function createViewer(root: HTMLElement, opts: { compact?: boolean } = {}): ViewerHandle {
  addStyle();
  const wrap = el('div', `wt-av${opts.compact ? ' compact' : ''}`);
  const stageBox = el('div', 'wt-av-stage');
  const title = el('div', 'wt-av-title');
  const budget = el('div', 'wt-av-budget');
  const fill = el('div', 'wt-av-fill');
  const budgetText = el('span');
  budget.append(fill, budgetText);
  budget.setAttribute('role', 'meter');
  const facts = el('div', 'wt-av-facts');
  const note = el('p', 'wt-av-note');
  const swatches = el('div', 'wt-av-swatches');
  const lights = el('div', 'wt-av-row wt-av-lights');
  lights.setAttribute('role', 'radiogroup');
  lights.setAttribute('aria-label', 'Lighting');
  const tools = el('div', 'wt-av-row');
  const grid = el('div', 'wt-av-grid');
  const palette = el('div', 'wt-av-palette');
  palette.hidden = true;
  wrap.append(stageBox, title, budget, facts, note, swatches, lights, tools, grid, palette);
  root.appendChild(wrap);

  const stage: Stage = createStage(stageBox);
  let asset = ASSETS[0].id, light = 'day', seed = DEFAULT_SEED, stats: AssetStats | null = null, use = 0, thumbs = 0;

  // § controls
  const lightButtons = LIGHTS.map((l) => {
    const b = button(l.label, () => setLight(l.id));
    b.setAttribute('role', 'radio');
    b.dataset.id = l.id;
    lights.appendChild(b);
    return b;
  });
  const spin = toggle('Spin', (on) => { stage.setSpin(on); sync(); });
  const game = toggle('Game angle', (on) => { stage.setMode(on ? 'game' : 'orbit'); sync(); });
  const wire = toggle('Wireframe', (on) => stage.setWireframe(on));
  const variant = button('Variant', () => { seed += 1; show(); }, 'Next random variant');
  const pal = toggle('Palette', (on) => { palette.hidden = !on; if (on) palette.scrollIntoView({ block: 'nearest' }); });
  tools.append(button('−', () => stage.zoomBy(1.2), 'Zoom out'), button('+', () => stage.zoomBy(1 / 1.2), 'Zoom in'),
    spin.b, game.b, button('Front', () => stage.front(), 'Front view'), wire.b, variant, pal.b);
  const sync = (): void => { spin.set(stage.spin); game.set(stage.mode === 'game'); };
  stage.onChange = sync;

  // § grid by category
  const thumbButtons = new Map<string, HTMLButtonElement>();
  for (const c of CATEGORIES) {
    const defs = ASSETS.filter((a) => a.category === c.id);
    if (!defs.length) continue;
    grid.appendChild(el('h3', '', c.label));
    const row = el('div', 'wt-av-thumbs');
    for (const d of defs) {
      const b = button('', () => select(d.id));
      b.className = 'wt-av-thumb';
      b.dataset.id = d.id;
      const img = el('img');
      img.alt = '';
      img.width = img.height = THUMB_PX;
      b.append(img, el('span', '', d.label));
      row.appendChild(b);
      thumbButtons.set(d.id, b);
    }
    grid.appendChild(row);
  }

  // § palette page: every shared colour against the UI's dark panel and the water.
  palette.appendChild(el('h3', '', 'Palette'));
  palette.appendChild(el('p', '', `Contrast against the UI panel and the water. Under ${MIN_SHAPE_CONTRAST}:1 is marked low.`));
  for (const [name, hex] of Object.entries(PALETTE)) {
    const r = el('div', 'wt-av-pal');
    const chip = el('i');
    chip.style.background = hexString(hex);
    const ui = contrastRatio(hex, UI_DARK), water = contrastRatio(hex, PALETTE.water);
    const tag = (v: number): string => `${v.toFixed(1)}:1${v < MIN_SHAPE_CONTRAST ? ' low' : ''}`;
    r.append(chip, el('b', '', name), el('code', '', hexString(hex)), el('span', '', `UI ${tag(ui)} · water ${tag(water)}`));
    palette.appendChild(r);
  }

  // § show
  function show(): void {
    const def = assetById(asset) ?? ASSETS[0];
    stats = stage.show(def, seed);
    const b = budgetFor(def);
    use = budgetUse(stats, b);
    title.textContent = `${def.label} · ${CATEGORIES.find((c) => c.id === def.category)?.label ?? def.category}` +
      (def.variants ? ` · variant ${seed - DEFAULT_SEED + 1}` : '');
    const tri = stats.triangles + stats.points * 2;
    budgetText.textContent = `Triangles ${tri.toLocaleString('en')} / ${b.triangles.toLocaleString('en')} · ` +
      `Draw calls ${stats.drawCalls} / ${b.drawCalls}${use > 1 ? ' · over budget' : ''}`;
    fill.style.width = `${Math.min(1, use) * 100}%`;
    budget.dataset.level = use > 1 ? 'over' : use > BUDGET_WARN ? 'near' : 'ok';
    budget.setAttribute('aria-valuenow', use.toFixed(2));
    const [w, h, dd] = stats.size;
    facts.textContent = `Size ${w.toFixed(2)} × ${h.toFixed(2)} × ${dd.toFixed(2)} m` +
      (stats.points ? ` · ${stats.points} points` : '');
    note.textContent = def.note ?? '';
    note.hidden = !def.note;
    const names = [...stats.colors.map((c) => ({ hex: c, name: paletteName(c) })),
      ...(def.vertexPalette ?? []).map((k) => ({ hex: PALETTE[k], name: k as string }))];
    swatches.replaceChildren(...names.map(({ hex, name }) => {
      const s = el('span', 'wt-av-swatch');
      const chip = el('i');
      chip.style.background = hexString(hex);
      s.append(chip, document.createTextNode(name ?? hexString(hex)));
      return s;
    }));
    variant.hidden = !def.variants;
    for (const [id, tb] of thumbButtons) tb.setAttribute('aria-pressed', String(id === asset));
  }
  function select(id: string): void {
    if (!assetById(id)) return;
    if (id !== asset) seed = DEFAULT_SEED;
    asset = id;
    show();
  }
  function setLight(id: string): void {
    light = id;
    stage.setLight(id);
    for (const b of lightButtons) b.setAttribute('aria-checked', String(b.dataset.id === id));
  }
  show();
  setLight(light);
  sync();

  let stopped = false;
  const ready = renderThumbnails(ASSETS, THUMB_PX, DEFAULT_SEED, (id, url) => {
    const img = thumbButtons.get(id)?.querySelector('img');
    if (img) { img.src = url; thumbs++; }
  }, () => stopped).catch((e: unknown) => console.warn('Asset thumbnails failed', e));

  return {
    select, setLight, ready,
    state: () => ({ asset, light, wireframe: wire.b.getAttribute('aria-checked') === 'true', mode: stage.mode,
      spin: stage.spin, seed, stats: stats as AssetStats, budget: use, thumbs }),
    dispose() { stopped = true; stage.dispose(); wrap.remove(); },
  };
}
