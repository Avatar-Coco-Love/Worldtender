// § map tab (dev T3, systems/map.md step 4): the grid as a flat map with layers, a tile inspector with "Look here",
// the water-level slider (the `setWaterLevel` sim command; the 3D water and the map follow) and the chunk-border
// flag. Tap, click or arrow keys pick a tile; Enter looks there. Step 5 (D-062, D-063): the Seen layer, "Reveal all"
// (the T4 cheat) and opening or closing the picked tile's zone, all sim commands. M3 step 1 (D-072): resource nodes
// drawn as dots (dim when empty), and Fill pack, Empty pack, Regrow all. M4 (Build 38): Fill meters; Build 47: Low meters (suit, water, food at 20).
// Build 41 (D-105): the walk-speed slider (the `setWalkBoost` sim command), a multiplier on the design speed.
import { CHUNK, floodedCount, isClosed, tileOf } from '../sim/grid';
import { seenCount } from '../sim/reveal';
import { WALK_BOOST, waterRange } from '../sim/dev';
import { walkSpeedOf } from '../sim/path';
import { LAYERS, paintLayer, tileInfo, tileRange, type Layer } from './map-draw';
import type { DevTab } from './panel';

/** Picture size in canvas pixels (the grid is scaled up without smoothing, then lines drawn over it). */
const SIZE = 384;
const ME = 'p1';
/** Node dot colours on the map (dev-only picks, D-072). */
const NODE_DOT: Record<string, string> = { stone: '#d9dcd6', metal: '#d0703f', fibre: '#c9e07a' };

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}
function button(text: string, onClick: () => void): HTMLButtonElement {
  const b = el('button', '', text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

export const mapTab: DevTab = {
  id: 'map',
  label: 'Map',
  mount(body, ctx, dev) {
    const { state, map, move, send } = ctx.game;
    const g = map.grid, range = tileRange(g), wr = waterRange(g);
    let layer: Layer = 'height';
    let sel = tileOf(g, state.players[0]?.x ?? 0, state.players[0]?.z ?? 0);
    const root = el('div', 'wt-dev-map');

    // § water: slider, readout, reset
    const water = el('div', 'wt-dev-water');
    const readout = el('div', 'wt-dev-water-text');
    readout.setAttribute('aria-live', 'polite');
    const slider = el('input');
    slider.type = 'range';
    slider.min = wr.min.toFixed(1); slider.max = wr.max.toFixed(1); slider.step = '0.1';
    slider.setAttribute('aria-label', 'Water level');
    const setLevel = (level: number): void => send({ type: 'setWaterLevel', player: ME, level });
    slider.addEventListener('input', () => setLevel(Number(slider.value)));
    const reset = button('Reset water', () => setLevel(map.recipe.waterLevel));
    water.append(readout, slider, reset);

    // § speed: walk-speed multiplier (D-105); the readout follows the player, so it shows the boost from config too
    const speed = el('div', 'wt-dev-water');
    const speedText = el('div', 'wt-dev-speed-text');
    speedText.setAttribute('aria-live', 'polite');
    const speedSlider = el('input');
    speedSlider.type = 'range';
    speedSlider.min = String(WALK_BOOST.min); speedSlider.max = String(WALK_BOOST.max); speedSlider.step = '0.25';
    speedSlider.setAttribute('aria-label', 'Walk speed');
    const setBoost = (boost: number): void => send({ type: 'setWalkBoost', player: ME, boost });
    speedSlider.addEventListener('input', () => setBoost(Number(speedSlider.value)));
    const speedReset = button('Reset speed', () => setBoost(move.speedBoost ?? 1));
    speed.append(speedText, speedSlider, speedReset);
    let shownBoost = NaN;

    // § layers
    const layers = el('div', 'wt-dev-actions');
    layers.setAttribute('role', 'radiogroup');
    layers.setAttribute('aria-label', 'Map layer');
    const layerButtons = LAYERS.map((l) => {
      const b = button(l.label, () => { layer = l.id; paintButtons(); dirty = true; });
      b.setAttribute('role', 'radio');
      layers.appendChild(b);
      return b;
    });
    const paintButtons = (): void => LAYERS.forEach((l, i) => layerButtons[i].setAttribute('aria-checked', String(l.id === layer)));
    paintButtons();

    // § picture and inspector
    const row = el('div', 'wt-dev-map-row');
    const canvas = el('canvas');
    canvas.width = canvas.height = SIZE;
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Map: tap a tile to inspect it; arrow keys move, Enter looks there');
    const side = el('div', 'wt-dev-map-side');
    const info = el('div', 'wt-dev-grid wt-dev-tile');
    const lookBtn = button('Look here', () => lookHere());
    const borders = el('button', '', '');
    borders.type = 'button';
    borders.setAttribute('role', 'switch');
    borders.setAttribute('aria-label', 'Chunk borders');
    const paintBorders = (): void => {
      const on = dev.flags.on('chunkBorders');
      borders.setAttribute('aria-checked', String(on));
      borders.textContent = `Borders ${on ? 'on' : 'off'}`;
    };
    borders.addEventListener('click', () => dev.flags.set('chunkBorders', !dev.flags.on('chunkBorders')));
    const unlisten = dev.flags.listen(paintBorders);
    paintBorders();
    side.append(lookBtn, borders, water, speed);
    row.append(canvas, side);
    // § reveal and zones: the T4 cheat and a zone switch for the picked tile (what a stage will do).
    const me = () => state.players.find((p) => p.id === ME);
    const seenOf = (): Uint8Array => me()?.seen ?? new Uint8Array(0);
    const cheats = el('div', 'wt-dev-actions');
    const revealBtn = button('Reveal all', () => { send({ type: 'revealAll', player: ME }); dev.note('info', 'Reveal all'); });
    const zoneBtn = button('Open zone', () => {
      const z = g.zone[sel.tz * g.w + sel.tx];
      if (!z) return;
      const open = isClosed(g, sel.tx, sel.tz);
      send({ type: 'setZoneOpen', player: ME, zone: z, open });
      dev.note('info', `${open ? 'Opened' : 'Closed'} ${map.recipe.zones[z - 1]?.name ?? `zone ${z}`}`);
    });
    const fillBtn = button('Fill pack', () => { send({ type: 'fillPack', player: ME }); dev.note('info', 'Fill pack'); });
    const emptyBtn = button('Empty pack', () => { send({ type: 'emptyPack', player: ME }); dev.note('info', 'Empty pack'); });
    const regrowBtn = button('Regrow all', () => { send({ type: 'regrowAll', player: ME }); dev.note('info', 'Regrow all nodes'); });
    const freeBtn = button('Free build', () => {
      const on = !state.freeBuild;
      send({ type: 'setFreeBuild', player: ME, on });
      syncFree();
      dev.note('info', `Free build ${on ? 'on' : 'off'}`);
    });
    /** The button follows the world: on in a free world (the title's Free build) and disabled there (D-094). */
    const syncFree = (): void => {
      const text = state.freeBuild ? 'Free build: on' : 'Free build';
      if (freeBtn.textContent !== text) freeBtn.textContent = text;
      freeBtn.setAttribute('aria-pressed', String(state.freeBuild));
      freeBtn.disabled = state.mode === 'free';
    };
    syncFree();
    const clearBtn = button('Clear buildings', () => { send({ type: 'clearBuildings', player: ME }); dev.note('info', 'Clear buildings'); });
    const metersBtn = button('Fill meters', () => { send({ type: 'fillMeters', player: ME }); dev.note('info', 'Fill meters'); });
    const lowBtn = button('Low meters', () => { send({ type: 'lowMeters', player: ME }); dev.note('info', 'Low meters (20)'); });
    cheats.append(revealBtn, zoneBtn, fillBtn, emptyBtn, regrowBtn, freeBtn, clearBtn, metersBtn, lowBtn);
    root.append(layers, row, info, cheats);
    body.appendChild(root);

    const lookHere = (): void => {
      const x = g.x0 + (sel.tx + 0.5) * g.tile, z = g.z0 + (sel.tz + 0.5) * g.tile;
      ctx.view.lookAt(x, z);
      dev.note('info', `Look at tile ${sel.tx}, ${sel.tz}`);
    };
    const pick = (tx: number, tz: number): void => {
      sel = { tx: Math.min(g.w - 1, Math.max(0, tx)), tz: Math.min(g.h - 1, Math.max(0, tz)) };
      shown = '';
    };
    canvas.addEventListener('click', (e) => {
      const r = canvas.getBoundingClientRect();
      pick(Math.floor(((e.clientX - r.left) / r.width) * g.w), Math.floor(((e.clientY - r.top) / r.height) * g.h));
    });
    canvas.addEventListener('keydown', (e) => {
      const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (d[e.key]) { e.preventDefault(); e.stopPropagation(); pick(sel.tx + d[e.key][0], sel.tz + d[e.key][1]); }
      else if (e.key === 'Enter') { e.preventDefault(); lookHere(); }
    });

    // § draw: repaint the layer when it or the water changes; overlays (chunks, explorer, pick) every frame.
    const tiles = el('canvas');
    tiles.width = g.w; tiles.height = g.h;
    const tctx = tiles.getContext('2d')!, c2 = canvas.getContext('2d')!;
    const img = tctx.createImageData(g.w, g.h);
    const sx = SIZE / g.w, sz = SIZE / g.h;
    let dirty = true, drawnLevel = NaN, shown = '', raf = 0, drawnSeen = -1, drawnClosed = '';
    const draw = (): void => {
      const level = state.water.level, seen = seenOf(), nSeen = seenCount(seen);
      const closedKey = Array.from(g.closed.subarray(0, map.recipe.zones.length + 1)).join('');
      if (nSeen !== drawnSeen || closedKey !== drawnClosed) {
        dirty = dirty || (nSeen !== drawnSeen && layer === 'seen') || closedKey !== drawnClosed;
        drawnSeen = nSeen; drawnClosed = closedKey;
        revealBtn.disabled = nSeen === g.w * g.h;
        shown = '';
      }
      if (level !== drawnLevel) {
        drawnLevel = level;
        dirty = true;
        if (document.activeElement !== slider) slider.value = String(level);
        readout.textContent = `Water ${level.toFixed(1)} m\n${floodedCount(g, level).toLocaleString('en')} tiles flooded`;
      }
      if (dirty) { paintLayer(img.data, map, layer, level, move, range, seen); tctx.putImageData(img, 0, 0); dirty = false; }
      c2.imageSmoothingEnabled = false;
      c2.drawImage(tiles, 0, 0, SIZE, SIZE);
      c2.strokeStyle = 'rgba(233,180,76,.7)';
      c2.lineWidth = 1;
      c2.beginPath();
      for (let t = CHUNK; t < g.w; t += CHUNK) { c2.moveTo(t * sx, 0); c2.lineTo(t * sx, SIZE); }
      for (let t = CHUNK; t < g.h; t += CHUNK) { c2.moveTo(0, t * sz); c2.lineTo(SIZE, t * sz); }
      c2.stroke();
      for (const n of state.nodes) {
        c2.fillStyle = NODE_DOT[n.type] ?? '#fff';
        c2.globalAlpha = n.amount > 0 ? 1 : 0.35;
        c2.fillRect((n.x - g.x0) / g.tile * sx - 2, (n.z - g.z0) / g.tile * sz - 2, 4, 4);
      }
      c2.globalAlpha = 1;
      for (const p of state.players) {
        const at = tileOf(g, p.x, p.z);
        c2.fillStyle = '#ff5a3c';
        c2.beginPath(); c2.arc((at.tx + 0.5) * sx, (at.tz + 0.5) * sz, 5, 0, Math.PI * 2); c2.fill();
      }
      c2.strokeStyle = '#fff';
      c2.lineWidth = 2;
      c2.strokeRect(sel.tx * sx - 2, sel.tz * sz - 2, sx + 4, sz + 4);
      const key = `${sel.tx},${sel.tz},${level}`;
      if (key !== shown) {
        shown = key;
        info.replaceChildren(...tileInfo(map, move, level, sel.tx, sel.tz, seen).flatMap(([k, v]) => [el('span', '', k), el('b', '', v)]));
        const z = g.zone[sel.tz * g.w + sel.tx];
        zoneBtn.disabled = !z;
        zoneBtn.textContent = z && isClosed(g, sel.tx, sel.tz) ? 'Open zone' : 'Close zone';
      }
      syncFree();
      const boost = me()?.boost ?? move.speedBoost ?? 1;
      if (boost !== shownBoost) {
        shownBoost = boost;
        if (document.activeElement !== speedSlider) speedSlider.value = String(boost);
        speedText.textContent = `Walk ×${boost} (${walkSpeedOf(move, boost).toFixed(1)} m/s)`;
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); unlisten(); };
  },
};
