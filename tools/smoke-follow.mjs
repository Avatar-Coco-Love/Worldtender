// § smoke follow and presets (D-119, D-121): its own page, the story world. A walk to the side of the view turns the
// spin round behind the explorer (follow behind me); the View button opens a card with the presets and the Follow
// switch: Top-down tilts steeply, key 2 goes close, Overview comes back to the default (zoom included); the switch
// and key V turn follow off and on, and the choice is kept after a reload. The card fits a 320 × 568 phone and a
// phone on its side. Waits poll in game time or with CI-length timeouts. One shot at 390 × 844 with the card open.
import { untilSim } from './browser.mjs';

/** `url`: the served game. `check(ok, line)` records a result; `shot`: a screenshot path or null. */
export async function runFollow(browser, url, check, shot) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await context.addInitScript(() => { try { localStorage.setItem('wt.quality', 'low'); } catch { /* none */ } }); // B-028
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.goto(url, { waitUntil: 'load' });
  // The smokes start with follow off (browser.mjs; a fresh player's default, on, is a unit test): store on, reload.
  check(await page.evaluate(() => window.__wt.view.cameraSettings.follow === false), 'the smokes do not start with follow off');
  await page.evaluate(() => localStorage.setItem('wt.camera', '{"follow":true}'));
  await page.reload({ waitUntil: 'load' });
  await page.getByRole('button', { name: 'Start' }).tap();
  const until = (fn, arg, timeout = 30000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  check(await until(() => window.__wt?.state.running), 'Start did not start the story (follow smoke)');
  check(await page.evaluate(() => window.__wt.view.cameraSettings.follow === true), 'a stored follow on did not load');

  // § follow: walk about 14 m to the side of the view; the spin eases round behind the walk.
  const goal = await page.evaluate(async () => {
    const w = window.__wt, p = w.state.players[0], f = w.view.forward();
    for (const [r, a] of [[14, 0], [-14, 0], [12, 4], [-12, 4], [10, -3], [-10, -3]]) {
      const g = { x: p.x - f.z * r + f.x * a, z: p.z + f.x * r + f.z * a }; // right (or left) of the view
      w.command({ type: 'moveTo', player: 'p1', ...g });
      if (w.state.players[0].target) return { ...g, sx: p.x, sz: p.z };
    }
    return null;
  });
  check(goal, 'no reachable spot to the side of the view to walk to');
  if (goal) {
    const behind = (g) => { const w = window.__wt, a = Math.atan2(-(g.x - g.sx), -(g.z - g.sz));
      let d = a - w.view.orbit.azimuth; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      return Math.abs(d) * 180 / Math.PI; };
    const off0 = await page.evaluate(`(${behind})(${JSON.stringify(goal)})`);
    const turned = await untilSim(page, (g) => { const w = window.__wt, a = Math.atan2(-(g.x - g.sx), -(g.z - g.sz));
      let d = a - w.view.orbit.azimuth; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      return Math.abs(d) < 40 * Math.PI / 180; }, goal, 15);
    const off1 = await page.evaluate(`(${behind})(${JSON.stringify(goal)})`);
    check(off0 > 60 && turned, `walking to the side: the view stayed ${off1.toFixed(0)}° from behind the walk (was ${off0.toFixed(0)}°)`);
    await untilSim(page, () => window.__wt.state.players[0].target === null, null, 15);
  }

  // § presets: the View button opens the card; Top-down, key 2 (Close), then Overview (Reset: spin, tilt and zoom).
  const view = page.getByRole('button', { name: 'View: presets and follow' });
  await view.tap();
  const card = page.getByRole('group', { name: 'View' });
  check(await card.isVisible(), 'the View button did not open the view card');
  const sizes = await page.evaluate(() => [...document.querySelectorAll('.wt-view-card button')].map((b) => {
    const r = b.getBoundingClientRect(); return [r.width, r.height]; }));
  check(sizes.length === 4 && sizes.every(([w, h]) => w >= 44 && h >= 44), `view card buttons: ${JSON.stringify(sizes)} (want 4, all ≥ 44 px)`);
  if (shot) await page.screenshot({ path: shot });
  await page.getByRole('button', { name: 'Top-down view' }).tap();
  check(await card.isHidden(), 'the view card stayed open after a pick');
  check(await until(() => { const v = window.__wt.view; return !v.orbit.reset && Math.abs(v.orbit.tilt * 180 / Math.PI - 85) < 0.01; }),
    'Top-down did not tilt to 85°');
  await page.keyboard.press('2');
  check(await until(() => window.__wt.view.zoom.zoom > 0.97), 'key 2 did not go to the close view');
  await view.tap();
  await page.getByRole('button', { name: 'Overview view' }).tap();
  check(await until(() => { const v = window.__wt.view; return !v.orbit.reset && v.zoom.zoom === 0
    && Math.abs(v.orbit.azimuth - -0.75) < 1e-6 && Math.abs(v.orbit.tilt - 0.62) < 1e-6; }),
  'Overview did not come back to the default spin, tilt and zoom');

  // § the Follow switch and key V; the choice is kept after a reload
  await view.tap();
  const sw = page.getByRole('switch', { name: 'Follow behind me' });
  await sw.tap();
  check(await sw.getAttribute('aria-checked') === 'false' && await page.evaluate(() => window.__wt.view.cameraSettings.follow === false),
    'the Follow switch did not turn follow off');
  await page.reload({ waitUntil: 'load' });
  check(await page.evaluate(() => window.__wt.view.cameraSettings.follow === false), 'follow off was not kept after a reload');
  await page.getByRole('button', { name: 'Start' }).tap();
  await until(() => window.__wt?.state.running);
  await page.keyboard.press('v');
  check(await page.evaluate(() => window.__wt.view.cameraSettings.follow === true), 'key V did not turn follow back on');

  // § layout: the card stays on screen and clear of the view column on a small phone and a phone on its side
  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }]) {
    await page.setViewportSize(size);
    await view.tap();
    const fit = await page.evaluate(() => {
      const c = document.querySelector('.wt-view-card').getBoundingClientRect(), col = document.querySelector('.wt-view').getBoundingClientRect();
      return { ok: c.left >= 0 && c.top >= 0 && c.right <= innerWidth && c.bottom <= innerHeight && c.right <= col.left, c: [c.left, c.top, c.right, c.bottom].map(Math.round) };
    });
    check(fit.ok, `view card at ${size.width}×${size.height} is off screen or over the view buttons (${fit.c})`);
    await page.keyboard.press('Escape');
  }
  check(errors.length === 0, `page errors in the follow smoke: ${errors.join(' | ')}`);
  await context.close();
}
