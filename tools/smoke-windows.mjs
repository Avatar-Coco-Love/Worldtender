// § smoke windows (M3 step 5c, systems/floors.md): with free build, a shelter with a storage room on top. In build
// mode the Window card, tapped on the ground just west of the shelter's back corner, aims at that plain wall side;
// ✓ puts a window in (a see-through pane). On the upper floor a tap on the room's corner tile puts one upstairs.
// A tap next to a door's side says why not. One screenshot with both windows.
import { steadyScreen, tapMap } from './browser.mjs';
/** The game is running, out of build mode, pack empty. `check(ok, line)` records a result. */
export async function checkWindows(page, check, shot) {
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
      // every tile the checks tap must be clear of the buttons (B-041: the door's front tile, cz + 2, was at x 340, under
      // the view controls, so the tap missed the map)
      if (m.checkFlat('shelter', cx, cz) || !on(scr(cx, cz)) || !on(scr(cx - 2, cz - 1)) || !on(scr(cx, cz + 2))) continue;
      out.push({ cx, cz, d: Math.hypot(dx, dz - 3) });
    }
    return out.sort((x, y) => x.d - y.d)[0] ?? null;
  });
  check(s, 'no free spot on screen for the window shelter');
  const done = async () => page.evaluate(() => { const w = window.__wt; if (w.buildMode.active()) w.buildMode.toggle();
    w.command({ type: 'clearBuildings', player: 'p1' }); w.command({ type: 'setFreeBuild', player: 'p1', on: false }); w.view.setZoom(0, true); });
  if (!s) { await done(); return; }
  await page.evaluate((s) => {
    const w = window.__wt, put = (blueprint, level) => w.command({ type: 'placeAt', player: 'p1', blueprint, tx: s.cx - 1, tz: s.cz - 1, rot: 0, level });
    put('shelter'); put('storage', 1);
  }, s);
  check(await until(() => window.__wt.buildings.info().upper === 1, null, 3000), 'the shelter with a room on top did not stand');
  const tap = async (cx, cz, level) => {
    await steadyScreen(page, ...(await page.evaluate(({ cx, cz }) => { const g = window.__wt.map.grid; // B-030: settle first
      return [g.x0 + (cx + 0.5) * g.tile, g.z0 + (cz + 0.5) * g.tile]; }, { cx, cz })));
    const at = await page.evaluate(({ cx, cz, level }) => { const w = window.__wt, g = w.map.grid, x = g.x0 + (cx + 0.5) * g.tile, z = g.z0 + (cz + 0.5) * g.tile;
      return w.view.toScreen(x, z, level ? w.buildings.floorAt(x, z, 1) ?? undefined : undefined); }, { cx, cz, level });
    await tapMap(page, at.x, at.y, check);
    return page.evaluate(() => window.__wt.buildMode.debug().ghost);
  };

  // § ground: the Window card, then the tile west of the back corner (its west wall side), then ✓
  await page.locator('.wt-card[data-id="window"]').tap();
  const door = await tap(s.cx, s.cz + 2, 0); // in front of the door: an opening, said so
  check(door && door.why === 'opening', `next to the door the window ghost did not say why: ${JSON.stringify(door)}`);
  const gh = await tap(s.cx - 2, s.cz - 1, 0);
  check(gh && gh.why === '' && gh.window?.side === 'w' && gh.window?.at === 0, `the window ghost is not on the west wall: ${JSON.stringify(gh)}`);
  check(await page.evaluate(() => window.__wt.buildings.info().doorGhost), 'no window ghost is drawn');
  await page.getByRole('button', { name: 'Build here (Enter)' }).tap();
  check(await until(() => window.__wt.buildings.info().windows === 1, null, 3000), 'the window did not go in');

  // § upper: the switch, then the room's back corner tile, then ✓
  await page.evaluate(() => window.__wt.buildMode.setFloor(1));
  const up = await tap(s.cx - 1, s.cz - 1, 1);
  check(up && up.why === '' && up.level === 1 && up.window, `the upper window ghost does not fit: ${JSON.stringify(up)}`);
  await page.getByRole('button', { name: 'Build here (Enter)' }).tap();
  check(await until(() => window.__wt.buildings.info().windows === 2, null, 3000), 'the upper window did not go in');
  const paid = await page.evaluate(() => window.__wt.state.buildings.map((b) => (b.windows ?? []).length));
  check(paid.join() === '1,1', `windows are not on their rooms: ${paid.join()}`);
  await page.keyboard.press('b');
  await until(() => !window.__wt.buildMode.active(), null, 3000);
  if (shot) await page.screenshot({ path: shot });
  await done();
}
