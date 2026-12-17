// § smoke ladder (M3 step 5b, systems/floors.md): with free build, a shelter, a corridor and a power unit in one link
// and a storage room on the shelter. In build mode the Ladder card, tapped on the shelter's middle tile, puts a ladder
// in (a hatch shows in the floor above). Out of build mode, a tap on the upper room's floor walks in through the door,
// climbs the ladder and stands upstairs: the explorer is drawn on the upper floor and the upper room's roof fades.
// A tap on the ground outside climbs back down. One screenshot with the explorer upstairs. Build 49: the action
// button (Enter, Exit) and a tap that snaps to the doorway; one screenshot with the button.
import { steadyScreen, untilSim, tapMap } from './browser.mjs';

/** The game is running, out of build mode, pack empty. `check(ok, line)` records a result. */
export async function checkLadder(page, check, shot, actionShot) {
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
  await tapMap(page, mid.x, mid.y, check);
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
  await tapMap(page, up.at.x, up.at.y, check);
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
  await tapMap(page, out.x, out.y, check);
  check(await walk(() => { const p = window.__wt.state.players[0]; return p.level === 0 && !p.target; }, null, 60),
    'the explorer did not climb back down');
  await checkAction(page, check, s, walk, until, actionShot);
  await done();
}

/** § action button and forgiving taps (Build 49, D-118): by the shelter's door outside the button says Enter and walks
 * in; inside by the door Enter (the key) walks out; a tap 1 m off the doorway still goes in; zoomed out, taps
 * on the floor inside walk there (B-042, B-043). The shelter spans
 * cx−1…cx+1, cz−1…cz+1 with its door on the +z side (doorway tile cx, cz+1; outside cx, cz+2). */
async function checkAction(page, check, s, walk, until, shotPath) {
  const tile = (tx, tz) => page.evaluate(({ tx, tz }) => { const g = window.__wt.map.grid; return { x: g.x0 + (tx + 0.5) * g.tile, z: g.z0 + (tz + 0.5) * g.tile }; }, { tx, tz });
  const stand = async (p) => { await page.evaluate((p) => window.__wt.command({ type: 'moveTo', player: 'p1', x: p.x, z: p.z }), p);
    return walk(() => { const q = window.__wt.state.players[0]; return !q.target && !q.climb; }, null, 30); };
  const inside = () => page.evaluate((s) => { const w = window.__wt, g = w.map.grid, p = w.state.players[0];
    const tx = Math.floor((p.x - g.x0) / g.tile), tz = Math.floor((p.z - g.z0) / g.tile); return Math.abs(tx - s.cx) <= 1 && Math.abs(tz - s.cz) <= 1; }, s);
  const kind = () => page.evaluate(() => window.__wt.action.kind());
  const out = await tile(s.cx, s.cz + 2);
  check(await stand(out), 'the explorer did not reach the shelter door');
  check(await until(() => window.__wt.action.kind() === 'enter', null, 5000), `outside the door the button is not Enter: ${await kind()}`);
  if (shotPath) { await page.waitForTimeout(400); await page.screenshot({ path: shotPath }); }
  await page.locator('.wt-act').tap();
  check(await walk(() => { const p = window.__wt.state.players[0]; return !p.target; }, null, 20) && await inside(),
    'the Enter button did not walk the explorer in');
  check(await until(() => window.__wt.action.kind() === 'exit', null, 5000), `inside by the door the button is not Exit: ${await kind()}`);
  await page.keyboard.press('Enter');
  check(await walk(() => { const p = window.__wt.state.players[0]; return !p.target; }, null, 20) && !(await inside()),
    'the Enter key did not walk the explorer out');
  // a tap 1 m to the side of the doorway's middle snaps to it (a finger's reach, at most 1.2 m of ground: B-042)
  check(await stand(await tile(s.cx + 3, s.cz + 4)), 'the explorer did not step back from the door');
  const door = await tile(s.cx, s.cz + 1);
  await page.evaluate(() => window.__wt.view.setZoom(0.4, true));
  await steadyScreen(page, door.x, door.z);
  const at = await page.evaluate((d) => { const w = window.__wt, z = d.z + w.map.grid.tile / 2;
    return w.view.toScreen(d.x + 1, z, (w.buildings.floorAt(d.x, d.z) ?? 0) + 1.1); }, door);
  await tapMap(page, at.x, at.y, check);
  const sent = await page.evaluate(() => window.__wt.lastTap);
  check(sent?.type === 'moveTo' && Math.hypot(sent.x - door.x, sent.z - door.z) < 0.1, `a tap 1 m off the doorway did not snap in: ${JSON.stringify(sent)}`);
  check(await walk(() => { const p = window.__wt.state.players[0]; return !p.target; }, null, 20) && await inside(), 'the snapped tap did not walk in');
  // B-042, B-043: zoomed out, inside, a tap on the floor away from the ladder walks there: it does not climb (44 px
  // was ~5 m of ground) or go out (by the far wall the tap fell through the floor to the ground beyond it)
  await page.evaluate(() => window.__wt.view.setZoom(0, true));
  for (const [dx, dz] of [[-1, -1], [-1, 1]]) { // the corners clear of the drawn ladder and door frame
    const spot = await tile(s.cx + dx, s.cz + dz);
    await steadyScreen(page, spot.x, spot.z);
    const p = await page.evaluate((d) => { const w = window.__wt; return w.view.toScreen(d.x, d.z, w.buildings.floorAt(d.x, d.z) ?? undefined); }, spot);
    await tapMap(page, p.x, p.y, check);
    const t = await page.evaluate(() => { const w = window.__wt, t = w.lastTap; return { ...t, room: t.x !== undefined && w.buildings.floorAt(t.x, t.z) !== null }; });
    check(t.type === 'moveTo' && !t.level && t.room && Math.hypot(t.x - spot.x, t.z - spot.z) < 1,
      `zoomed out, a tap on the shelter's floor at (${dx}, ${dz}) did not walk there: ${JSON.stringify(t)}`);
    await walk(() => !window.__wt.state.players[0].target, null, 20);
  }
  await page.evaluate(() => window.__wt.view.setZoom(0.4, true));
  // B-040: from outside, a tap high on the upper room's wall lands inside the base, not on the ground behind it
  check(await stand(await tile(s.cx + 3, s.cz + 4)), 'the explorer did not step back out');
  const wall = await tile(s.cx + 1, s.cz + 1);
  await steadyScreen(page, wall.x, wall.z);
  const hi = await page.evaluate((d) => { const w = window.__wt, z = d.z + w.map.grid.tile / 2;
    return w.view.toScreen(d.x, z, (w.buildings.floorAt(d.x, d.z) ?? 0) + 5); }, wall);
  await tapMap(page, hi.x, hi.y, check);
  check(await walk(() => { const p = window.__wt.state.players[0]; return !p.target; }, null, 30) && await inside(),
    `a tap on the base's wall did not walk in: ${JSON.stringify(await page.evaluate(() => window.__wt.lastTap))}`);
}
