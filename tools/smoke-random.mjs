// § smoke Random base (Build 37, systems/free-build.md § Build 37): its own page. In a free world the Random base
// button sits above Build (≥ 44 px), hidden in build mode; two taps build two separate whole bases, the note reads
// "Random base: n pieces" and clears after 3 s of game time (sim seconds, so slow CI frames do not cut it short),
// and the camera does not move. In the story it never shows.
// Waits poll with CI-length timeouts: CI draws in slow software WebGL (Build 36 lesson). One shot at 390 × 844.
import { untilSim } from './browser.mjs';

/** `url`: the served game. `check(ok, line)` records a result; `shot`: a screenshot path or null. */
export async function runRandom(browser, url, check, shot) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  const until = (fn, arg, timeout = 20000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);

  // § the story: no Random base button
  await page.goto(url, { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Start' }).tap();
  check(await until(() => window.__wt.state.running, null, 30000), 'Start did not start the story');
  check(await page.locator('.wt-rbtn').isHidden(), 'the Random base button shows in the story world');

  // § a free world: the button above Build
  await page.goto(url, { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Free build' }).tap();
  check(await until(() => window.__wt.state.running && window.__wt.state.mode === 'free', null, 30000), 'Free build did not start');
  check(await until(() => { const b = document.querySelector('.wt-rbtn'); return !!b && !b.hidden; }), 'no Random base button in a free world');
  const rb = await page.locator('.wt-rbtn').boundingBox(), bb = await page.locator('.wt-bbtn').boundingBox();
  check(rb && bb && rb.height >= 44 && rb.width >= 44 && rb.y + rb.height <= bb.y && Math.abs(rb.x - bb.x) < 1 && rb.x >= 0,
    `the Random base button is not ≥ 44 px, just above Build: ${JSON.stringify({ rb, bb })}`);
  // hidden in build mode, back after
  await page.keyboard.press('b');
  check(await until(() => window.__wt.buildMode.active() && document.querySelector('.wt-rbtn').hidden), 'Random base shows in build mode');
  await page.keyboard.press('b');
  check(await until(() => !window.__wt.buildMode.active() && Math.abs(window.__wt.view.zoom.zoom - window.__wt.view.zoom.target) < 0.01
    && !document.querySelector('.wt-rbtn').hidden), 'Random base did not come back after build mode');

  // § two taps: two separate bases, the note, the camera still
  const cam0 = await page.evaluate(() => ({ z: window.__wt.view.zoom.zoom, a: window.__wt.view.orbit.azimuth }));
  await page.locator('.wt-rbtn').tap();
  check(await until(() => window.__wt.state.buildings.length >= 4), 'the first Random base did not build');
  check(await until(() => /Random base: \d+ pieces/.test(document.querySelector('.wt-pack').innerText)),
    'the note "Random base: n pieces" did not show');
  const n1 = await page.evaluate(() => window.__wt.state.buildings.length);
  await page.keyboard.press('n');
  check(await until((n) => window.__wt.state.buildings.length >= n + 4, n1), 'N did not build a second base');
  check(await until(() => /Random base: \d+ pieces/.test(document.querySelector('.wt-pack').innerText)),
    'no note after the second tap');
  if (shot) await page.screenshot({ path: shot }); // while the note shows
  const r = await page.evaluate(() => {
    const s = window.__wt.state;
    return { taps: s.prefabs, pieces: s.buildings.length, done: s.buildings.every((b) => b.built === 1),
      upper: s.buildings.filter((b) => b.level === 1).length, text: document.querySelector('.wt-pack').innerText };
  });
  check(r.taps === 2 && r.done && r.upper >= 1, `two taps did not give two finished bases: ${JSON.stringify(r)}`);
  const cam1 = await page.evaluate(() => ({ z: window.__wt.view.zoom.zoom, a: window.__wt.view.orbit.azimuth }));
  check(Math.abs(cam1.z - cam0.z) < 1e-3 && Math.abs(cam1.a - cam0.a) < 1e-3, `the camera moved: ${JSON.stringify({ cam0, cam1 })}`);
  check(await untilSim(page, () => !/Random base/.test(document.querySelector('.wt-pack').innerText), null, 6),
    'the Random base note did not clear after 3 s of game time');
  // § held keys (Audit 40): a held N builds one base, not one per key repeat; a held B opens build mode once.
  await page.keyboard.down('n'); await page.keyboard.down('n'); await page.keyboard.down('n'); // the 2nd and 3rd repeat
  await page.keyboard.up('n');
  const taps = await page.evaluate(() => window.__wt.state.prefabs);
  check(taps === 3, `a held N built ${taps - 2} bases (want 1)`);
  await page.keyboard.down('b'); await page.keyboard.down('b');
  await page.keyboard.up('b');
  check(await page.evaluate(() => window.__wt.buildMode.active()), 'a held B opened and closed build mode (key repeat)');
  await page.keyboard.press('b');
  check(!errors.length, `page errors with Random base: ${errors.join(' | ')}`);
  await context.close();
}
