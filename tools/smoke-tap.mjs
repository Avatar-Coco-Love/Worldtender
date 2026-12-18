// § smoke tap and ration (M4 step 2b, systems/survival.md § Build 48): its own page, the story world. A shelter near
// the landing (placed with the free-build cheat) with a food store in it (Build 56); standing by it shows the Ration button, and a tap on it makes a
// ration for 3 fibre. A tap is built for real (pack, walk, 4 s of work) one tile east of the shelter; standing next to
// it refills water. With food at the low line the ration is eaten on its own. Waits poll in game time or with
// CI-length timeouts (CI draws in slow software WebGL). One shot at 390 × 844: the tap, the ration in the pack.
import { untilSim } from './browser.mjs';

/** `url`: the served game. `check(ok, line)` records a result; `shot`: a screenshot path or null. */
export async function runTap(browser, url, check, shot) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.goto(url, { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Start' }).tap();
  const until = (fn, arg, timeout = 30000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  check(await until(() => window.__wt?.state.running), 'Start did not start the story (tap)');
  const info = () => page.evaluate(() => { const p = window.__wt.state.players[0];
    return { water: p.water, food: p.food, pack: p.pack, note: p.note, b: window.__wt.state.buildings.map((b) => [b.type, b.built]) }; });

  // § a level spot for a shelter with a level tile one tile east of it, near the landing
  const s = await page.evaluate(() => {
    const w = window.__wt, g = w.map.grid, sp = w.map.spawn, m = w.buildMode, out = [];
    const st = Math.floor((sp.x - g.x0) / g.tile), sz = Math.floor((sp.z - g.z0) / g.tile);
    for (let dz = -12; dz <= 12; dz++) for (let dx = -12; dx <= 12; dx++) {
      const cx = st + dx, cz = sz + dz;
      if (m.checkFlat('shelter', cx, cz) || m.checkFlat('tap', cx + 3, cz)) continue;
      out.push({ cx, cz, d: Math.hypot(dx, dz) });
    }
    return out.sort((a, b) => a.d - b.d)[0] ?? null;
  });
  check(s, 'no level spot for a shelter and a tap');
  if (!s) { await context.close(); return; }

  // § in the shelter: the Ration button shows; a tap on it makes one for 3 fibre
  check(await page.evaluate(() => document.querySelector('.wt-ration')?.hidden === true), 'the Ration button shows outside the shelter');
  await page.evaluate((s) => { const w = window.__wt, g = w.map.grid, p = w.state.players[0];
    w.command({ type: 'setFreeBuild', player: 'p1', on: true });
    w.command({ type: 'placeAt', player: 'p1', blueprint: 'shelter', tx: s.cx - 1, tz: s.cz - 1, rot: 0 });
    p.path = []; p.target = null; p.x = p.prevX = g.x0 + (s.cx + 0.5) * g.tile; p.z = p.prevZ = g.z0 + (s.cz + 0.5) * g.tile;
    const room = w.state.buildings[w.state.buildings.length - 1].id; // Build 56: the Ration is made by a food store
    w.command({ type: 'placeObject', player: 'p1', host: room, kind: 'foodStore', cx: 4, cz: 6, rot: 0 });
    w.command({ type: 'setFreeBuild', player: 'p1', on: false });
    p.pack = { fibre: 4 };
  }, s);
  check(await until(() => document.querySelector('.wt-ration')?.hidden === false), `no Ration button in the shelter: ${JSON.stringify(await info())}`);
  const rb = await page.locator('.wt-ration').boundingBox();
  check(rb && rb.width >= 44 && rb.height >= 44, `the Ration button is under 44 px: ${JSON.stringify(rb)}`);
  await page.locator('.wt-ration').tap();
  check(await until(() => { const p = window.__wt.state.players[0].pack; return p.ration === 1 && p.fibre === 1; }),
    `a tap on Ration did not make one for 3 fibre: ${JSON.stringify(await info())}`);
  check(await until(() => /Ration 1/.test(document.querySelector('.wt-pack').innerText) && /Made a ration/.test(document.querySelector('.wt-pack').innerText)),
    'the pack strip does not show the ration');

  // § build a tap for real one tile east of the shelter; standing beside it refills water
  await page.evaluate((s) => { const w = window.__wt;
    w.state.players[0].pack = { ...w.state.players[0].pack, metal: 3, stone: 2 };
    w.command({ type: 'placeAt', player: 'p1', blueprint: 'tap', tx: s.cx + 3, tz: s.cz, rot: 0 });
  }, s);
  check(await page.evaluate(() => window.__wt.state.buildings.some((b) => b.type === 'tap') && !window.__wt.state.players[0].pack.metal),
    `placing the tap did not take metal 3 and stone 2: ${JSON.stringify(await info())}`);
  check(await untilSim(page, () => window.__wt.state.buildings.find((b) => b.type === 'tap')?.built >= 1, null, 90),
    `the tap was not built: ${JSON.stringify(await info())}`);
  check(await until(() => window.__wt.buildings.info().buildings === 2), 'the tap is not drawn');
  check(await until(() => document.querySelector('.wt-ration')?.hidden === true), 'the Ration button stayed outside the shelter');
  await page.evaluate((s) => { const w = window.__wt, g = w.map.grid;
    w.command({ type: 'moveTo', player: 'p1', x: g.x0 + (s.cx + 4) * g.tile + 1, z: g.z0 + (s.cz + 0.5) * g.tile }); }, s);
  await untilSim(page, () => !window.__wt.state.players[0].moving, null, 20);
  await page.evaluate(() => { window.__wt.state.players[0].water = 40; });
  check(await untilSim(page, () => window.__wt.state.players[0].water >= 60, null, 8), `standing by the tap did not refill water: ${JSON.stringify(await info())}`);
  if (shot) {
    await page.evaluate(() => { window.__wt.view.setZoom(0.8); window.__wt.view.spinBy(-2.4); }); // the tap in the light
    await untilSim(page, () => false, null, 1.5);
    await page.screenshot({ path: shot });
  }
  check(await untilSim(page, () => window.__wt.state.players[0].water >= 99.9, null, 20), `the tap did not fill water: ${JSON.stringify(await info())}`);

  // § food at the low line: the ration is eaten on its own
  await page.evaluate(() => { window.__wt.state.players[0].food = 25.5; });
  check(await untilSim(page, () => !window.__wt.state.players[0].pack.ration && window.__wt.state.players[0].food > 50, null, 15),
    `the ration was not eaten at the low line: ${JSON.stringify(await info())}`);
  check(await until(() => /Ate a ration/.test(document.querySelector('.wt-pack').innerText)), 'no "Ate a ration" note');
  check(!errors.length, `page errors with the tap: ${errors.join(' | ')}`);
  await context.close();
}
