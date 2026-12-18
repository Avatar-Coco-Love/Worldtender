// § smoke camera panel and auto-zoom indoors (D-119, Build 54): its own page, the story world. The View card's
// Settings button opens the camera panel (every button ≥ 44 px, on screen at 390 × 844, 320 × 568 and a phone on
// its side); a speed pick and a switch apply at once and are kept after a reload; key C opens and closes it. Then a
// shelter with a door is put down beside the explorer: walking in zooms the view in, walking out gives the old zoom
// back. One shot at 390 × 844 with the panel open. Every wait is in game time or a CI-length timeout.
import { untilSim } from './browser.mjs';

/** `url`: the served game. `check(ok, line)` records a result; `shot`: a screenshot path or null. */
export async function runCameraPanel(browser, url, check, shot) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await context.addInitScript(() => { try { localStorage.setItem('wt.quality', 'low'); } catch { /* none */ } }); // B-028
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => localStorage.setItem('wt.camera', '{"follow":false,"indoorZoom":true}')); // an older-shape save
  await page.reload({ waitUntil: 'load' });
  const until = (fn, arg, timeout = 30000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  const start = async () => { await page.getByRole('button', { name: 'Start' }).tap(); return until(() => window.__wt?.state.running); };
  check(await start(), 'Start did not start the story (camera panel smoke)');
  check(await page.evaluate(() => { const s = window.__wt.view.cameraSettings;
    return s.follow === false && s.indoorZoom === true && s.turnSpeed === 'normal' && s.invertTurn === false; }),
  'an older camera save did not load with the defaults for the new settings');

  // § the panel: View → Settings
  await page.getByRole('button', { name: 'View: presets and follow' }).tap();
  await page.getByRole('button', { name: 'Camera settings' }).tap();
  const panel = page.getByRole('dialog', { name: 'Camera settings' });
  check(await panel.isVisible(), 'the Settings button did not open the camera panel');
  const fit = () => page.evaluate(() => {
    const s = document.querySelector('.wt-cam-sheet'), r = s.getBoundingClientRect();
    const small = [...s.querySelectorAll('button')].map((b) => b.getBoundingClientRect()).filter((b) => b.width < 44 || b.height < 44).length;
    return { ok: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, small, n: s.querySelectorAll('button').length,
      box: [r.left, r.top, r.right, r.bottom].map(Math.round) };
  });
  const f0 = await fit();
  check(f0.ok && f0.small === 0 && f0.n === 11, `camera panel at 390×844: ${JSON.stringify(f0)} (want on screen, 11 buttons, none < 44 px)`);
  if (shot) await page.screenshot({ path: shot });
  await panel.getByRole('radio', { name: 'Fast' }).nth(1).tap(); // turn speed
  await panel.getByRole('switch', { name: 'Invert sideways drag' }).tap();
  await panel.getByRole('switch', { name: 'Follow behind me' }).tap();
  check(await page.evaluate(() => { const s = window.__wt.view.cameraSettings; return s.turnSpeed === 'fast' && s.invertTurn && s.follow; }),
    'the panel did not change turn speed, invert and follow');
  await panel.getByRole('button', { name: 'Done' }).tap();
  check(await panel.isHidden(), 'Done did not close the camera panel');
  await page.reload({ waitUntil: 'load' });
  check(await page.evaluate(() => { const s = window.__wt.view.cameraSettings; return s.turnSpeed === 'fast' && s.invertTurn && s.follow; }),
    'the panel\'s choices were not kept after a reload');
  check(await start(), 'Start did not start the story after the reload');
  await page.evaluate(() => window.__wt.view.setCameraSettings({ follow: false, turnSpeed: 'normal', invertTurn: false }));
  await page.keyboard.press('c');
  check(await panel.isVisible(), 'key C did not open the camera panel');
  await page.keyboard.press('c');
  check(await panel.isHidden(), 'key C did not close the camera panel');

  // § layout: a small phone and a phone on its side (the panel scrolls inside itself there)
  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }]) {
    await page.setViewportSize(size);
    await page.keyboard.press('c');
    const f = await fit();
    check(f.ok && f.small === 0, `camera panel at ${size.width}×${size.height}: ${JSON.stringify(f)}`);
    await page.keyboard.press('Escape');
  }
  await page.setViewportSize({ width: 390, height: 844 });

  // § auto-zoom indoors: a shelter with a door beside the explorer; in zooms in, out gives the zoom back
  const s = await page.evaluate(() => {
    const w = window.__wt, g = w.map.grid, p = w.state.players[0], m = w.buildMode;
    const pt = Math.floor((p.x - g.x0) / g.tile), pz = Math.floor((p.z - g.z0) / g.tile), out = [];
    for (let dz = -12; dz <= 12; dz++) for (let dx = -12; dx <= 12; dx++) {
      const cx = pt + dx, cz = pz + dz;
      if (Math.hypot(dx, dz) < 4 || m.checkFlat('storage', cx, cz) || m.checkFlat('storage', cx, cz + 3)) continue;
      out.push({ cx, cz, d: Math.hypot(dx, dz) });
    }
    return out.sort((a, b) => a.d - b.d)[0] ?? null;
  });
  check(s, 'no free spot for a room (indoor zoom)');
  if (s) {
    const room = await page.evaluate((s) => {
      const w = window.__wt, g = w.map.grid, p = w.state.players[0];
      w.command({ type: 'setFreeBuild', player: 'p1', on: true });
      w.command({ type: 'placeAt', player: 'p1', blueprint: 'storage', tx: s.cx - 1, tz: s.cz - 1, rot: 0 });
      const b = w.state.buildings[w.state.buildings.length - 1];
      w.command({ type: 'placeDoor', player: 'p1', id: b.id, opening: 0 });
      w.command({ type: 'setFreeBuild', player: 'p1', on: false });
      w.view.setZoom(0.25, true);
      return { id: b.id, x: g.x0 + (s.cx + 0.5) * g.tile, z: g.z0 + (s.cz + 0.5) * g.tile, ox: p.x, oz: p.z };
    }, s);
    await page.evaluate((r) => window.__wt.command({ type: 'moveTo', player: 'p1', x: r.x, z: r.z }), room);
    const inside = await untilSim(page, (r) => window.__wt.state.players[0].inBase === r.id, room, 30);
    const zin = inside && await untilSim(page, () => window.__wt.view.zoom.target === 0.6 && window.__wt.view.zoom.zoom > 0.59, null, 3);
    check(zin, `walking into a room did not zoom in (in ${inside}, zoom ${await page.evaluate(() => window.__wt.view.zoom.target)})`);
    await page.evaluate((r) => window.__wt.command({ type: 'moveTo', player: 'p1', x: r.ox, z: r.oz }), room);
    const out = await untilSim(page, () => window.__wt.state.players[0].inBase === -1, null, 30);
    const zout = out && await untilSim(page, () => window.__wt.view.zoom.target === 0.25 && window.__wt.view.zoom.zoom < 0.26, null, 3);
    check(zout, `walking out did not give the old zoom back (zoom ${await page.evaluate(() => window.__wt.view.zoom.target)})`);
  }
  check(errors.length === 0, `page errors in the camera panel smoke: ${errors.join(' | ')}`);
  await context.close();
}
