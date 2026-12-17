// § smoke place (Build 44, D-104, D-109): with free build, a power unit; the corridor's ghost, put 8 tiles off, is
// dragged by one finger to a tile beside the power unit's opening: it slides, snaps (one joint) and the camera stays
// put; lifting leaves the ghost there unbuilt. A second finger's twist turns it a quarter turn clockwise on screen
// (not the camera); a pinch with a finger on the ghost still zooms; Shift+T turns it back. Touches go through CDP; the
// checks read the decision from __wt, never timing (B-033). One screenshot of the snapped ghost.
import { steadyScreen, tapMap } from './browser.mjs';

/** The game is running, out of build mode. `check(ok, line)` records a result. */
export async function checkPlace(page, context, check, shot) {
  const until = (fn, arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  const cdp = await context.newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const cam = () => page.evaluate(() => ({ a: window.__wt.view.orbit.azimuth, t: window.__wt.view.orbit.tilt, z: window.__wt.view.zoom.target }));
  const dbg = () => page.evaluate(() => window.__wt.buildMode.debug());
  await page.evaluate(() => window.__wt.command({ type: 'setFreeBuild', player: 'p1', on: true }));
  await page.keyboard.press('b');
  await until(() => window.__wt.buildMode.active() && Math.abs(window.__wt.view.zoom.zoom - 0.25) < 0.02, null, 5000);
  const p = await page.evaluate(() => { const q = window.__wt.state.players[0]; return { x: q.x, z: q.z }; });
  await steadyScreen(page, p.x, p.z);
  // § a spot: the power unit centred on (cx, cz); the corridor starts 8 tiles along (ax, az) and is dragged to the
  // tile one off the line beside the opening (as smoke-modules taps it), all on screen above the tray.
  const s = await page.evaluate(() => {
    const w = window.__wt, g = w.map.grid, q = w.state.players[0], m = w.buildMode;
    const pt = Math.floor((q.x - g.x0) / g.tile), pz = Math.floor((q.z - g.z0) / g.tile), out = [];
    const scr = (cx, cz) => w.view.toScreen(g.x0 + (cx + 0.5) * g.tile, g.z0 + (cz + 0.5) * g.tile);
    const on = (v) => v.y > 200 && v.y < 600 && v.x > 40 && v.x < 350;
    for (let dz = -12; dz <= 12; dz++) for (let dx = -12; dx <= 12; dx++) for (const v of [true, false]) {
      const cx = pt + dx, cz = pz + dz, ax = v ? 0 : 1, az = v ? 1 : 0;
      if (m.checkFlat('power', cx, cz) || m.checkFlat('corridor', cx + 3 * ax, cz + 3 * az, v ? 0 : 1) || m.checkFlat('corridor', cx + 8 * ax, cz + 8 * az)) continue;
      const from = scr(cx + 8 * ax, cz + 8 * az), to = scr(cx + 3 * ax + az, cz + 3 * az + ax), mid = scr(cx + 3 * ax, cz + 3 * az);
      if (on(scr(cx, cz)) && on(from) && on(to) && Math.hypot(from.x - to.x, from.y - to.y) > 60)
        out.push({ cx, cz, v, ax, az, from, to, mid, far: { tx: cx + 8 * ax, tz: cz + 8 * az }, d: Math.hypot(dx, dz) });
    }
    return out.sort((a, b) => a.d - b.d)[0] ?? null;
  });
  check(s, 'no free strip on screen to drag a corridor to a power unit');
  const done = () => page.evaluate(() => { const w = window.__wt; if (w.buildMode.active()) w.buildMode.toggle();
    w.command({ type: 'clearBuildings', player: 'p1' }); w.command({ type: 'setFreeBuild', player: 'p1', on: false }); w.view.setZoom(0, true); });
  if (!s) { await done(); return; }
  await page.evaluate((s) => window.__wt.command({ type: 'placeAt', player: 'p1', blueprint: 'power', tx: s.cx - 1, tz: s.cz - 1, rot: 0 }), s);
  await page.locator('.wt-card[data-id="corridor"]').tap();
  await tapMap(page, s.from.x, s.from.y, check);
  const g0 = (await dbg()).ghost;
  check(g0 && g0.joints === 0 && (await dbg()).site?.cx === s.far.tx, `the corridor ghost 8 tiles off is not a lone ghost there: ${JSON.stringify(g0)}`);

  // § drag: one finger on the ghost slides it; near the opening it snaps; the camera does not turn.
  const c0 = await cam();
  await touch('touchStart', [[s.from.x, s.from.y]]);
  for (let i = 1; i <= 10; i++) await touch('touchMove', [[s.from.x + (s.to.x - s.from.x) * i / 10, s.from.y + (s.to.y - s.from.y) * i / 10]]);
  const held = await dbg();
  await touch('touchEnd', []);
  const want = s.v ? { tx: s.cx, tz: s.cz + 2, rot: 0 } : { tx: s.cx + 2, tz: s.cz, rot: 1 };
  const g1 = (await dbg()).ghost, c1 = await cam();
  check(g1 && g1.tx === want.tx && g1.tz === want.tz && g1.rot === want.rot && g1.joints === 1 && g1.why === '',
    `dragging the ghost to the opening did not snap it: ${JSON.stringify(g1)} (want ${JSON.stringify(want)}, held ${JSON.stringify(held.site)})`);
  check(c1.a === c0.a && c1.t === c0.t, 'dragging the ghost turned or tilted the camera');
  check(await page.evaluate(() => window.__wt.state.buildings.length) === 1 && (await dbg()).pick === 'corridor', 'lifting the dragged ghost built it or dropped the pick');
  check(await until(() => window.__wt.buildings.info().ghostJoints === 1, null, 5000), 'the snapped joint does not glow');
  if (shot) await page.screenshot({ path: shot });

  // § twist: a finger on the ghost and a second one turning 50° clockwise round it turns the piece one quarter turn
  // clockwise on screen; the camera does not spin.
  const r0 = (await dbg()).rot;
  const cw = await page.evaluate(({ tx, tz }) => { const w = window.__wt, g = w.map.grid, x = g.x0 + (tx + 0.5) * g.tile, z = g.z0 + (tz + 0.5) * g.tile;
    const c = w.view.toScreen(x, z), a = w.view.toScreen(x, z + g.tile), b = w.view.toScreen(x + g.tile, z);
    return (a.x - c.x) * (b.y - c.y) - (a.y - c.y) * (b.x - c.x) >= 0 ? 1 : -1; }, { tx: want.tx + (s.v ? 0 : 1), tz: want.tz + (s.v ? 1 : 0) });
  const A = [s.mid.x, s.mid.y], R = 60;
  await touch('touchStart', [A]);
  await touch('touchStart', [A, [A[0] + R, A[1]]]);
  for (let i = 1; i <= 10; i++) { const a = (5 * i * Math.PI) / 180; await touch('touchMove', [A, [A[0] + R * Math.cos(a), A[1] + R * Math.sin(a)]]); }
  await touch('touchEnd', []);
  const r1 = (await dbg()).rot, c2 = await cam();
  check(r1 === (r0 + cw + 4) % 4, `a 50° clockwise twist on the ghost turned it ${r0} → ${r1} (want ${(r0 + cw + 4) % 4})`);
  check(Math.abs(c2.a - c1.a) < 1e-9, 'the twist on the ghost spun the camera');

  // § a pinch with one finger on the ghost is still the camera's zoom; Shift+T turns the piece back.
  await touch('touchStart', [A]);
  await touch('touchStart', [A, [A[0] + 40, A[1]]]);
  for (let i = 1; i <= 8; i++) await touch('touchMove', [A, [A[0] + 40 + 12 * i, A[1]]]);
  await touch('touchEnd', []);
  const c3 = await cam();
  check(c3.z !== c2.z && (await dbg()).rot === r1, `a pinch with a finger on the ghost did not zoom (${c2.z} → ${c3.z}) or turned the piece`);
  await page.keyboard.press('Shift+T');
  check((await dbg()).rot === r0, 'Shift+T did not turn the piece back');
  await done();
}
