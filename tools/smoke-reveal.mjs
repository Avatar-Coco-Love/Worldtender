// § smoke reveal and zones (systems/map.md step 5, D-062, D-063): walking has filled in part of the map; a tap past
// the closed zone's edge routes only to the edge; the rockfall is drawn and goes when the zone opens (dev command),
// then comes back. One screenshot of the barrier at 390×844. Waits for states, never a fixed time.

/** The game is running and the explorer has walked a little. `check(ok, line)` records a result. */
export async function checkReveal(page, check, shot) {
  const until = (fn, arg, timeout = 8000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  const seen = () => page.evaluate(() => { const s = window.__wt.state.players[0].seen; let n = 0;
    for (let v of s) while (v) { v &= v - 1; n++; } return n; });
  const all = await page.evaluate(() => window.__wt.map.grid.w * window.__wt.map.grid.h);
  const n = await seen();
  check(n > 300 && n < all / 2, `walking revealed ${n} of ${all} tiles (want some, not most)`);

  // § zone edge: the closed zone (the test map's second) starts behind its barrier.
  const info = await page.evaluate(() => window.__wt.view.barrierInfo());
  check(info.rocks > 300, `the closed zone's barrier has ${info.rocks} boulders`);
  const into = await page.evaluate(() => { const g = window.__wt.map.grid, tx = 110, tz = 60;
    const x = g.x0 + (tx + 0.5) * g.tile, z = g.z0 + (tz + 0.5) * g.tile;
    window.__wt.command({ type: 'moveTo', player: 'p1', x, z });
    const t = window.__wt.state.players[0].target;
    if (!t) return { target: null };
    const ax = Math.floor((t.x - g.x0) / g.tile), az = Math.floor((t.z - g.z0) / g.tile);
    return { target: t, closed: g.closed[g.zone[az * g.w + ax]] === 1, goalClosed: g.closed[g.zone[tz * g.w + tx]] === 1 };
  });
  check(into.target && into.goalClosed && !into.closed, `a tap inside the closed zone routed into it (${JSON.stringify(into)})`);
  await page.evaluate(() => window.__wt.command({ type: 'walk', player: 'p1', dx: 0, dz: 0 }));

  // § screenshot: once the explorer stands still, the camera looks at the edge nearest it, part-way zoomed in.
  await until(() => !window.__wt.state.players[0].moving && window.__wt.state.players[0].target === null);
  const spot = await page.evaluate(() => {
    const g = window.__wt.map.grid, p = window.__wt.state.players[0];
    let best = null, bd = Infinity;
    for (let tz = 0; tz < g.h; tz++) for (let tx = 0; tx < g.w - 1; tx++) {
      if (g.closed[g.zone[tz * g.w + tx]] || !g.closed[g.zone[tz * g.w + tx + 1]]) continue;
      const x = g.x0 + (tx + 1) * g.tile, z = g.z0 + (tz + 0.5) * g.tile, d = Math.hypot(x - p.x, z - p.z);
      if (d < bd) { bd = d; best = { x: x - 6, z }; }
    }
    window.__wt.view.lookAt(best.x, best.z);
    window.__wt.view.setZoom(0.35, true);
    return best;
  });
  check(await until((b) => { const f = window.__wt.view.focus(); return Math.hypot(f.x - b.x, f.z - b.z) < 0.3; }, spot, 10000),
    'the camera did not move to the zone edge');
  await page.screenshot({ path: shot });

  // § open, then close again: the barrier goes and comes back; the route then reaches inside.
  await page.evaluate(() => window.__wt.command({ type: 'setZoneOpen', player: 'p1', zone: 2, open: true }));
  check(await until((r) => { const i = window.__wt.view.barrierInfo(); return i.rocks === 0 && i.rebuilds > r; }, info.rebuilds),
    'opening the zone did not remove its barrier');
  await page.evaluate(() => window.__wt.command({ type: 'setZoneOpen', player: 'p1', zone: 2, open: false }));
  check(await until((r) => window.__wt.view.barrierInfo().rocks === r, info.rocks), 'closing the zone did not bring the barrier back');
  await page.evaluate(() => window.__wt.view.setZoom(0, true));
}
