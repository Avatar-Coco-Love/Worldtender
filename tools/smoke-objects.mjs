// § smoke objects (Build 56, systems/base-freedom.md, D-128): its own page, the story world. A Room near the landing
// (free-build cheat). Outside it the Inside cards read "Go inside a room"; standing inside, a tap on the Water unit
// card shows a ghost that fits and ✓ places it for its cost; it finishes in 2 s and is drawn. Low meters, standing by
// it fills W; a tap on it in build mode selects it and Take down refunds it. One shot at 390 × 844 of the furnished
// Room (water unit, food store, bed, lamp) and a check at 320 × 568 that the cards and buttons stay on screen.
import { steadyScreen, tapMap, untilSim } from './browser.mjs';

async function open(browser, url, viewport) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.goto(url, { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Start' }).tap();
  await page.waitForFunction(() => window.__wt?.state.running, null, { timeout: 60000 });
  // a level spot for a Room near the landing; the explorer is put at its centre
  const s = await page.evaluate(() => {
    const w = window.__wt, g = w.map.grid, sp = w.map.spawn, m = w.buildMode, out = [];
    const st = Math.floor((sp.x - g.x0) / g.tile), sz = Math.floor((sp.z - g.z0) / g.tile);
    for (let dz = -12; dz <= 12; dz++) for (let dx = -12; dx <= 12; dx++) {
      const cx = st + dx, cz = sz + dz;
      if (!m.checkFlat('shelter', cx, cz) && !m.checkFlat('shelter', cx, cz + 3)) out.push({ cx, cz, d: Math.hypot(dx, dz) });
    }
    const best = out.sort((a, b) => a.d - b.d)[0];
    if (!best) return null;
    w.command({ type: 'setFreeBuild', player: 'p1', on: true });
    w.command({ type: 'placeAt', player: 'p1', blueprint: 'shelter', tx: best.cx - 1, tz: best.cz - 1, rot: 0 });
    w.command({ type: 'setFreeBuild', player: 'p1', on: false });
    const b = w.state.buildings[w.state.buildings.length - 1];
    return { id: b.id, x: g.x0 + (best.cx + 0.5) * g.tile, z: g.z0 + (best.cz + 0.5) * g.tile };
  });
  return { context, page, errors, s };
}
const standAt = (page, x, z) => page.evaluate(([x, z]) => { const p = window.__wt.state.players[0];
  p.path = []; p.target = null; p.x = p.prevX = x; p.z = p.prevZ = z; }, [x, z]);

/** `url`: the served game. `check(ok, line)` records a result; `shot`: the screenshot path or null. */
export async function runObjects(browser, url, check, shot) {
  const { context, page, errors, s } = await open(browser, url, { width: 390, height: 844 });
  check(s, 'no level spot for a Room (objects)');
  if (!s) { await context.close(); return; }
  const until = (fn, arg, timeout = 30000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  const info = () => page.evaluate(() => JSON.stringify({ o: window.__wt.state.buildings.map((b) => b.objects), m: window.__wt.objectMode.debug(),
    pack: window.__wt.state.players[0].pack }));

  // § outside the Room: the Inside cards are dimmed
  await standAt(page, s.x, s.z + 9);
  await page.keyboard.press('b');
  check(await until(() => /Go inside a room/.test(document.querySelector('.wt-card[data-id="waterUnit"]')?.innerText ?? '')
    && /Inside/i.test(document.querySelector('.wt-tray').innerText)), 'outside a room the Water unit card is not dimmed with "Go inside a room"');
  await page.keyboard.press('b');

  // § inside: pick the Water unit, ✓ places it for metal 3 + stone 1; it finishes in 2 s and is drawn
  await standAt(page, s.x, s.z);
  await page.evaluate(() => { window.__wt.state.players[0].pack = { metal: 3, stone: 1 }; });
  await page.locator('.wt-bbtn').tap();
  await page.locator('.wt-card[data-id="waterUnit"]').tap();
  check(await until(() => { const m = window.__wt.objectMode.debug(); return m.pick === 'waterUnit' && m.why === ''; }),
    `picking the Water unit inside the Room shows no ghost that fits: ${await info()}`);
  await page.getByRole('button', { name: 'Build here (Enter)' }).tap();
  check(await until(() => window.__wt.state.buildings.some((b) => b.objects?.some((o) => o.kind === 'waterUnit'))
    && !window.__wt.state.players[0].pack.metal), `✓ did not place the water unit for its cost: ${await info()}`);
  check(await untilSim(page, () => window.__wt.state.buildings.some((b) => b.objects?.[0]?.built === 1), null, 3), 'the water unit did not finish in 2 s');
  check(await until(() => window.__wt.objects.info().objects === 1), 'the water unit is not drawn');
  await page.keyboard.press('b');

  // § Low meters, stand by it: W fills
  const spot = await page.evaluate((id) => { // 0.9 m off a side of its footprint, inside the walls (the Room is not turned)
    const w = window.__wt, b = w.state.buildings.find((q) => q.id === id), o = b.objects[0], [cw, cd] = w.build.objects.kinds[o.kind].cells;
    const g = w.map.grid, x0 = g.x0 + (b.tx + 1.5) * g.tile - 2.5 + o.cx * 0.5, z0 = g.z0 + (b.tz + 1.5) * g.tile - 2.5 + o.cz * 0.5;
    const x1 = x0 + (o.rot % 2 ? cd : cw) * 0.5, z1 = z0 + (o.rot % 2 ? cw : cd) * 0.5, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const cx = g.x0 + (b.tx + 1.5) * g.tile, cz = g.z0 + (b.tz + 1.5) * g.tile;
    return [{ x: mx, z: z1 + 0.9 }, { x: mx, z: z0 - 0.9 }, { x: x1 + 0.9, z: mz }, { x: x0 - 0.9, z: mz }]
      .find((q) => Math.abs(q.x - cx) < 2.2 && Math.abs(q.z - cz) < 2.2); }, s.id);
  await standAt(page, spot.x, spot.z);
  await page.evaluate(() => window.__wt.command({ type: 'lowMeters', player: 'p1' }));
  check(await untilSim(page, () => window.__wt.state.players[0].water >= 40, null, 8), `standing by the water unit did not fill W: ${await info()}`);

  // § build mode: a tap on it selects it, Take down refunds it
  await page.locator('.wt-bbtn').tap();
  const at = await page.evaluate((id) => { const w = window.__wt, b = w.state.buildings.find((q) => q.id === id), o = b.objects[0];
    const g = w.map.grid, x = g.x0 + (b.tx + 1.5) * g.tile - 2.5 + (o.cx + 1) * 0.5, z = g.z0 + (b.tz + 1.5) * g.tile - 2.5 + (o.cz + 0.5) * 0.5;
    return w.view.toScreen(x, z, w.buildings.floorAt(x, z) + 0.6); }, s.id);
  await tapMap(page, at.x, at.y, check);
  check(await until(() => window.__wt.objectMode.debug().selected !== null), `a tap on the water unit did not select it: ${await info()}`);
  await page.getByRole('button', { name: 'Take down' }).tap();
  check(await until(() => !window.__wt.state.buildings.some((b) => b.objects?.length) && window.__wt.state.players[0].pack.metal === 3),
    `Take down did not refund the water unit: ${await info()}`);
  await page.keyboard.press('b');
  check(!errors.length, `page errors with objects: ${errors.join(' | ')}`);

  // § the furnished Room, seen from inside
  if (shot) {
    await page.evaluate((id) => { const w = window.__wt;
      w.command({ type: 'setFreeBuild', player: 'p1', on: true });
      for (const k of w.build.objects.kit) w.command({ type: 'placeObject', player: 'p1', host: id, kind: k.kind, cx: k.cx, cz: k.cz, rot: k.rot });
      w.command({ type: 'setFreeBuild', player: 'p1', on: false }); }, s.id);
    check(await until(() => window.__wt.objects.info().objects === 4), `the kit is not drawn in the Room: ${await info()} ${await page.evaluate(() => JSON.stringify([window.__wt.objects.info(), window.__wt.state.players[0].note, window.__wt.state.players[0].x, window.__wt.state.players[0].z]))}`);
    await standAt(page, s.x - 1.4, s.z + 0.9); // beside the lamp, clear of the bed
    await steadyScreen(page, s.x, s.z);
    await page.evaluate(() => window.__wt.view.setZoom(0.85, true)); // smokes start with indoor zoom off
    await page.waitForTimeout(800); // the cutaway eases in
    await page.screenshot({ path: shot });
  }
  await context.close();

  // § the smallest phone: inside the Room the Water unit card and the ghost's buttons stay on screen
  const tiny = await open(browser, url, { width: 320, height: 568 });
  if (tiny.s) {
    await standAt(tiny.page, tiny.s.x, tiny.s.z);
    await tiny.page.locator('.wt-bbtn').tap();
    await tiny.page.locator('.wt-tray-cards').evaluate((e) => { e.scrollLeft = e.scrollWidth; });
    await tiny.page.locator('.wt-card[data-id="waterUnit"]').tap();
    await tiny.page.waitForTimeout(300);
    const boxes = await tiny.page.evaluate(() => [...document.querySelectorAll('.wt-card[data-id="waterUnit"], .wt-ghost button:not([hidden])')]
      .map((e) => e.getBoundingClientRect()).map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height })));
    check(boxes.length >= 4 && boxes.every((r) => r.x >= 0 && r.y >= 0 && r.x + r.w <= 320 && r.y + r.h <= 568 && r.h >= 44),
      `at 320 × 568 the Water unit card or the ghost buttons are off screen or under 44 px: ${JSON.stringify(boxes)}`);
  } else check(false, 'no level spot for a Room at 320 × 568');
  await tiny.context.close();
}
