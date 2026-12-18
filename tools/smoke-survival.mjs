// § smoke survival (M4 step 1a, systems/survival.md § Build 38): its own page. In the story the meter strip shows at
// the top left (≥ 44 px, clear of the pack strip); walking out drains the charge, a powered base's field refills it;
// low and empty notes; a tap shows the numbers for 3 s of game time; dev Fill meters. Build 47: low water pulses W,
// says so and walks at ×0.85; standing in a shelter refills water and food. In a free world: no strip.
// Waits poll with CI-length timeouts or game time (CI draws in slow software WebGL, Builds 36–37). Shots at 390 × 844
// and 320 × 568.
import { untilSim } from './browser.mjs';

const clear = (a, b) => !a || !b || a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;

async function open(browser, url, size, free) {
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.goto(url, { waitUntil: 'load' });
  await page.getByRole('button', { name: free ? 'Free build' : 'Start' }).tap();
  const ok = await page.waitForFunction(() => window.__wt?.state.running, null, { timeout: 30000 }).then(() => true, () => false);
  return { context, page, errors, ok };
}

/** `url`: the served game. `check(ok, line)` records a result; `shot`, `small`: screenshot paths or null. */
export async function runSurvival(browser, url, check, shot, small, waterShot) {
  const { context, page, errors, ok } = await open(browser, url, { width: 390, height: 844 }, false);
  check(ok, 'Start did not start the story (survival)');
  const until = (fn, arg, timeout = 20000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  const suit = () => page.evaluate(() => window.__wt.state.players[0].suit);
  check(await until(() => { const m = document.querySelector('.wt-meters'); return !!m && !m.hidden; }), 'no meter strip in the story');
  const box = await page.locator('.wt-meters').boundingBox(), pack = await page.locator('.wt-pack').boundingBox();
  check(box && box.width >= 44 && box.height >= 44 && box.x >= 0 && box.y >= 0 && clear(box, pack),
    `the meter strip is under 44 px or overlaps the pack strip: ${JSON.stringify({ box, pack })}`);
  check(await page.locator('.wt-meter').count() === 4, 'the strip should have four bars');

  // § walk 20 m out: the charge drains
  await page.evaluate(() => { const w = window.__wt, p = w.state.players[0]; w.command({ type: 'moveTo', player: 'p1', x: p.x + 20, z: p.z }); });
  check(await untilSim(page, () => window.__wt.state.players[0].suit < 100, null, 30), `the charge did not drain outside: ${await suit()}`);

  // § a powered base near the spawn (free build cheat for the placing only); walk back into its field: refills
  const s = await page.evaluate(() => {
    const w = window.__wt, g = w.map.grid, sp = w.map.spawn, m = w.buildMode;
    const st = Math.floor((sp.x - g.x0) / g.tile), sz = Math.floor((sp.z - g.z0) / g.tile), out = [];
    for (let dz = -12; dz <= 12; dz++) for (let dx = -12; dx <= 12; dx++) {
      const cx = st + dx, cz = sz + dz;
      if (m.checkFlat('shelter', cx, cz) || m.checkFlat('power', cx + 4, cz)) continue;
      out.push({ cx, cz, d: Math.hypot(dx, dz) });
    }
    return out.sort((a, b) => a.d - b.d)[0] ?? null;
  });
  check(s, 'no free spot for a shelter and a power unit');
  if (s) {
    await page.evaluate((s) => { const w = window.__wt;
      w.command({ type: 'setFreeBuild', player: 'p1', on: true });
      w.command({ type: 'placeAt', player: 'p1', blueprint: 'shelter', tx: s.cx - 1, tz: s.cz - 1, rot: 0 });
      w.command({ type: 'placeAt', player: 'p1', blueprint: 'power', tx: s.cx + 3, tz: s.cz - 1, rot: 0 });
      w.command({ type: 'setFreeBuild', player: 'p1', on: false });
      w.state.players[0].suit = 40;
      const g = w.map.grid; w.command({ type: 'moveTo', player: 'p1', x: g.x0 + (s.cx + 0.5) * g.tile, z: g.z0 + (s.cz + 3.5) * g.tile });
    }, s);
    check(await untilSim(page, () => window.__wt.state.players[0].suit >= 99.9, null, 60), `the base field did not refill the charge: ${await suit()}`);
  }

  // § low and empty: the bar pulses and the note says so (set outside any field: drain only)
  await page.evaluate(() => { const w = window.__wt; w.command({ type: 'clearBuildings', player: 'p1' }); w.state.players[0].suit = 20; });
  check(await until(() => /Suit charge low: head back to base/.test(document.querySelector('.wt-meter-note').innerText)
    && !!document.querySelector('.wt-meter-low')), 'no low note or pulse at 20');
  const nb = await page.locator('.wt-meter-note').boundingBox(), pb = await page.locator('.wt-pack').boundingBox();
  check(clear(nb, pb), `the low note overlaps the pack strip: ${JSON.stringify({ nb, pb })}`);
  if (shot) await page.screenshot({ path: shot });
  await page.evaluate(() => { window.__wt.state.players[0].suit = 0; });
  check(await until(() => /Suit empty: moving slowly/.test(document.querySelector('.wt-meter-note').innerText)), 'no empty note at 0');
  check(await untilSim(page, () => window.__wt.state.players[0].slow === 0.6, null, 2), 'an empty suit does not slow the walk');

  // § a tap shows the numbers for 3 s of game time
  await page.locator('.wt-meters').tap();
  check(await until(() => /Suit charge 0 \/ 100/.test(document.querySelector('.wt-meter-note').innerText)), 'a tap did not show the numbers');
  check(await untilSim(page, () => !/\/ 100/.test(document.querySelector('.wt-meter-note').innerText), null, 6),
    'the numbers did not clear after 3 s of game time');

  // § dev Fill meters: full, the note goes, the world is marked dev used
  await page.evaluate(() => window.__wt.command({ type: 'fillMeters', player: 'p1' }));
  check(await until(() => window.__wt.state.players[0].suit > 99 && window.__wt.state.devUsed && document.querySelector('.wt-meter-note').hidden),
    'Fill meters did not fill the suit and clear the note');

  // § Build 47: low water pulses W, says so, walks at ×0.85; Build 56: a Room with a water unit and a food store in it
  // refills water and food (the Room alone does not)
  await page.evaluate(() => { const p = window.__wt.state.players[0]; p.water = 20; p.food = 60; });
  check(await until(() => /Water low: find a water unit or tap/.test(document.querySelector('.wt-meter-note').innerText)
    && !!document.querySelector('.wt-meter-low[data-meter="water"]')), 'no low water note or W pulse at 20');
  check(await untilSim(page, () => window.__wt.state.players[0].slow === 0.85, null, 2), 'low water does not slow the walk to ×0.85');
  if (waterShot) await page.screenshot({ path: waterShot });
  if (s) {
    await page.evaluate((s) => { const w = window.__wt, g = w.map.grid, p = w.state.players[0];
      w.command({ type: 'setFreeBuild', player: 'p1', on: true });
      w.command({ type: 'placeAt', player: 'p1', blueprint: 'shelter', tx: s.cx - 1, tz: s.cz - 1, rot: 0 });
      p.path = []; p.target = null; p.x = p.prevX = g.x0 + (s.cx + 0.5) * g.tile; p.z = p.prevZ = g.z0 + (s.cz + 0.5) * g.tile;
      const room = w.state.buildings[w.state.buildings.length - 1].id; // cells 4..5 by 3 and 6: 0.5 m before and behind the centre
      w.command({ type: 'placeObject', player: 'p1', host: room, kind: 'waterUnit', cx: 4, cz: 3, rot: 0 });
      w.command({ type: 'placeObject', player: 'p1', host: room, kind: 'foodStore', cx: 4, cz: 6, rot: 0 });
      w.command({ type: 'setFreeBuild', player: 'p1', on: false });
      p.x = p.prevX = g.x0 + (s.cx + 0.5) * g.tile + 1.2; // beside both
    }, s);
    check(await untilSim(page, () => { const p = window.__wt.state.players[0]; return p.water >= 99.9 && p.food >= 99.9; }, null, 30),
      `the water unit and food store did not refill water and food: ${await page.evaluate(() => JSON.stringify([window.__wt.state.players[0].water, window.__wt.state.players[0].food]))}`);
    check(await until(() => !document.querySelector('.wt-meter-low[data-meter="water"]')), 'the W pulse stayed after refilling');
  }
  check(!errors.length, `page errors with survival: ${errors.join(' | ')}`);
  await context.close();

  // § the smallest phone: the strip is clear of the pack strip, also with a base near (B-044)
  const tiny = await open(browser, url, { width: 320, height: 568 }, false);
  await tiny.page.evaluate(() => { const p = window.__wt.state.players[0]; p.pack = { stone: 9, metal: 8, fibre: 3 }; p.suit = 20; });
  await tiny.page.waitForFunction(() => /Suit charge low/.test(document.querySelector('.wt-meter-note').innerText), null, { timeout: 20000 }).catch(() => undefined);
  const tb = await tiny.page.locator('.wt-meters').boundingBox(), tp = await tiny.page.locator('.wt-pack').boundingBox();
  const tn = await tiny.page.locator('.wt-meter-note').boundingBox();
  check(tb && tb.height >= 44 && clear(tb, tp) && clear(tn, tp), `at 320 × 568 the strip or its note overlaps the pack strip: ${JSON.stringify({ tb, tn, tp })}`);
  // B-044: with a base near, the strip's base line ("Power 6 / 10 · Storage 0 / 120") made it 196 px: it ran over the meters
  await tiny.page.evaluate(() => {
    const w = window.__wt, g = w.map.grid, p = w.state.players[0], m = w.buildMode;
    const pt = Math.floor((p.x - g.x0) / g.tile), pz = Math.floor((p.z - g.z0) / g.tile);
    w.command({ type: 'setFreeBuild', player: 'p1', on: true });
    for (let r = 2; r < 14; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      const cx = pt + dx, cz = pz + dz;
      if (m.checkFlat('storage', cx, cz) || m.checkFlat('power', cx, cz - 3)) continue;
      w.command({ type: 'placeAt', player: 'p1', blueprint: 'storage', tx: cx - 1, tz: cz - 1, rot: 0 });
      w.command({ type: 'placeAt', player: 'p1', blueprint: 'power', tx: cx - 1, tz: cz - 4, rot: 0 });
      w.command({ type: 'setFreeBuild', player: 'p1', on: false });
      p.x = p.prevX = g.x0 + (cx + 0.5) * g.tile; p.z = p.prevZ = g.z0 + (cz + 0.5) * g.tile; // stand in the storage room
      return;
    }
  });
  check(await tiny.page.waitForFunction(() => /Storage/.test(document.querySelector('.wt-pack').innerText), null, { timeout: 20000 })
    .then(() => true, () => false), 'at 320 × 568 the pack strip shows no base line (no base near)');
  const bb = await tiny.page.locator('.wt-meters').boundingBox(), bp = await tiny.page.locator('.wt-pack').boundingBox();
  const spill = await tiny.page.evaluate(() => { const e = document.querySelector('.wt-pack'); return e.scrollWidth - e.clientWidth; });
  check(clear(bb, bp) && spill <= 1, `at 320 × 568 with a base near the pack strip overlaps the meters or its text spills: ${JSON.stringify({ bb, bp, spill })}`);
  if (small) await tiny.page.screenshot({ path: small });
  await tiny.context.close();

  // § a free world: no strip, no drain
  const free = await open(browser, url, { width: 390, height: 844 }, true);
  check(free.ok, 'Free build did not start (survival)');
  check(await untilSim(free.page, () => false, null, 3) || await free.page.evaluate(() =>
    document.querySelector('.wt-meters').hidden && window.__wt.state.players[0].suit === 100), 'a free world shows the strip or drains the suit');
  await free.context.close();
}
