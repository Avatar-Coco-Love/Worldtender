// § smoke camera (systems/map.md step 3, D-038, D-107): a one-finger drag turns past 180° and tilts, a two-finger
// twist spins, a two-finger drag tilts, Overview on the View card eases back; Q and Home, right-drag (spin and tilt) and
// Shift + right-drag (tilt only) do the same on PC. Touches go through CDP so
// two fingers move at once. Every check waits for a state, never a fixed time (CI runs the game slowly).
const DEG = Math.PI / 180;

/** `check(ok, line)` records a result; `shot` is the path of the spun and tilted screenshot, `lowShot` of the
 * lowest tilt. */
export async function checkCamera(page, context, check, shot, lowShot) {
  const cdp = await context.newCDPSession(page);
  const orbit = () => page.evaluate(() => { const v = window.__wt.view;
    return { a: v.orbit.azimuth, t: v.orbit.tilt, resetting: v.orbit.reset !== null, zoom: v.zoom.target, fwd: v.forward() }; });
  const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 8000 }).then(() => true, () => false);
  const turned = (from, to) => { let d = to - from; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d / DEG; };
  /** Two fingers from `a(0)` to `a(1)`: each returns [[x, y], [x, y]]. */
  const fingers = async (at) => {
    const pts = (t) => at(t).map(([x, y], id) => ({ x, y, id }));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(0) });
    for (let i = 1; i <= 16; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts(i / 16) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const ring = (deg, dy = 0) => (t) => {
    const a = deg * t * DEG, c = [195, 470 + dy * t];
    return [[c[0] - Math.cos(a) * 90, c[1] - Math.sin(a) * 90], [c[0] + Math.cos(a) * 90, c[1] + Math.sin(a) * 90]];
  };

  const o0 = await orbit();
  // § one finger (D-107): a long drag from the right edge to the left turns the view past 180° (summed frame by frame,
  // so a turn past ±180° still counts) and, moving down, tilts it; then a drag up lowers it to the 15° floor.
  const one = async (from, to, steps, read) => {
    let sum = 0, last = (await orbit()).a;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from[0], y: from[1], id: 0 }] });
    for (let i = 1; i <= steps; i++) {
      const k = i / steps, x = from[0] + (to[0] - from[0]) * k, y = from[1] + (to[1] - from[1]) * k;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: 0 }] });
      if (read) { const a = (await orbit()).a; sum += turned(last, a); last = a; }
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    return sum;
  };
  const aim = () => page.evaluate(() => JSON.stringify(window.__wt.state.players[0].target));
  const walksBefore = await aim();
  const swept = await one([380, 300], [10, 560], 40, true);
  const oA = await orbit();
  check(Math.abs(swept) > 180, `one-finger drag across the screen turned the view ${swept.toFixed(0)}° (want > 180°)`);
  check(oA.t / DEG > o0.t / DEG + 20, `one-finger drag down tilted ${(o0.t / DEG).toFixed(0)}° → ${(oA.t / DEG).toFixed(0)}° (want +20°)`);
  check(await aim() === walksBefore, 'the one-finger camera drag also sent a walk');
  await page.keyboard.press('Home'); // also stops the fling
  check(await until((a) => { const o = window.__wt.view.orbit; return !o.reset && Math.abs(o.azimuth - a.a) < 1e-6; }, o0),
    'Home did not reset after the one-finger drag');
  await one([300, 600], [300, 200], 12, false);
  check(await until(() => Math.abs(window.__wt.view.orbit.tilt * 180 / Math.PI - 15) < 1e-6),
    `one-finger drag up did not reach the 15° floor (${((await orbit()).t / DEG).toFixed(1)}°)`);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  if (lowShot) await page.screenshot({ path: lowShot });
  await page.keyboard.press('Home');
  check(await until((a) => { const o = window.__wt.view.orbit; return !o.reset && Math.abs(o.azimuth - a.a) < 1e-6
    && Math.abs(o.tilt - a.t) < 1e-6; }, o0), 'Home did not reset the low tilt');

  const probe = () => page.evaluate(() => { const v = window.__wt.view; const e = v.explorer();
    const c = v.toScreen(e.x, e.z), p = v.toScreen(e.x + 6, e.z); return [p.x - c.x, p.y - c.y]; });
  const before = await probe();
  await fingers(ring(60)); // a clockwise twist of 60°
  const o1 = await orbit();
  const spun = turned(o0.a, o1.a);
  check(spun > 50 && spun < 70, `two-finger twist of 60° spun the view ${spun.toFixed(1)}°`);
  check(o1.zoom === o0.zoom && Math.abs(o1.t - o0.t) < 1e-9, 'the twist also zoomed or tilted (gesture did not lock)');
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const after = await probe();
  check(before[0] * after[1] - before[1] * after[0] > 0, 'the ground did not turn the same way as the fingers');
  check(Math.abs(o1.fwd.x + Math.sin(o1.a)) < 1e-6 && Math.abs(o1.fwd.z + Math.cos(o1.a)) < 1e-6,
    'WASD forward does not follow the spun camera');

  await fingers(ring(2, 110)); // both fingers drag down: look more steeply down
  const o2 = await orbit();
  check(o2.t / DEG > 55 && o2.t / DEG <= 70, `two-finger drag down tilted to ${(o2.t / DEG).toFixed(1)}° (want 55–70)`);
  check(Math.abs(turned(o1.a, o2.a)) < 1e-6 && o2.zoom === o0.zoom, 'the tilt drag also spun or zoomed');
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.screenshot({ path: shot });

  await page.getByRole('button', { name: 'View: presets and follow' }).click(); // the View card's Overview = Reset (D-121)
  await page.getByRole('button', { name: 'Overview view' }).click();
  check(await until((a) => { const o = window.__wt.view.orbit; return !o.reset && Math.abs(o.azimuth - a.a) < 1e-6
    && Math.abs(o.tilt - a.t) < 1e-6; }, o0), 'Overview (the View card) did not ease back to the default spin and tilt');

  // § PC: Q held spins, Home resets, right-drag spins, Shift + right-drag tilts.
  await page.keyboard.down('q');
  const keySpun = await until((a) => Math.abs(window.__wt.view.orbit.azimuth - a) > 10 * Math.PI / 180, o0.a);
  await page.keyboard.up('q');
  check(keySpun, 'holding Q did not spin the view');
  await page.keyboard.press('Home');
  check(await until((a) => !window.__wt.view.orbit.reset && Math.abs(window.__wt.view.orbit.azimuth - a) < 1e-6, o0.a),
    'Home did not reset the view');
  await page.mouse.move(150, 450);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(250, 450, { steps: 5 });
  await page.mouse.up({ button: 'right' });
  const o3 = await orbit();
  check(turned(o0.a, o3.a) < -30, `right-drag of 100 px spun ${turned(o0.a, o3.a).toFixed(1)}° (want about −45°)`);
  check(Math.abs(o3.t - o0.t) < 1e-9, 'a sideways right-drag also tilted');
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(250, 510, { steps: 5 });
  await page.mouse.up({ button: 'right' });
  const o3b = await orbit();
  check(o3b.t / DEG > o0.t / DEG + 10, `plain right-drag down did not tilt (${(o3b.t / DEG).toFixed(1)}°)`);
  await page.mouse.move(250, 450);
  await page.keyboard.down('Shift');
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(250, 230, { steps: 5 });
  await page.mouse.up({ button: 'right' });
  await page.keyboard.up('Shift');
  const o4 = await orbit();
  check(Math.abs(o4.t / DEG - 15) < 1e-6, `Shift + right-drag up did not tilt to the 15° floor (${(o4.t / DEG).toFixed(1)}°)`);
  check(Math.abs(turned(o3b.a, o4.a)) < 1e-6, 'Shift + right-drag also spun');
  await page.keyboard.press('Home');
  check(await until(() => !window.__wt.view.orbit.reset), 'view did not settle after the last reset');
  await cdp.detach();
}
