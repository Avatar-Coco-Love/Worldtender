// § smoke map tab (dev T3, systems/map.md step 4): the Map tab draws the grid, a tap inspects a tile, "Look here"
// moves the camera, arrow keys move the pick, the water slider sends setWaterLevel (the 3D water, the terrain
// chunks and the flooded count follow; with borders on the rebuilt chunks flash). Waits for states, never a time.
const TILE = { tx: 28, tz: 76 }; // 64 m from the spawn (so "Look here" must move the camera), 2 m above the water

/** The dev panel is open on any tab. `check(ok, line)` records a result; `shot` is the screenshot path. */
export async function checkMapTab(page, check, shot) {
  const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 8000 }).then(() => true, () => false);
  await page.getByRole('tab', { name: 'Map' }).click();
  const readout = page.locator('.wt-dev-water-text');
  check(await until(() => /tiles flooded/.test(document.querySelector('.wt-dev-water-text')?.textContent ?? '')),
    'Map tab: no water readout with a flooded count');
  const canvas = page.locator('.wt-dev-map canvas');
  check(await canvas.evaluate((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let lit = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 60) lit++; return lit > d.length / 8; }),
  'Map tab: the map canvas is blank');

  await page.getByRole('switch', { name: 'Chunk borders' }).click();
  check(await until(() => window.__wt.view.chunkInfo().borders), 'Chunk borders switch did not show the 3D borders');

  // § inspect: tap a tile, then look there.
  const box = await canvas.boundingBox();
  const w = await page.evaluate(() => window.__wt.map.grid.w);
  await page.touchscreen.tap(box.x + ((TILE.tx + 0.5) / w) * box.width, box.y + ((TILE.tz + 0.5) / w) * box.height);
  const info = page.locator('.wt-dev-tile');
  check(await until((t) => new RegExp(`Tile\\s*${t.tx}, ${t.tz}`).test(document.querySelector('.wt-dev-tile')?.textContent ?? ''), TILE),
    `tapping the map did not inspect tile ${TILE.tx}, ${TILE.tz} ("${await info.textContent()}")`);
  const text = await info.textContent();
  check(['Height', 'Biome', 'Zone', 'Flooded', 'Depth', 'Walk cost', 'Chunk'].every((k) => text.includes(k)), `inspector lacks a field ("${text}")`);
  await page.getByRole('button', { name: 'Look here' }).click();
  check(await until((t) => { const g = window.__wt.map.grid, f = window.__wt.view.focus();
    return Math.hypot(f.x - (g.x0 + (t.tx + 0.5) * g.tile), f.z - (g.z0 + (t.tz + 0.5) * g.tile)) < 3; }, TILE),
  'Look here did not move the camera to the tile');
  await canvas.focus();
  await page.keyboard.press('ArrowRight');
  check(await until((t) => new RegExp(`Tile\\s*${t.tx + 1}, ${t.tz}`).test(document.querySelector('.wt-dev-tile')?.textContent ?? ''), TILE),
    'ArrowRight on the map did not move the pick');
  await page.keyboard.press('ArrowLeft');

  // § water: raise it to 1 m over the inspected tile with the slider.
  const before = await page.evaluate(() => ({ level: window.__wt.state.water.level, ...window.__wt.view.chunkInfo() }));
  const target = await page.evaluate((t) => { const g = window.__wt.map.grid, W = g.w + 1;
    const c = (x, z) => g.heights[z * W + x];
    return Math.ceil(((c(t.tx, t.tz) + c(t.tx + 1, t.tz) + c(t.tx, t.tz + 1) + c(t.tx + 1, t.tz + 1)) / 4 + 1) * 10) / 10; }, TILE);
  const slider = page.getByRole('slider', { name: 'Water level' });
  await slider.fill(String(target)).catch(() => slider.evaluate((s, v) => { s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); }, String(target)));
  check(await until((v) => Math.abs(window.__wt.state.water.level - v) < 1e-6 && window.__wt.state.devUsed, target),
    `the slider did not set the water to ${target} (level ${await page.evaluate(() => window.__wt.state.water.level)})`);
  check(await until((b) => { const i = window.__wt.view.chunkInfo(); return i.rebuilds > b.rebuilds && i.flashes > b.flashes; }, before),
    'raising the water rebuilt or flashed no terrain chunk');
  check(await until(() => /Flooded\s*yes/.test(document.querySelector('.wt-dev-tile')?.textContent ?? '')),
    'the inspected tile does not show as flooded after the rise');
  check(await until((v) => (document.querySelector('.wt-dev-water-text')?.textContent ?? '').startsWith(`Water ${v.toFixed(1)} m`), target),
    `water readout did not follow ("${await readout.textContent()}")`);

  const small = await page.evaluate(() => [...document.querySelectorAll('.wt-dev button, .wt-dev input, .wt-dev-badge')]
    .map((b) => b.getBoundingClientRect()).filter((r) => r.width > 0 && (r.width < 44 || r.height < 44)).length);
  check(small === 0, `${small} Map tab controls are under 44 px`);
  const wide = await page.evaluate(() => document.querySelector('.wt-dev-body').scrollWidth - document.querySelector('.wt-dev-body').clientWidth);
  check(wide <= 0, `Map tab scrolls sideways by ${wide} px at 390`);
  await page.evaluate(() => { const b = document.querySelector('.wt-dev-body'); b.scrollTop = b.scrollHeight; });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.screenshot({ path: shot });
  const cut = await page.evaluate(layoutProblems);
  check(cut.length === 0, `Map tab at 390×844, scrolled down: ${cut.join('; ')}`);
  // A tiny phone (320×568) and a phone on its side: tabs keep their size, the layer row stays whole (B-015).
  const size = page.viewportSize();
  for (const [width, height] of [[320, 568], [568, 320]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => { const b = document.querySelector('.wt-dev-body'); b.scrollTop = b.scrollHeight; });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const bad = await page.evaluate(layoutProblems);
    check(bad.length === 0, `Map tab at ${width}×${height}: ${bad.join('; ')}`);
  }
  await page.setViewportSize(size);

  await page.getByRole('button', { name: 'Reset water' }).click();
  check(await until(() => window.__wt.state.water.level === window.__wt.map.recipe.waterLevel), 'Reset water did not restore the map level');
  await page.getByRole('switch', { name: 'Chunk borders' }).click();
  check(await until(() => !window.__wt.view.chunkInfo().borders), 'Chunk borders switch did not hide the borders');
  await checkSeenAndZones(page, check, until);
}

// § step 5 (D-062, D-063): the Seen layer, "Reveal all" (the T4 cheat) and the zone switch for the picked tile.
async function checkSeenAndZones(page, check, until) {
  const canvas = page.locator('.wt-dev-map canvas');
  await page.getByRole('radio', { name: 'Seen' }).click();
  const dark = () => canvas.evaluate((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 75) n++; return n / (d.length / 4); });
  const before = await dark();
  check(before > 0.3, `Seen layer: only ${(before * 100).toFixed(0)} % of the map is dark before Reveal all`);
  await page.getByRole('button', { name: 'Reveal all' }).click();
  check(await until(() => { const s = window.__wt.state.players[0].seen, g = window.__wt.map.grid; let n = 0;
    for (let v of s) while (v) { v &= v - 1; n++; } return n === g.w * g.h; }), 'Reveal all did not reveal every tile');
  check(await until(() => document.querySelector('.wt-dev-map canvas') && [...document.querySelectorAll('.wt-dev button')]
    .find((b) => b.textContent === 'Reveal all')?.disabled), 'Reveal all stays enabled once all is seen');
  const after = await dark();
  check(after < before / 2, `Seen layer did not light up after Reveal all (${(before * 100).toFixed(0)} % → ${(after * 100).toFixed(0)} % dark)`);

  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  const w = await page.evaluate(() => window.__wt.map.grid.w);
  await canvas.click({ position: { x: (110.5 / w) * box.width, y: (60.5 / w) * box.height } });
  const closed = await until(() => /Salt Flats \(closed\)/.test(document.querySelector('.wt-dev-tile')?.textContent ?? ''));
  check(closed, `inspector does not show the picked tile's zone as closed ("${await page.locator('.wt-dev-tile').textContent()}")`);
  if (!closed) return;
  const rocks = await page.evaluate(() => window.__wt.view.barrierInfo().rocks);
  await page.getByRole('button', { name: 'Open zone' }).click();
  check(await until(() => window.__wt.view.barrierInfo().rocks === 0 && !/\(closed\)/.test(document.querySelector('.wt-dev-tile')?.textContent ?? '')),
    'Open zone did not open it (barrier still drawn or inspector still says closed)');
  await page.getByRole('button', { name: 'Close zone' }).click();
  check(await until((r) => window.__wt.view.barrierInfo().rocks === r, rocks), 'Close zone did not bring the barrier back');
  await page.getByRole('radio', { name: 'Height' }).click();
}

/** Runs in the page: what is cut or squashed in the open dev panel (one short line each). */
function layoutProblems() {
  const out = [];
  const tabs = [...document.querySelectorAll('.wt-dev-tabs button')];
  const squashed = tabs.filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent);
  if (squashed.length) out.push(`tab labels overflow their buttons (${squashed.join(', ')})`);
  const r = tabs.map((b) => b.getBoundingClientRect());
  if (r.some((a, i) => i > 0 && a.left < r[i - 1].right - 0.5)) out.push('tab buttons overlap');
  const body = document.querySelector('.wt-dev-body').getBoundingClientRect();
  const row = document.querySelector('.wt-dev-map .wt-dev-actions')?.getBoundingClientRect();
  if (row && row.top < body.top - 0.5) out.push(`the layer row is cut ${Math.round(body.top - row.top)} px at its top`);
  if (body.height < 120) out.push(`the panel body is only ${Math.round(body.height)} px tall`);
  return out;
}
