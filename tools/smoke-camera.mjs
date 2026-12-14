// § smoke camera (systems/map.md step 3, D-038): a two-finger twist spins, a two-finger drag tilts, the reset
// button eases back; Q and Home, right-drag and Shift + right-drag do the same on PC. Touches go through CDP so
// two fingers move at once. Every check waits for a state, never a fixed time (CI runs the game slowly).
const DEG = Math.PI / 180;

/** `check(ok, line)` records a result; `shot` is the path of the spun and tilted screenshot. */
export async function checkCamera(page, context, check, shot) {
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
  check(o2.t / DEG > 50 && o2.t / DEG <= 60, `two-finger drag down tilted to ${(o2.t / DEG).toFixed(1)}° (want 50–60)`);
  check(Math.abs(turned(o1.a, o2.a)) < 1e-6 && o2.zoom === o0.zoom, 'the tilt drag also spun or zoomed');
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.screenshot({ path: shot });

  await page.getByRole('button', { name: 'Reset view' }).click();
  check(await until((a) => { const o = window.__wt.view.orbit; return !o.reset && Math.abs(o.azimuth - a.a) < 1e-6
    && Math.abs(o.tilt - a.t) < 1e-6; }, o0), 'Reset view button did not ease back to the default spin and tilt');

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
  await page.keyboard.down('Shift');
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(250, 350, { steps: 5 });
  await page.mouse.up({ button: 'right' });
  await page.keyboard.up('Shift');
  const o4 = await orbit();
  check(Math.abs(o4.t / DEG - 30) < 1e-6, `Shift + right-drag up did not tilt to the 30° floor (${(o4.t / DEG).toFixed(1)}°)`);
  await page.keyboard.press('Home');
  check(await until(() => !window.__wt.view.orbit.reset), 'view did not settle after the last reset');
  await cdp.detach();
}
