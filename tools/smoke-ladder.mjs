// § smoke ladder (M3 step 5b, systems/floors.md): with free build, a shelter, a corridor and a power unit in one link
// and a storage room on the shelter. In build mode the Ladder card, tapped on the shelter's middle tile, puts a ladder
// in (a hatch shows in the floor above). Out of build mode, a tap on the upper room's floor walks in through the door,
// climbs the ladder and stands upstairs: the explorer is drawn on the upper floor and the upper room's roof fades.
// A tap on the ground outside climbs back down. One screenshot with the explorer upstairs.
import { untilSim } from './browser.mjs';

/** The game is running, out of build mode, pack empty. `check(ok, line)` records a result. */
export async function checkLadder(page, check, shot) {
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
  check(s, 'no free spot on screen for the ladder base');
  const done = async () => page.evaluate(() => { const w = window.__wt; if (w.buildMode.active()) w.buildMode.toggle();
    w.command({ type: 'clearBuildings', player: 'p1' }); w.command({ type: 'setFreeBuild', player: 'p1', on: false }); w.view.setZoom(0, true); });
  if (!s) { await done(); return; }
  await page.evaluate((s) => {
    const w = window.__wt, put = (blueprint, tx, tz, level) => w.command({ type: 'placeAt', player: 'p1', blueprint, tx, tz, rot: 0, level });
    put('shelter', s.cx - 1, s.cz - 1); put('corridor', s.cx, s.cz - 4); put('power', s.cx - 1, s.cz - 7);
    put('storage', s.cx - 1, s.cz - 1, 1);
  }, s);
  check(await until(() => { const i = window.__wt.buildings.info(); return i.lit === 4 && i.upper === 1; }, null, 3000),
    'the base with a room on top did not stand and light');

  // § the ladder part: the card, then the shelter's middle tile (seen through the dimmed floor above), then ✓
  await page.locator('.wt-card[data-id="ladder"]').tap();
  const mid = await page.evaluate((s) => { const w = window.__wt, g = w.map.grid, x = g.x0 + (s.cx + 0.5) * g.tile, z = g.z0 + (s.cz + 0.5) * g.tile;
    return w.view.toScreen(x, z, w.buildings.floorAt(x, z) ?? undefined); }, s);
  await page.touchscreen.tap(mid.x, mid.y);
  const gh = await page.evaluate(() => window.__wt.buildMode.debug().ghost);
  check(gh && gh.tx === s.cx && gh.tz === s.cz && gh.why === '', `the ladder ghost is not on the shelter's middle: ${JSON.stringify(gh)}`);
  await page.getByRole('button', { name: 'Build here (Enter)' }).tap();
  check(await until(() => window.__wt.buildings.info().ladders === 1, null, 3000), 'the ladder did not go in');
  await page.keyboard.press('b');
  await until(() => !window.__wt.buildMode.active(), null, 3000);

  // § up: a tap on the upper room's floor (its far corner, clear of the explorer) walks in and climbs
  await page.evaluate(() => window.__wt.view.setZoom(0.4, true));
  await until(() => window.__wt.buildings.info().cutaway === 0, null, 5000); // the floor above is whole again (no dim)
  const up = await page.evaluate((s) => {
    const w = window.__wt, g = w.map.grid, x = g.x0 + (s.cx - 0.5) * g.tile, z = g.z0 + (s.cz - 0.5) * g.tile;
    const room = w.state.buildings.find((b) => b.level === 1), y = w.buildings.floorAt(x, z, 1);
    return { at: w.view.toScreen(x, z, y), y, id: room.id };
  }, s);
  await page.touchscreen.tap(up.at.x, up.at.y);
  const target = await page.evaluate(() => window.__wt.state.players[0].target);
  check(target?.level === 1, `the tap on the upper floor did not aim upstairs: ${JSON.stringify(target)}`);
  check(await walk(() => { const p = window.__wt.state.players[0]; return p.level === 1 && !p.target; }, null, 60),
    `the explorer did not climb up: ${JSON.stringify(await page.evaluate(() => { const p = window.__wt.state.players[0];
      return { level: p.level, x: p.x, z: p.z, target: p.target }; }))}`);
  await page.waitForTimeout(500); // the climb ease and the cutaway fade
  const drawn = await page.evaluate(() => window.__wt.view.explorer().y);
  check(Math.abs(drawn - up.y) < 0.25, `the explorer is not drawn on the upper floor (y ${drawn.toFixed(2)}, floor ${up.y.toFixed(2)})`);
  const cut = await page.evaluate((id) => { const i = window.__wt.buildings.info(); return { cutaway: i.cutaway, hatches: i.hatches }; }, up.id);
  check(cut.cutaway >= 1 && cut.hatches === 1, `upstairs the roof did not fade or the hatch is hidden: ${JSON.stringify(cut)}`);
  if (shot) await page.screenshot({ path: shot });

  // § down: a tap on the ground in front of the door climbs down and walks out
  const out = await page.evaluate((s) => { const w = window.__wt, g = w.map.grid, x = g.x0 + (s.cx + 0.5) * g.tile, z = g.z0 + (s.cz + 3.5) * g.tile;
    return w.view.toScreen(x, z); }, s);
  await page.touchscreen.tap(out.x, out.y);
  check(await walk(() => { const p = window.__wt.state.players[0]; return p.level === 0 && !p.target; }, null, 60),
    'the explorer did not climb back down');
  await done();
}
