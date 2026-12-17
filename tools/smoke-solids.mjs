// § smoke solids (Build 52, D-123, B-045, B-046): inside a full storage room, the stick walks the explorer into the
// back wall and into a crate stack; the body stops a body radius short of both (never inside a wall or a crate) and
// slides along the wall. One screenshot against the crates. Touches go through CDP; every wait is in game time.
import { steadyScreen, untilSim } from './browser.mjs';

/** The game is running, out of build mode. `check(ok, line)` records a result; `shot`: the screenshot path. */
export async function checkSolids(page, context, check, shot) {
  const cdp = await context.newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const pick = await page.evaluate(() => { const w = window.__wt, was = w.walk.pick(); w.walk.set('stick-left');
    w.command({ type: 'setFreeBuild', player: 'p1', on: true }); w.view.setZoom(0.25, true); return was; });
  const s = await page.evaluate(() => {
    const w = window.__wt, g = w.map.grid, p = w.state.players[0], m = w.buildMode;
    const pt = Math.floor((p.x - g.x0) / g.tile), pz = Math.floor((p.z - g.z0) / g.tile), out = [];
    for (let dz = -12; dz <= 12; dz++) for (let dx = -12; dx <= 12; dx++) {
      const cx = pt + dx, cz = pz + dz;
      if (m.checkFlat('storage', cx, cz) || m.checkFlat('storage', cx, cz + 3)) continue; // the room and a strip at its door
      out.push({ cx, cz, d: Math.hypot(dx, dz) });
    }
    return out.sort((a, b) => a.d - b.d)[0] ?? null;
  });
  check(s, 'no free spot for a storage room');
  const done = async () => { await page.evaluate((was) => { const w = window.__wt; w.command({ type: 'walk', player: 'p1', dx: 0, dz: 0 });
    w.command({ type: 'clearBuildings', player: 'p1' }); w.command({ type: 'setFreeBuild', player: 'p1', on: false });
    w.state.players[0].pack = {}; w.view.setZoom(0, true); w.walk.set(was); }, pick); await cdp.detach(); };
  if (!s) { await done(); return; }
  const room = await page.evaluate((s) => {
    const w = window.__wt, g = w.map.grid;
    w.command({ type: 'placeAt', player: 'p1', blueprint: 'storage', tx: s.cx - 1, tz: s.cz - 1, rot: 0 });
    const b = w.state.buildings[w.state.buildings.length - 1];
    w.command({ type: 'placeDoor', player: 'p1', id: b.id, opening: 0 });
    w.command({ type: 'setFreeBuild', player: 'p1', on: false });
    b.store = { stone: 120 }; // a full room: every crate out
    return { id: b.id, x: g.x0 + (s.cx + 0.5) * g.tile, z: g.z0 + (s.cz + 0.5) * g.tile, z0: g.z0 + (s.cz - 1) * g.tile };
  }, s);
  // How deep the body sits in any solid (0: clear), read from the sim's own solids.
  const sunk = () => page.evaluate(() => { const w = window.__wt, p = w.state.players[0], r = w.move.bodyRadius, sh = w.map.grid.solids?.shapes ?? [];
    let worst = 0;
    for (const q of sh) {
      const d = q.r !== undefined ? Math.hypot(p.x - q.x0, p.z - q.z0) - q.r
        : Math.hypot(Math.max(q.x0 - p.x, 0, p.x - q.x1), Math.max(q.z0 - p.z, 0, p.z - q.z1));
      worst = Math.max(worst, r - d);
    }
    return worst; });
  /** Hold the stick toward world direction (dx, dz) for `secs` of game time, with the finger as a player's would be. */
  const stick = async (dx, dz, secs) => {
    const { v, ox, oy } = await page.evaluate(() => ({ v: window.__wt.view.forward(), ox: Math.round(innerWidth * 0.25), oy: Math.round(innerHeight * 0.7) }));
    const right = { x: -v.z, z: v.x }, sx = dx * right.x + dz * right.z, sy = -(dx * v.x + dz * v.z), l = Math.hypot(sx, sy) || 1;
    await touch('touchStart', [[ox, oy]]); // the left half, a little low (fits a 320 × 568 phone)
    for (let i = 1; i <= 8; i++) await touch('touchMove', [[ox + (6 * i * sx) / l, oy + (6 * i * sy) / l]]);
    let worst = 0;
    const end = await page.evaluate((t) => window.__wt.state.time + t, secs);
    while (await page.evaluate((e) => window.__wt.state.time < e, end)) {
      worst = Math.max(worst, await sunk());
      await untilSim(page, () => false, null, 0.3);
    }
    await touch('touchEnd', []);
    await untilSim(page, () => { const p = window.__wt.state.players[0]; return p.dir.x === 0 && p.dir.z === 0; }, null, 1);
    return worst;
  };

  // § walk in through the door to the middle of the room
  await page.evaluate((r) => window.__wt.command({ type: 'moveTo', player: 'p1', x: r.x, z: r.z }), room);
  const inside = await untilSim(page, (r) => { const p = window.__wt.state.players[0]; return p.inBase === r.id && !p.path.length; }, room, 30);
  check(inside, 'the explorer did not walk into the storage room through its door');

  // § into the back wall: it stops a body radius from the wall's inner face, then slides along it
  const w1 = await stick(0, -1, 2.5);
  const k = await page.evaluate(() => { const w = window.__wt, b = w.cfg?.walls ?? { thick: 0.2, margin: 0.1 }; return { r: w.move.bodyRadius, face: b.thick + b.margin }; });
  const back = await page.evaluate(() => ({ ...window.__wt.state.players[0] }));
  check(w1 < 1e-3 && back.z - room.z0 >= k.face + k.r - 0.01 && back.z - room.z0 < k.face + k.r + 0.05,
    `the stick walked the explorer into the back wall: ${(back.z - room.z0).toFixed(2)} m from the edge, sank ${w1.toFixed(3)} m`);
  const w2 = await stick(-1, -0.4, 1);
  const slid = await page.evaluate(() => ({ ...window.__wt.state.players[0] }));
  check(w2 < 1e-3 && back.x - slid.x > 0.5, `walking at the wall did not slide along it (${(back.x - slid.x).toFixed(2)} m, sank ${w2.toFixed(3)})`);

  // § into the crates: from the room's middle row of crates, straight at them
  await page.evaluate((r) => window.__wt.command({ type: 'moveTo', player: 'p1', x: r.x, z: r.z - 1.48 }), room);
  await untilSim(page, () => !window.__wt.state.players[0].path.length, null, 20);
  const w3 = await stick(1, 0, 2);
  const at = await page.evaluate(() => ({ ...window.__wt.state.players[0] }));
  const face = 1.5 - 0.36 - 0.05;
  check(w3 < 1e-3 && at.x - room.x <= face - k.r + 0.01 && at.x - room.x > face - k.r - 0.3,
    `the stick walked the explorer into the crates: ${(at.x - room.x).toFixed(2)} m from the middle, sank ${w3.toFixed(3)} m`);
  if (shot) {
    await page.evaluate(() => { window.__wt.view.setQuality('high'); window.__wt.view.setZoom(0.8, true); });
    await steadyScreen(page, at.x, at.z);
    await page.screenshot({ path: shot });
    await page.evaluate(() => window.__wt.view.setQuality('low'));
  }
  await done();
}
