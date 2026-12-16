// § smoke stick (Build 43, D-102, D-108): a one-finger drag on the left half walks the explorer the way the camera
// faces (screen-up) and never turns the view; the stick is drawn while held; lifting stops the walk; a quick tap on
// the left half still walks (or gathers); the Walk button opens the options sheet and a pick is stored. Touches go
// through CDP; every wait is in game time or for a state, never a fixed wall-clock time.
import { steadyScreen, untilSim } from './browser.mjs';

/** `check(ok, line)` records a result; `shot` is the path of the screenshot with the stick held. */
export async function checkStick(page, context, check, shot) {
  const cdp = await context.newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const state = () => page.evaluate(() => { const w = window.__wt, p = w.state.players[0];
    return { x: p.x, z: p.z, dir: p.dir, target: p.target, gather: p.gather, a: w.view.orbit.azimuth, fwd: w.view.forward() }; });
  await page.evaluate(() => { window.__wt.command({ type: 'walk', player: 'p1', dx: 0, dz: 0 }); window.__wt.walk.set('stick-left'); });
  const s0 = await state();

  // § drag on the left half and hold: the explorer walks that way (camera-relative); the camera stays put. The way is
  // probed, not guessed (B-033): the first of up, right, left, down on screen whose 3 m ahead a straight route reaches.
  const way = await page.evaluate((s) => { const w = window.__wt, right = { x: -s.fwd.z, z: s.fwd.x };
    for (const [sx, sy] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
      const d = { x: s.fwd.x * -sy + right.x * sx, z: s.fwd.z * -sy + right.z * sx }, goal = { x: s.x + d.x * 3, z: s.z + d.z * 3 };
      w.command({ type: 'moveTo', player: 'p1', ...goal });
      const p = w.state.players[0], ok = p.path.length === 1 && p.target && Math.hypot(p.target.x - goal.x, p.target.z - goal.z) < 0.5;
      w.command({ type: 'walk', player: 'p1', dx: 0, dz: 0 });
      if (ok) return { sx, sy, d };
    }
    return null; }, s0);
  check(way, 'no open way 3 m from the explorer to walk the stick');
  const dir = way ?? { sx: 0, sy: -1, d: s0.fwd };
  await touch('touchStart', [[95, 600]]);
  for (let i = 1; i <= 8; i++) await touch('touchMove', [[95 + 6 * i * dir.sx, 600 + 6 * i * dir.sy]]);
  const walked = await untilSim(page, (a) => { const p = window.__wt.state.players[0];
    return (p.x - a.s.x) * a.d.x + (p.z - a.s.z) * a.d.z > 1.5; }, { s: s0, d: dir.d }, 4);
  const s1 = await state();
  const along = (s1.x - s0.x) * dir.d.x + (s1.z - s0.z) * dir.d.z;
  check(walked, `the left-half stick did not walk the way it was pushed (${along.toFixed(2)} m, screen ${dir.sx},${dir.sy})`);
  check(Math.abs(s1.a - s0.a) < 1e-9, 'the left-half stick drag turned the camera');
  check(await page.evaluate(() => document.querySelector('.wt-stick')?.classList.contains('on')), 'the stick is not drawn while held');
  if (shot) {
    await page.evaluate(() => window.__wt.view.setQuality('high'));
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.screenshot({ path: shot });
    await page.evaluate(() => window.__wt.view.setQuality('low'));
  }
  await touch('touchEnd', []);
  const stopped = await untilSim(page, () => { const p = window.__wt.state.players[0]; return p.dir.x === 0 && p.dir.z === 0; }, null, 1);
  check(stopped, 'lifting the stick finger did not stop the walk');
  check(await page.evaluate(() => !document.querySelector('.wt-stick')?.classList.contains('on')), 'the stick stayed drawn after lifting');

  // § a quick tap on the left half still walks there. The spot is probed, not guessed: once the camera has settled,
  // the first point of a grid over the left half whose ray meets open ground 3–12 m from the explorer, with no node
  // and no building there (earlier checks built near here; a roof tap goes upstairs), that a route reaches (B-033).
  // The tap is 60 ms long in the events' own time stamps (under a slow CI frame CDP sends the lift a frame later, and
  // a 430 ms "tap" is a long press); a recorder in the page keeps the first destination it sees (a slow frame may finish the walk).
  const me = await state();
  await steadyScreen(page, me.x, me.z);
  const at = await page.evaluate((me) => { const w = window.__wt;
    for (let y = 200; y <= 700; y += 25) for (let x = 30; x < innerWidth / 2 - 10; x += 25) {
      const hit = w.view.groundPoint(x, y), d = hit ? Math.hypot(hit.x - me.x, hit.z - me.z) : 0;
      if (!hit || d <= 3 || d >= 12 || w.nodes.pick(w.view.camera, w.renderer.domElement, x, y, 40) !== null
        || w.buildings.floorAt(hit.x, hit.z) !== null || w.buildings.upperHit((h) => w.view.groundPoint(x, y, h)) !== null) continue;
      // and reachable: a route there ends at it (behind a cliff, the best place to stop is where the explorer stands)
      w.command({ type: 'moveTo', player: 'p1', x: hit.x, z: hit.z });
      const end = w.state.players[0].target;
      w.command({ type: 'walk', player: 'p1', dx: 0, dz: 0 });
      if (end && Math.hypot(end.x - hit.x, end.z - hit.z) < 1.5) return { x, y };
    }
    return null; }, me);
  check(at, 'no clear ground on the left half to tap');
  if (at) {
    await page.evaluate(() => { window.__wtSeen = null; window.__wtTap = []; window.__wt.lastTap = undefined; const c = window.__wt.renderer.domElement;
      const rec = () => { const p = window.__wt.state.players[0];
        if (p.target && !window.__wtSeen) window.__wtSeen = { ...p.target }; if (!window.__wtSeen) requestAnimationFrame(rec); };
      requestAnimationFrame(rec);
      const log = (e) => window.__wtTap.push(`${e.type} ${Math.round(e.timeStamp)}`);
      for (const t of ['pointerdown', 'pointerup', 'pointercancel']) c.addEventListener(t, log, { capture: true, once: true }); });
    const hit = await page.evaluate((a) => window.__wt.view.groundPoint(a.x, a.y), at); // the ground under the finger now
    const t0 = Date.now() / 1000;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at.x, y: at.y, id: 0 }], timestamp: t0 });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: t0 + 0.06 });
    // The decision (B-033): the tap sends a walk to the ground under the finger, and the explorer gets that route.
    const sent = await untilSim(page, () => window.__wt.lastTap !== undefined && window.__wtSeen !== null, null, 1);
    const r = { hit, ...await page.evaluate(() => ({ tap: window.__wt.lastTap ?? null, seen: window.__wtSeen, events: window.__wtTap })) };
    const near = (p) => p && hit && Math.hypot(p.x - hit.x, p.z - hit.z) < 1.5;
    check(sent && r.tap?.type === 'moveTo' && near(r.tap) && near(r.seen),
      `a quick tap on the left half (${at.x}, ${at.y}) did not walk there: ${JSON.stringify(r)}`);
  }
  await page.evaluate(() => window.__wt.command({ type: 'walk', player: 'p1', dx: 0, dz: 0 }));

  // § the Walk button opens the options; a pick applies and is stored; Done closes it.
  await page.getByRole('button', { name: /^Walk options/ }).click();
  const sheet = page.locator('.wt-walk-sheet');
  check(await sheet.isVisible(), 'the Walk button did not open the walk options');
  await sheet.getByRole('radio', { name: /Tap only/ }).click();
  const kept = await page.evaluate(() => ({ pick: window.__wt.walk.pick(), stored: localStorage.getItem('wt.walk') }));
  check(kept.pick === 'tap' && kept.stored === 'tap', `picking "Tap only" gave ${JSON.stringify(kept)}`);
  await sheet.getByRole('radio', { name: /Stick left/ }).click();
  await sheet.getByRole('button', { name: 'Done' }).click();
  check(await sheet.isHidden(), 'Done did not close the walk options');
  check(await page.evaluate(() => window.__wt.walk.pick()) === 'stick-left', 'the walk option did not go back to the stick');
  await cdp.detach();
}
