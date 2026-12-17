// § smoke slopes (Build 46, systems/slopes.md): its own page, the story world, free build off, the pack filled by dev.
// A shelter spot near the explorer that needs support legs: the ghost fits, shows legs and the teal "Needs support ·
// +N metal" sign (also inside a 320 × 568 screen); ✓ pays base + extra, the explorer builds it and its legs are drawn;
// draw calls stay under the cap; the page hidden then shown keeps it. One shot at 390 × 844.
import { untilSim, tapMap } from './browser.mjs';

/** `url`: the served game. `check(ok, line)` records a result; `shot`: a screenshot path or null. */
export async function runSlopes(browser, url, check, shot) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.goto(url, { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Start' }).tap();
  const until = (fn, arg, timeout = 30000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  check(await until(() => window.__wt?.state.running), 'Start did not start the story (slopes)');
  await page.evaluate(() => { const w = window.__wt; w.command({ type: 'walk', player: 'p1', dx: 0, dz: 0 }); w.command({ type: 'fillPack', player: 'p1' }); });
  check(await page.evaluate(() => !window.__wt.state.freeBuild), 'free build is on in the story (slopes)');
  await page.evaluate(() => window.__wt.buildMode.toggle());
  await until(() => Math.abs(window.__wt.view.zoom.zoom - 0.25) < 0.02, null, 5000);

  // § a fitting shelter spot on screen that needs legs, nearest the explorer
  const at = await page.evaluate(() => {
    const w = window.__wt, g = w.map.grid, p = w.state.players[0], m = w.buildMode, out = [];
    const pt = Math.floor((p.x - g.x0) / g.tile), pz = Math.floor((p.z - g.z0) / g.tile);
    for (let dz = -10; dz <= 10; dz++) for (let dx = -10; dx <= 10; dx++) {
      const cx = pt + dx, cz = pz + dz, s = w.view.toScreen(g.x0 + (cx + 0.5) * g.tile, g.z0 + (cz + 0.5) * g.tile);
      if (m.check('shelter', cx, cz) || !m.legs('shelter', cx, cz) || s.y < 260 || s.y > 600 || s.x < 60 || s.x > 330) continue;
      out.push({ cx, cz, ...s, d: Math.hypot(dx, dz) });
    }
    return out.sort((a, b) => a.d - b.d)[0] ?? null;
  });
  check(at, 'no spot on screen near the explorer that needs support legs');
  if (!at) { await context.close(); return; }
  await tapMap(page, at.x, at.y, check);
  await page.locator('.wt-card[data-id="shelter"]').tap();
  check(await until(() => window.__wt.buildings.info().ghostLegs > 0, null, 5000), 'the ghost on a slope shows no legs');
  await until(() => /^Needs support/.test(document.querySelector('.wt-ghost-why')?.textContent ?? ''), null, 5000);
  const g = await page.evaluate(() => window.__wt.buildMode.debug().ghost);
  check(g && g.why === '' && g.legs > 0 && g.extra.metal > 0, `the ghost on a slope: ${JSON.stringify(g)} (want fits, legs, extra metal)`);
  const sign = await page.locator('.wt-ghost-why').textContent().catch(() => '');
  check(sign === `Needs support · +${g?.extra.metal} metal`, `the sign says "${sign}" (want "Needs support · +${g?.extra.metal} metal")`);
  check(await page.getByRole('button', { name: 'Build here (Enter)' }).isEnabled(), '✓ is disabled on a slope with the pack full');
  if (shot) await page.screenshot({ path: shot });

  // § the sign on the narrowest phone: inside the screen, on one line
  await page.setViewportSize({ width: 320, height: 568 });
  await page.waitForTimeout(300);
  const box = await page.locator('.wt-ghost-why').boundingBox();
  check(box && box.x >= 0 && box.x + box.width <= 320 && box.height < 24, `the sign at 320 × 568: ${JSON.stringify(box)} (want inside, one line)`);
  await page.setViewportSize({ width: 390, height: 844 });

  // § build it: base + extra paid, built, legs drawn
  const before = await page.evaluate(() => ({ ...window.__wt.state.players[0].pack }));
  await page.getByRole('button', { name: 'Build here (Enter)' }).tap();
  check(await until(() => window.__wt.state.buildings.length === 1, null, 5000), '✓ did not place the shelter on a slope');
  const paid = await page.evaluate(() => window.__wt.state.buildings[0]?.paid);
  check(paid?.metal === g?.extra.metal && paid?.stone === 8, `paid ${JSON.stringify(paid)} from ${JSON.stringify(before)} (want stone 8, fibre 4, metal ${g?.extra.metal})`);
  check(await untilSim(page, () => window.__wt.state.buildings[0]?.built === 1, null, 60), 'the explorer did not finish the shelter on a slope');
  check(await until(() => window.__wt.buildings.info().legs > 0, null, 5000), 'the built shelter has no legs drawn');
  // one merged mesh per building: hiding the built legs saves exactly one draw call
  const calls = async (show) => {
    await page.evaluate((show) => { window.__wt.buildings.group?.traverse?.((o) => { if (o.name === 'legs') o.visible = show; }); }, show);
    await page.waitForTimeout(150);
    return page.evaluate(() => window.__wt.renderer.info.render.calls);
  };
  const off = await calls(false), on = await calls(true);
  check(on - off === 1, `the built legs take ${on - off} draw calls (want 1: one merged mesh)`);

  // § the page hidden then shown: the piece and its legs stay
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  check(await untilSim(page, () => window.__wt.state.buildings.length === 1 && window.__wt.buildings.info().legs > 0, null, 1),
    'the shelter or its legs went after the page was hidden and shown');
  check(!errors.length, `page errors (slopes): ${errors.join(' | ')}`);
  await context.close();
}
