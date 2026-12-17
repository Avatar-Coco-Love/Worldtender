// § smoke floors (M3 step 5a, systems/floors.md): with free build, a shelter, a corridor and a power unit in one link.
// In build mode the floor switch's Upper button (also PageUp) shows the upper floor; the storage card, tapped over
// the shelter, puts a storage room on top: it lights from the link below and the shelter hides its roof. Back on the
// ground (PageDown) the shelter is locked ("Something stands on it", take-down off). Walking into the shelter fades the
// floor above with the roof. One screenshot on the upper floor in build mode.
import { untilSim, tapMap } from './browser.mjs';

/** The game is running, out of build mode, pack empty. `check(ok, line)` records a result. */
export async function checkFloors(page, check, shot) {
  const walk = (fn, arg, simSeconds) => untilSim(page, fn, arg, simSeconds); // game time, not real time (B-026)
  const until = (fn, arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  await page.evaluate(() => window.__wt.command({ type: 'setFreeBuild', player: 'p1', on: true }));
  await page.keyboard.press('b');
  await until(() => window.__wt.buildMode.active() && Math.abs(window.__wt.view.zoom.zoom - 0.25) < 0.02, null, 5000);
  const s = await page.evaluate(() => {
    const w = window.__wt, g = w.map.grid, p = w.state.players[0], m = w.buildMode;
    const pt = Math.floor((p.x - g.x0) / g.tile), pz = Math.floor((p.z - g.z0) / g.tile), out = [];
    const scr = (cx, cz) => w.view.toScreen(g.x0 + (cx + 0.5) * g.tile, g.z0 + (cz + 0.5) * g.tile);
    const on = (q) => q.y > 260 && q.y < 560 && q.x > 90 && q.x < 330;
    for (let dz = -14; dz <= 14; dz++) for (let dx = -14; dx <= 14; dx++) {
      const cx = pt + dx, cz = pz + dz;
      if (m.checkFlat('shelter', cx, cz) || m.checkFlat('corridor', cx, cz - 3) || m.checkFlat('power', cx, cz - 6) || !on(scr(cx, cz))) continue;
      out.push({ cx, cz, d: Math.hypot(dx, dz - 3) });
    }
    return out.sort((x, y) => x.d - y.d)[0] ?? null;
  });
  check(s, 'no free spot on screen for a shelter, a corridor and a power unit');
  const done = async () => page.evaluate(() => { const w = window.__wt; if (w.buildMode.active()) w.buildMode.toggle();
    w.command({ type: 'clearBuildings', player: 'p1' }); w.command({ type: 'setFreeBuild', player: 'p1', on: false }); w.view.setZoom(0, true); });
  if (!s) { await done(); return; }
  await page.evaluate((s) => {
    const w = window.__wt, put = (blueprint, tx, tz) => w.command({ type: 'placeAt', player: 'p1', blueprint, tx, tz, rot: 0 });
    put('shelter', s.cx - 1, s.cz - 1); put('corridor', s.cx, s.cz - 4); put('power', s.cx - 1, s.cz - 7);
  }, s);
  check(await until(() => window.__wt.buildings.info().lit === 3, null, 3000), 'the ground link did not light');

  // § the floor switch: Upper shows the upper floor; the storage card tapped over the shelter goes on top
  await page.getByRole('button', { name: 'Upper floor (Page Up)' }).tap();
  check(await page.evaluate(() => window.__wt.buildMode.debug().floor === 1 && window.__wt.buildings.info().level === 1),
    'the Upper button did not switch the floor');
  const box = await page.locator('.wt-floors button').first().boundingBox();
  check(box && box.width >= 44 && box.height >= 44, `the floor buttons are under 44 px: ${JSON.stringify(box)}`);
  const at = await page.evaluate((s) => { const w = window.__wt, g = w.map.grid, y = w.buildings.upperY(s.cx - 1, s.cz - 1, 3, 3);
    return w.view.toScreen(g.x0 + (s.cx + 0.5) * g.tile, g.z0 + (s.cz + 0.5) * g.tile, y); }, s);
  await tapMap(page, at.x, at.y, check); // the spot first (on the plane at the wall tops), then the card
  await page.locator('.wt-card[data-id="storage"]').tap();
  const gh = await page.evaluate(() => window.__wt.buildMode.debug().ghost);
  check(gh && gh.tx === s.cx - 1 && gh.tz === s.cz - 1 && gh.level === 1 && gh.why === '',
    `the upper ghost is not on the shelter: ${JSON.stringify(gh)} (want ${s.cx - 1}, ${s.cz - 1})`);
  await page.getByRole('button', { name: 'Build here (Enter)' }).tap();
  check(await until(() => { const i = window.__wt.buildings.info(); return i.upper === 1 && i.covered === 1 && i.lit === 4; }, null, 3000),
    `the storage room did not go on top, lit: ${JSON.stringify(await page.evaluate(() => window.__wt.buildings.info()))}`);
  if (shot) {
    await page.waitForTimeout(400); // the dim fade
    await page.screenshot({ path: shot });
  }

  // § locks: back on the ground the shelter cannot be taken down
  await page.keyboard.press('PageDown');
  const g0 = await page.evaluate((s) => { const w = window.__wt, g = w.map.grid; return w.view.toScreen(g.x0 + (s.cx + 0.5) * g.tile, g.z0 + (s.cz + 0.5) * g.tile); }, s);
  await tapMap(page, g0.x, g0.y, check);
  await until(() => !document.querySelector('.wt-ghost')?.hidden, null, 3000);
  const sel = await page.evaluate(() => window.__wt.buildMode.debug());
  const why = await page.locator('.wt-ghost-why').innerText().catch(() => '');
  const off = await page.getByRole('button', { name: 'Take down' }).isDisabled().catch(() => false);
  check(sel.floor === 0 && sel.selected !== null && /Something stands on it/.test(why) && off,
    `the shelter under the storage room is not locked: ${JSON.stringify(sel)} "${why}" disabled ${off}`);
  await page.keyboard.press('b');
  await until(() => !window.__wt.buildMode.active(), null, 3000);

  // § inside: walk into the shelter; the floor above fades away with the roof
  await page.evaluate((s) => { const g = window.__wt.map.grid; window.__wt.view.setZoom(0.45, true);
    window.__wt.command({ type: 'moveTo', player: 'p1', x: g.x0 + (s.cx + 0.5) * g.tile, z: g.z0 + (s.cz + 0.5) * g.tile }); }, s);
  check(await walk(() => window.__wt.buildings.info().cutaway === 4, null, 30), 'walking inside did not fade the floor above');
  await done();
}
