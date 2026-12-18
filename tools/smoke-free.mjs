// § smoke free build (Build 36, systems/free-build.md): its own page. The title has Start and Free build, the same
// width, ≥ 52 px high, and fits 320 × 568; tapping Free build starts a free world (mode, free build, whole map
// seen, the badge). In build mode the cards read "Free"; on an empty pack a shelter (tapped through the UI), a
// corridor and a room upstairs are all finished at once. The page hidden then shown keeps the free world. One shot.
import { untilSim, tapMap } from './browser.mjs';

/** `url`: the served game. `check(ok, line)` records a result; `titleShot` and `shot`: screenshot paths or null. */
export async function runFree(browser, url, check, titleShot, shot) {
  // § the title at the narrowest phone: both buttons fit, same width
  const small = await browser.newContext({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, hasTouch: true });
  const sp = await small.newPage();
  await sp.goto(url, { waitUntil: 'load' });
  const boxes = await sp.locator('.wt-title button').evaluateAll((bs) => bs.map((b) => {
    const r = b.getBoundingClientRect(); return { text: b.textContent, x: r.x, y: r.y, w: r.width, h: r.height, bottom: r.bottom };
  }));
  check(boxes.length === 2 && boxes[0].text === 'Start' && boxes[1].text === 'Free build',
    `the title buttons are not Start then Free build: ${JSON.stringify(boxes.map((b) => b.text))}`);
  check(boxes.every((b) => b.w >= 200 && b.h >= 52 && b.x >= 0 && b.x + b.w <= 320 && b.bottom <= 568) &&
    Math.abs(boxes[0].w - boxes[1].w) < 1 && boxes[1].y > boxes[0].y,
    `the title buttons do not fit 320 × 568 stacked at one width ≥ 200, ≥ 52 high: ${JSON.stringify(boxes)}`);
  // F on the title starts free build
  await sp.keyboard.press('f');
  check(await sp.waitForFunction(() => window.__wt.state.running && window.__wt.state.mode === 'free', null, { timeout: 30000 })
    .then(() => true, () => false), 'F on the title did not start a free world');
  await small.close();

  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.goto(url, { waitUntil: 'load' });
  if (titleShot) await page.screenshot({ path: titleShot });
  await page.getByRole('button', { name: 'Free build' }).tap();
  const until = (fn, arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  check(await until(() => window.__wt.state.running, null, 30000), 'Free build did not start the game');
  const st = await page.evaluate(() => {
    const w = window.__wt, s = w.state, seen = s.players[0].seen;
    let n = 0; for (let v of seen) while (v) { v &= v - 1; n++; }
    return { mode: s.mode, free: s.freeBuild, dev: s.devUsed, seen: n, tiles: w.map.grid.w * w.map.grid.h };
  });
  check(st.mode === 'free' && st.free && !st.dev && st.seen === st.tiles, `not a free world after Free build: ${JSON.stringify(st)}`);
  const badge = await page.locator('.wt-mode-badge').boundingBox().catch(() => null);
  const pack = await page.locator('.wt-pack').boundingBox().catch(() => null);
  check(badge && (await page.locator('.wt-mode-badge').innerText()) === 'Free build' && badge.x >= 0 && badge.y >= 0,
    `the Free build badge is not shown: ${JSON.stringify(badge)}`);
  check(badge && pack && badge.x + badge.width <= pack.x, `the badge overlaps the pack strip: ${JSON.stringify({ badge, pack })}`);

  // § build mode: "Free" on the cards; an empty pack still builds, at once
  await page.evaluate(() => window.__wt.command({ type: 'emptyPack', player: 'p1' })); // empty already; dev used is fine here
  await page.keyboard.press('b');
  await until(() => window.__wt.buildMode.active() && Math.abs(window.__wt.view.zoom.zoom - 0.25) < 0.02);
  const costs = await page.locator('.wt-card .wt-cost').allInnerTexts();
  // nine pieces read Free; the four Inside cards (Build 56) say "Go inside a room" out here
  check(costs.length === 13 && costs.slice(0, 9).every((c) => c.trim() === 'Free') && costs.slice(9).every((c) => c.trim() === 'Go inside a room'),
    `the cards' cost lines do not read Free: ${JSON.stringify(costs)}`);
  const s = await page.evaluate(() => {
    const w = window.__wt, g = w.map.grid, p = w.state.players[0], m = w.buildMode;
    const pt = Math.floor((p.x - g.x0) / g.tile), pz = Math.floor((p.z - g.z0) / g.tile), out = [];
    const scr = (cx, cz) => w.view.toScreen(g.x0 + (cx + 0.5) * g.tile, g.z0 + (cz + 0.5) * g.tile);
    const on = (q) => q.y > 260 && q.y < 560 && q.x > 90 && q.x < 330;
    for (let dz = -14; dz <= 14; dz++) for (let dx = -14; dx <= 14; dx++) {
      const cx = pt + dx, cz = pz + dz;
      if (m.checkFlat('shelter', cx, cz) || m.checkFlat('corridor', cx, cz - 3) || !on(scr(cx, cz))) continue;
      out.push({ cx, cz, d: Math.hypot(dx, dz - 2) });
    }
    return out.sort((x, y) => x.d - y.d)[0] ?? null;
  });
  check(s, 'no free spot on screen for a shelter and a corridor');
  if (s) {
    const at = await page.evaluate((s) => { const w = window.__wt, g = w.map.grid;
      return w.view.toScreen(g.x0 + (s.cx + 0.5) * g.tile, g.z0 + (s.cz + 0.5) * g.tile); }, s);
    await tapMap(page, at.x, at.y, check);
    await page.locator('.wt-card[data-id="shelter"]').tap();
    await page.getByRole('button', { name: 'Build here (Enter)' }).tap();
    check(await until(() => window.__wt.state.buildings.length === 1), 'the shelter was not placed on an empty pack');
    await page.evaluate((s) => {
      const w = window.__wt;
      w.command({ type: 'placeAt', player: 'p1', blueprint: 'corridor', tx: s.cx, tz: s.cz - 4, rot: 0 });
      w.command({ type: 'placeAt', player: 'p1', blueprint: 'storage', tx: s.cx - 1, tz: s.cz - 1, rot: 0, level: 1 });
    }, s);
    const b = await page.evaluate(() => window.__wt.state.buildings.map((x) => ({ type: x.type, built: x.built, level: x.level ?? 0,
      paid: Object.keys(x.paid ?? {}).length })));
    check(b.length === 3 && b.every((x) => x.built === 1 && x.paid === 0) && b.some((x) => x.level === 1),
      `shelter, corridor and upper room not all finished and free at once: ${JSON.stringify(b)}`);
    const pack0 = await page.evaluate(() => Object.values(window.__wt.state.players[0].pack).reduce((a, n) => a + n, 0));
    check(pack0 === 0, `the pack changed: ${pack0}`);
    check(!/Building/.test(await page.locator('.wt-pack').innerText()), 'the pack strip shows "Building ..." in free build');
    if (shot) { await page.waitForTimeout(400); await page.screenshot({ path: shot }); }
  }

  // § the page hidden then shown: still the free world, still running
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  check(await untilSim(page, () => window.__wt.state.mode === 'free' && window.__wt.state.freeBuild, null, 1),
    'the free world changed after the page was hidden and shown');
  check(!errors.length, `page errors in free build: ${errors.join(' | ')}`);
  await context.close();
}
