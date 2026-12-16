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

  // § drag up on the left half and hold: the explorer walks forward (camera-relative); the camera stays put.
  await touch('touchStart', [[95, 640]]);
  for (let i = 1; i <= 8; i++) await touch('touchMove', [[95, 640 - 7 * i]]);
  const walked = await untilSim(page, (a) => { const p = window.__wt.state.players[0];
    return (p.x - a.x) * a.fwd.x + (p.z - a.z) * a.fwd.z > 1.5; }, s0, 4);
  const s1 = await state();
  const along = (s1.x - s0.x) * s0.fwd.x + (s1.z - s0.z) * s0.fwd.z;
  check(walked, `the left-half stick did not walk forward (${along.toFixed(2)} m along the view)`);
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
  // and no building there (earlier checks built near here; a roof tap goes upstairs). The tap is 60 ms long in the
  // events' own time stamps (B-033: under a slow CI frame CDP sends the lift a frame later, and a 430 ms "tap" is a
  // long press); a recorder in the page keeps the first destination it sees (a slow frame may finish the walk).
  const me = await state();
  await steadyScreen(page, me.x, me.z);
  const at = await page.evaluate((me) => { const w = window.__wt;
    for (let y = 200; y <= 700; y += 25) for (let x = 30; x < innerWidth / 2 - 10; x += 25) {
      const hit = w.view.groundPoint(x, y), d = hit ? Math.hypot(hit.x - me.x, hit.z - me.z) : 0;
      if (hit && d > 3 && d < 12 && w.nodes.pick(w.view.camera, w.renderer.domElement, x, y, 40) === null
        && w.buildings.floorAt(hit.x, hit.z) === null && w.buildings.upperHit((h) => w.view.groundPoint(x, y, h)) === null) return { x, y };
    }
    return null; }, me);
  check(at, 'no clear ground on the left half to tap');
  if (at) {
    await page.evaluate(() => { window.__wtSeen = null; window.__wtTap = []; const c = window.__wt.renderer.domElement;
      const rec = () => { const p = window.__wt.state.players[0];
        if (p.target && !window.__wtSeen) window.__wtSeen = { ...p.target }; if (!window.__wtSeen) requestAnimationFrame(rec); };
      requestAnimationFrame(rec);
      const log = (e) => window.__wtTap.push(`${e.type} ${Math.round(e.timeStamp)}`);
      for (const t of ['pointerdown', 'pointerup', 'pointercancel']) c.addEventListener(t, log, { capture: true, once: true }); });
    const t0 = Date.now() / 1000;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at.x, y: at.y, id: 0 }], timestamp: t0 });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: t0 + 0.06 });
    const tapped = await untilSim(page, () => window.__wtSeen !== null, null, 1);
    const why = tapped ? '' : await page.evaluate(() => { const p = window.__wt.state.players[0];
      return JSON.stringify({ x: +p.x.toFixed(1), z: +p.z.toFixed(1), target: p.target, gather: p.gather, note: p.note,
        events: window.__wtTap }); });
    check(tapped, `a quick tap on the left half (${at.x}, ${at.y}) did not walk there (${why})`);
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
