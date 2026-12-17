// § smoke modules (M3 step 3, systems/build-mode.md): with free build, a power unit; in build mode the corridor
// card's ghost, tapped a tile off, snaps to the power unit's opening and glows; ✓ joins it; a shelter below joins
// the corridor and all three lamps light (one link, Q-023 a). The door part goes in a free opening. Walking into the
// shelter fades roofs and the camera-side walls (cutaway); walking out brings them back. One screenshot inside.
import { steadyScreen, untilSim, tapMap } from './browser.mjs';

/** The game is running, out of build mode, pack empty. `check(ok, line)` records a result. */
export async function checkModules(page, check, shot) {
  const walk = (fn, arg, simSeconds) => untilSim(page, fn, arg, simSeconds); // game time, not real time (B-026)
  const until = (fn, arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  await page.evaluate(() => window.__wt.command({ type: 'setFreeBuild', player: 'p1', on: true }));
  await page.keyboard.press('b');
  await until(() => window.__wt.buildMode.active() && Math.abs(window.__wt.view.zoom.zoom - 0.25) < 0.02, null, 5000);
  // § a strip: power unit centred on (cx, cz), the corridor next to it, the shelter beyond, down (v) or across (h).
  const find = () => page.evaluate(() => {
    const w = window.__wt, g = w.map.grid, p = w.state.players[0], m = w.buildMode;
    const pt = Math.floor((p.x - g.x0) / g.tile), pz = Math.floor((p.z - g.z0) / g.tile), out = [];
    const scr = (cx, cz) => w.view.toScreen(g.x0 + (cx + 0.5) * g.tile, g.z0 + (cz + 0.5) * g.tile);
    const on = (q) => q.y > 200 && q.y < 620 && q.x > 40 && q.x < 350;
    for (let dz = -14; dz <= 14; dz++) for (let dx = -14; dx <= 14; dx++) for (const v of [true, false]) {
      const cx = pt + dx, cz = pz + dz, ax = v ? 0 : 1, az = v ? 1 : 0; // along the strip
      if (m.checkFlat('power', cx, cz) || m.checkFlat('corridor', cx + 3 * ax, cz + 3 * az, v ? 0 : 1) || m.checkFlat('shelter', cx + 6 * ax, cz + 6 * az)) continue;
      const far = scr(cx + 6 * ax, cz + 6 * az), off = scr(cx + 3 * ax + az, cz + 3 * az + ax);
      const door = v ? { x: cx + 2, z: cz, i: 1 } : { x: cx, z: cz - 2, i: 2 }; // beside the east (v) or north (h) opening
      if (on(scr(cx, cz)) && on(far) && on(off) && on(scr(door.x, door.z)))
        out.push({ cx, cz, v, ax, az, off, door: { ...scr(door.x, door.z), i: door.i }, far: { cx: cx + 6 * ax, cz: cz + 6 * az }, d: Math.hypot(dx, dz) });
    }
    return out.sort((x, y) => x.d - y.d)[0] ?? null;
  });
  let s = await find();
  if (!s) { // where the earlier checks left the explorer can be too steep (Build 41: faster walking moved it): from spawn
    const sp = await page.evaluate(() => { const w = window.__wt; if (w.buildMode.active()) w.buildMode.toggle(); return w.map.spawn; });
    await page.evaluate((sp) => window.__wt.command({ type: 'moveTo', player: 'p1', x: sp.x, z: sp.z }), sp);
    await walk(() => !window.__wt.state.players[0].target, null, 30);
    await page.keyboard.press('b');
    await until(() => window.__wt.buildMode.active() && Math.abs(window.__wt.view.zoom.zoom - 0.25) < 0.02, null, 5000);
    const p = await page.evaluate(() => { const q = window.__wt.state.players[0]; return { x: q.x, z: q.z }; });
    await steadyScreen(page, p.x, p.z);
    s = await find();
  }
  check(s, 'no free strip on screen for two rooms and a corridor');
  const done = async () => page.evaluate(() => { const w = window.__wt; if (w.buildMode.active()) w.buildMode.toggle();
    w.command({ type: 'clearBuildings', player: 'p1' }); w.command({ type: 'setFreeBuild', player: 'p1', on: false }); w.view.setZoom(0, true); });
  if (!s) { await done(); return; }
  await page.evaluate((s) => window.__wt.command({ type: 'placeAt', player: 'p1', blueprint: 'power', tx: s.cx - 1, tz: s.cz - 1, rot: 0 }), s);

  // § snap: the corridor tapped one tile off the line still lands on the opening (turned to fit), and the joint glows.
  await page.locator('.wt-card[data-id="corridor"]').tap();
  await tapMap(page, s.off.x, s.off.y, check);
  const gh = await page.evaluate(() => window.__wt.buildMode.debug().ghost);
  const want = s.v ? { tx: s.cx, tz: s.cz + 2, rot: 0 } : { tx: s.cx + 2, tz: s.cz, rot: 1 };
  check(gh && gh.tx === want.tx && gh.tz === want.tz && gh.rot === want.rot && gh.joints === 1 && gh.why === '',
    `the corridor ghost did not snap: ${JSON.stringify(gh)} (want ${JSON.stringify(want)})`);
  check(await until(() => window.__wt.buildings.info().ghostJoints === 1, null, 5000), 'the snapped joint does not glow'); // drawn next frame
  await page.getByRole('button', { name: 'Build here (Enter)' }).tap();
  check(await until(() => window.__wt.state.buildings.length === 2, null, 3000), '✓ did not place the corridor');
  await page.evaluate((s) => window.__wt.command({ type: 'placeAt', player: 'p1', blueprint: 'shelter', tx: s.far.cx - 1, tz: s.far.cz - 1, rot: 0 }), s);
  check(await until(() => { const i = window.__wt.buildings.info(); return i.lit === 3 && i.open === 4; }, null, 3000),
    `one link should light three lamps with four open joints: ${JSON.stringify(await page.evaluate(() => window.__wt.buildings.info()))}`);

  // § door: picked, tapped beside a free opening of the power unit, ✓ puts it in.
  await page.locator('.wt-card[data-id="door"]').tap();
  await tapMap(page, s.door.x, s.door.y, check);
  const dg = await page.evaluate(() => window.__wt.buildMode.debug().ghost);
  check(dg?.door === s.door.i && dg.why === '' && await until(() => window.__wt.buildings.info().doorGhost, null, 5000), `no door ghost at the opening: ${JSON.stringify(dg)}`);
  await page.getByRole('button', { name: 'Build here (Enter)' }).tap();
  check(await until((i) => window.__wt.state.buildings[0]?.doors.includes(i) && window.__wt.buildings.info().doors === 2, s.door.i, 3000), 'the door did not go in');
  await page.keyboard.press('b');
  await until(() => !window.__wt.buildMode.active(), null, 3000);

  // § inside: walk into the shelter; roofs and camera-side walls fade; walk out and the base is whole again.
  await page.evaluate((s) => { const g = window.__wt.map.grid; window.__wt.view.setZoom(0.45, true);
    window.__wt.command({ type: 'moveTo', player: 'p1', x: g.x0 + (s.far.cx + 0.5) * g.tile, z: g.z0 + (s.far.cz + 0.5) * g.tile }); }, s);
  check(await walk(() => window.__wt.buildings.info().cutaway === 3, null, 30), 'walking inside did not cut away the link');
  check(await walk(() => !window.__wt.state.players[0].moving, null, 10), 'the explorer did not stop inside');
  const feet = await page.evaluate(() => { const e = window.__wt.view.explorer(); return { y: e.y, floor: window.__wt.buildings.floorAt(e.x, e.z) }; });
  check(feet.floor !== null && Math.abs(feet.y - feet.floor) < 0.2, `the explorer does not stand on the floor: ${JSON.stringify(feet)}`);
  if (shot) { // the whole link in view: look at the corridor, zoomed a little out
    const mid = await page.evaluate((s) => { const g = window.__wt.map.grid, x = g.x0 + (s.cx + 3 * s.ax + 0.5) * g.tile,
      z = g.z0 + (s.cz + 3 * s.az + 0.5) * g.tile; window.__wt.view.lookAt(x, z); window.__wt.view.setZoom(0.35, true); return { x, z }; }, s);
    await until((m) => { const f = window.__wt.view.focus(); return Math.hypot(f.x - m.x, f.z - m.z) < 0.2; }, mid, 5000);
    await page.screenshot({ path: shot });
  }
  await page.evaluate((s) => { const g = window.__wt.map.grid; // out of the shelter's front door
    window.__wt.command({ type: 'moveTo', player: 'p1', x: g.x0 + (s.far.cx + 0.5) * g.tile, z: g.z0 + (s.far.cz + 3.5) * g.tile }); }, s);
  check(await walk(() => window.__wt.buildings.info().cutaway === 0, null, 30), 'walking out did not bring the roofs back');
  await done();
}
