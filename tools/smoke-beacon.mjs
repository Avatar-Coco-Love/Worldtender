// § smoke beacon (M4 step 1b, systems/survival.md § Build 39): its own page, the story world. Build a beacon about
// 20 m from the landing spot for real (pack, walk, 4 s of work); standing in its field refills the charge and keeps
// it as the last beacon; its field ring shows while the charge is low and in build mode, not otherwise; a take-down
// refunds it. Waits poll with CI-length timeouts or game time (CI draws in slow software WebGL). One shot at 390 × 844.
import { untilSim } from './browser.mjs';

/** `url`: the served game. `check(ok, line)` records a result; `shot`: a screenshot path or null. */
export async function runBeacon(browser, url, check, shot) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.goto(url, { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Start' }).tap();
  const until = (fn, arg, timeout = 30000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  check(await until(() => window.__wt?.state.running), 'Start did not start the story (beacon)');
  const info = () => page.evaluate(() => ({ suit: window.__wt.state.players[0].suit, b: window.__wt.state.buildings[0],
    f: window.__wt.fields.info(), p: window.__wt.state.players[0].pack }));

  // § a free 1 × 1 site about 10 tiles (20 m) from the landing spot
  const s = await page.evaluate(() => {
    const w = window.__wt, g = w.map.grid, sp = w.map.spawn, m = w.buildMode, out = [];
    const st = Math.floor((sp.x - g.x0) / g.tile), sz = Math.floor((sp.z - g.z0) / g.tile);
    for (let dz = -11; dz <= 11; dz++) for (let dx = -11; dx <= 11; dx++) {
      const d = Math.hypot(dx, dz);
      if (d < 9 || d > 11 || m.checkFlat('beacon', st + dx, sz + dz)) continue;
      out.push({ cx: st + dx, cz: sz + dz, d: Math.abs(d - 10) });
    }
    return out.sort((a, b) => a.d - b.d)[0] ?? null;
  });
  check(s, 'no free 1 × 1 site 20 m out for a beacon');
  if (!s) { await context.close(); return; }

  // § pay and build it: the explorer walks there and works 4 s; standing in its field refills the charge
  await page.evaluate((s) => {
    const w = window.__wt, p = w.state.players[0];
    p.pack = { metal: 3, fibre: 2 };
    p.suit = 50;
    w.command({ type: 'placeAt', player: 'p1', blueprint: 'beacon', tx: s.cx, tz: s.cz, rot: 0 });
  }, s);
  check(await page.evaluate(() => window.__wt.state.buildings.length === 1 && !Object.values(window.__wt.state.players[0].pack).some((n) => n)),
    `placing the beacon did not take metal 3 and fibre 2: ${JSON.stringify(await info())}`);
  check(await untilSim(page, () => window.__wt.state.buildings[0]?.built >= 1, null, 90), `the beacon was not built: ${JSON.stringify(await info())}`);
  check(await until(() => window.__wt.buildings.info().buildings === 1 && window.__wt.buildings.info().lit === 0),
    'the beacon is not drawn, or it shows a power lamp');
  check(await untilSim(page, () => window.__wt.state.players[0].suit >= 99.9, null, 40), `standing in the beacon's field did not refill the charge: ${JSON.stringify(await info())}`);
  check(await page.evaluate(() => window.__wt.state.players[0].lastBeacon === window.__wt.state.buildings[0].id), 'the beacon was not kept as the last beacon');

  // § the ring: hidden at full charge outside build mode; shown while low (the shot) and in build mode
  check(await until(() => !window.__wt.fields.info().shown), 'the field ring shows at full charge outside build mode');
  await page.evaluate(() => { const w = window.__wt, p = w.state.players[0]; w.command({ type: 'moveTo', player: 'p1', x: p.x + 14, z: p.z }); });
  await untilSim(page, () => !window.__wt.state.players[0].moving, null, 15);
  await page.evaluate(() => { window.__wt.state.players[0].suit = 20; }); // after the walk: inside the field it refills
  check(await until(() => window.__wt.fields.info().beacons === 1), `no beacon ring while the charge is low: ${JSON.stringify(await info())}`);
  if (shot) await page.screenshot({ path: shot });
  await page.evaluate(() => window.__wt.command({ type: 'fillMeters', player: 'p1' }));
  check(await until(() => !window.__wt.fields.info().shown), 'the ring did not hide when the charge was full again');
  await page.evaluate(() => window.__wt.buildMode.toggle());
  check(await until(() => window.__wt.buildMode.active() && window.__wt.fields.info().beacons === 1), 'no beacon ring in build mode');
  await page.evaluate(() => window.__wt.buildMode.toggle());

  // § take-down refunds it
  await page.evaluate(() => { const w = window.__wt; w.state.players[0].pack = {}; w.command({ type: 'takeDown', player: 'p1', id: w.state.buildings[0].id }); });
  check(await page.evaluate(() => { const w = window.__wt, p = w.state.players[0].pack; return !w.state.buildings.length && p.metal === 3 && p.fibre === 2; }),
    `taking the beacon down did not refund it: ${JSON.stringify(await info())}`);
  check(!errors.length, `page errors with the beacon: ${errors.join(' | ')}`);
  await context.close();
}
