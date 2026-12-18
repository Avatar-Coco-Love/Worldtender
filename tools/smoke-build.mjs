// § smoke build (M3 step 2, systems/build-mode.md): the Build button opens build mode (grid, tray, "Build mode");
// tap a spot, pick the shelter, ✓ places it, the pack pays and the explorer builds it; a spot in the way refuses;
// a drag moves it; Take down refunds it; B leaves. One screenshot in build mode. Waits for states, never a fixed time.
import { untilSim, tapMap } from './browser.mjs';

/** The game is running. `check(ok, line)` records a result. */
export async function checkBuild(page, check, shot) {
  const until = (fn, arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  await page.evaluate(() => { window.__wt.command({ type: 'walk', player: 'p1', dx: 0, dz: 0 }); window.__wt.command({ type: 'fillPack', player: 'p1' }); });
  const btn = page.locator('.wt-bbtn');
  const box = await btn.boundingBox();
  check(box && box.width >= 44 && box.height >= 44 && box.x < 100 && box.y > 700, `Build button at ${JSON.stringify(box)} (want ≥ 44 px, bottom left)`);
  await btn.tap();
  check(await until(() => window.__wt.buildMode.active() && window.__wt.buildings.info().gridSegments > 100, null, 3000), 'the Build button did not open build mode with a grid');
  check(await until(() => /Build mode/.test(document.querySelector('.wt-pack')?.textContent ?? ''), null, 3000), 'the pack readout does not say "Build mode"');
  check(await page.locator('.wt-card').count() === 13, 'the tray does not show nine blueprints (three rooms, corridor, door, ladder, window, beacon, tap) and four Inside cards (Build 56)');
  const narrow = await page.locator('.wt-card').evaluateAll((cs) => Math.min(...cs.map((c) => c.getBoundingClientRect().width)));
  check(narrow >= 60, `a blueprint card is under 60 px wide (${narrow.toFixed(1)} px): words break (D-089)`);

  // § place: a fitting spot near the explorer, on screen above the tray.
  const spot = async (min = 0) => page.evaluate((min) => {
    const w = window.__wt, g = w.map.grid, p = w.state.players[0];
    const pt = Math.floor((p.x - g.x0) / g.tile), pz = Math.floor((p.z - g.z0) / g.tile), out = [];
    for (let dz = -8; dz <= 8; dz++) for (let dx = -8; dx <= 8; dx++) {
      const cx = pt + dx, cz = pz + dz, x = g.x0 + (cx + 0.5) * g.tile, z = g.z0 + (cz + 0.5) * g.tile, s = w.view.toScreen(x, z);
      if (Math.hypot(dx, dz) >= min && !w.buildMode.checkFlat('shelter', cx, cz) && s.y > 260 && s.y < 600 && s.x > 60 && s.x < 330) out.push({ cx, cz, ...s, d: Math.hypot(dx, dz) });
    }
    return out.sort((a, b) => a.d - b.d)[0] ?? null;
  }, min);
  await until(() => Math.abs(window.__wt.view.zoom.zoom - 0.25) < 0.02, null, 5000);
  const at = await spot();
  check(at, 'no fitting spot on screen near the explorer');
  if (!at) return;
  await tapMap(page, at.x, at.y, check);
  await page.locator('.wt-card[data-id="shelter"]').tap();
  check(await until(() => window.__wt.buildings.info().ghost, null, 3000), 'picking the shelter shows no ghost');
  if (shot) await page.screenshot({ path: shot });
  await page.getByRole('button', { name: 'Build here (Enter)' }).tap();
  check(await until(() => window.__wt.state.buildings.length === 1, null, 3000), '✓ did not place the shelter');
  const paid = await page.evaluate(() => Object.values(window.__wt.state.players[0].pack).reduce((a, b) => a + b, 0));
  check(paid === 18, `the pack holds ${paid} after paying (want 30 − 12 = 18)`);
  check(await untilSim(page, () => window.__wt.state.buildings[0]?.built === 1, null, 40), 'the explorer did not finish building');

  // § refuse: a storage room on the shelter's own tile does not fit; ✓ stays disabled and Enter does nothing.
  await page.locator('.wt-card[data-id="storage"]').tap();
  const b0 = await page.evaluate(() => { const b = window.__wt.state.buildings[0], g = window.__wt.map.grid;
    return { id: b.id, tx: b.tx, tz: b.tz, ...window.__wt.view.toScreen(g.x0 + (b.tx + 1.5) * g.tile, g.z0 + (b.tz + 1.5) * g.tile) }; });
  await tapMap(page, b0.x, b0.y, check);
  const why = await page.locator('.wt-ghost-why').textContent().catch(() => '');
  check(why === 'Something is in the way', `a spot on the shelter says "${why}"`);
  check(await page.getByRole('button', { name: 'Build here (Enter)' }).isDisabled(), '✓ is not disabled on a bad spot');
  await page.keyboard.press('Enter');
  check(await page.evaluate(() => window.__wt.state.buildings.length) === 1, 'a bad spot was built on');
  await page.keyboard.press('Escape');

  // § drag: press on the shelter, move past 10 px, drop on another fitting spot.
  const to = await spot(5);
  check(to, 'no second spot to drag to');
  if (to) {
    await page.mouse.move(b0.x, b0.y);
    await page.mouse.down();
    await page.mouse.move(b0.x + 6, b0.y + 6, { steps: 2 });
    await page.mouse.move(to.x, to.y, { steps: 8 });
    check(await page.evaluate(() => window.__wt.buildMode.debug().lifted), 'the drag did not lift the shelter');
    await page.mouse.up();
    const moved = await page.evaluate(() => { const b = window.__wt.state.buildings[0]; return { tx: b.tx, tz: b.tz }; });
    check(moved.tx === to.cx - 1 && moved.tz === to.cz - 1, `the drag left the shelter at ${moved.tx}, ${moved.tz} (want ${to.cx - 1}, ${to.cz - 1})`);
  }

  // § cancelled drag (Audit 30): a touch the system cancels mid-drag puts the shelter back instead of moving it.
  if (to) {
    const before = await page.evaluate(() => { const b = window.__wt.state.buildings[0]; return `${b.tx},${b.tz}`; });
    await page.mouse.move(to.x, to.y);
    await page.mouse.down();
    await page.mouse.move(to.x + 6, to.y + 6, { steps: 2 });
    await page.mouse.move(to.x + 70, to.y + 40, { steps: 6 });
    const lifted = await page.evaluate(() => window.__wt.buildMode.debug().lifted);
    await page.evaluate(({ x, y }) => window.__wt.renderer.domElement.dispatchEvent(new PointerEvent('pointercancel',
      { pointerId: 1, pointerType: 'mouse', clientX: x, clientY: y, bubbles: true })), { x: to.x + 70, y: to.y + 40 });
    await page.mouse.up();
    const after = await page.evaluate(() => { const b = window.__wt.state.buildings[0]; return `${b.tx},${b.tz}`; });
    check(lifted && after === before && !(await page.evaluate(() => window.__wt.buildMode.debug().lifted)),
      `a cancelled drag left the shelter at ${after} (want ${before}, lifted ${lifted})`);
  }

  // § take down: with a full pack it is refused, the shelter stays selected and says why (Audit 30); then the
  // selected building comes down and the pack gets its cost back.
  check(await page.evaluate(() => window.__wt.buildMode.debug().selected !== null), 'the dropped shelter is not selected');
  await page.evaluate(() => window.__wt.command({ type: 'fillPack', player: 'p1' }));
  await page.getByRole('button', { name: 'Take down' }).tap();
  const kept = await until(() => window.__wt.buildMode.debug().selected !== null &&
    document.querySelector('.wt-ghost-why')?.textContent === 'Pack full', null, 3000);
  check(kept && await page.evaluate(() => window.__wt.state.buildings.length) === 1,
    'a refused take-down (full pack) did not keep the shelter selected with "Pack full"');
  await page.evaluate(() => window.__wt.command({ type: 'emptyPack', player: 'p1' }));
  await page.getByRole('button', { name: 'Take down' }).tap();
  check(await until(() => window.__wt.state.buildings.length === 0, null, 3000), 'Take down did not remove the shelter');
  const back = await page.evaluate(() => Object.values(window.__wt.state.players[0].pack).reduce((a, b) => a + b, 0));
  check(back === 12, `the pack holds ${back} after the refund (want the shelter's 12)`);
  await page.keyboard.press('b');
  check(await until(() => !window.__wt.buildMode.active() && window.__wt.buildings.info().gridSegments === 0, null, 3000), 'B did not leave build mode');

  // § a walk goes on (Audit 40): opening build mode stops only a held direction, never a tap route (or a walk to a
  // site), so the explorer still walks with build mode open; leaving it changes nothing either.
  const from = await page.evaluate(() => { const p = window.__wt.state.players[0];
    window.__wt.command({ type: 'moveTo', player: 'p1', x: p.x + 12, z: p.z + 12 }); return { x: p.x, z: p.z }; });
  await page.keyboard.press('b');
  const walked = await untilSim(page, (f) => { const p = window.__wt.state.players[0];
    return window.__wt.buildMode.active() && Math.hypot(p.x - f.x, p.z - f.z) > 2; }, from, 10);
  check(walked, 'opening build mode stopped a tap route (Audit 40: only a held direction stops)');
  await page.keyboard.press('b');
  await page.evaluate(() => { window.__wt.command({ type: 'walk', player: 'p1', dx: 0, dz: 0 });
    window.__wt.command({ type: 'emptyPack', player: 'p1' }); window.__wt.view.setZoom(0, true); });
}
