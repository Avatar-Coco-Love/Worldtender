// § smoke storage (M3 step 4, systems/build-mode.md): with free build, a storage room, a corridor and a shelter join
// into one link, and a power unit 6 m away powers it across a gap (one cable, four lamps lit). With a pack of 23, the
// explorer walks into the shelter through its door: the pack empties into the storage room ("Stored 23"), crates show,
// and the base line reads "Power 6 / 10 · Storage 23 / 120". One screenshot inside.
import { untilSim } from './browser.mjs';

/** The game is running, out of build mode, pack empty. `check(ok, line)` records a result. */
export async function checkStorage(page, check, shot) {
  const walk = (fn, arg, simSeconds) => untilSim(page, fn, arg, simSeconds); // game time, not real time (B-026)
  const until = (fn, arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  await page.evaluate(() => { window.__wt.command({ type: 'setFreeBuild', player: 'p1', on: true }); window.__wt.view.setZoom(0.25, true); });
  const s = await page.evaluate(() => {
    const w = window.__wt, g = w.map.grid, p = w.state.players[0], m = w.buildMode;
    const pt = Math.floor((p.x - g.x0) / g.tile), pz = Math.floor((p.z - g.z0) / g.tile), out = [];
    for (let dz = -14; dz <= 14; dz++) for (let dx = -14; dx <= 14; dx++) {
      const cx = pt + dx, cz = pz + dz;
      if (m.checkFlat('shelter', cx, cz) || m.checkFlat('corridor', cx, cz - 3) || m.checkFlat('storage', cx, cz - 6) || m.checkFlat('power', cx + 6, cz)) continue;
      out.push({ cx, cz, d: Math.hypot(dx, dz - 2) });
    }
    return out.sort((x, y) => x.d - y.d)[0] ?? null;
  });
  check(s, 'no free spot for a storage room, corridor, shelter and a power unit');
  const done = async () => page.evaluate(() => { const w = window.__wt; w.command({ type: 'clearBuildings', player: 'p1' });
    w.command({ type: 'setFreeBuild', player: 'p1', on: false }); w.state.players[0].pack = {}; w.view.setZoom(0, true); });
  if (!s) { await done(); return; }
  await page.evaluate((s) => {
    const w = window.__wt, put = (blueprint, tx, tz) => w.command({ type: 'placeAt', player: 'p1', blueprint, tx, tz, rot: 0 });
    put('storage', s.cx - 1, s.cz - 7); put('corridor', s.cx, s.cz - 4); put('shelter', s.cx - 1, s.cz - 1); put('power', s.cx + 5, s.cz - 1);
    w.command({ type: 'setFreeBuild', player: 'p1', on: false });
  }, s);
  check(await until(() => { const i = window.__wt.buildings.info(); return i.lit === 4 && i.cables === 1; }, null, 3000),
    `the power unit should reach the link across the gap: ${JSON.stringify(await page.evaluate(() => window.__wt.buildings.info()))}`);

  // § walk in with 23 in the pack: it all goes into the storage room
  await page.evaluate((s) => { const w = window.__wt, g = w.map.grid; w.state.players[0].pack = { stone: 12, metal: 8, fibre: 3 };
    w.command({ type: 'moveTo', player: 'p1', x: g.x0 + (s.cx + 0.5) * g.tile, z: g.z0 + (s.cz + 0.5) * g.tile }); }, s);
  check(await walk(() => { const p = window.__wt.state.players[0]; return !Object.keys(p.pack).length && p.note === 'stored'; }, null, 30),
    `walking in did not store the pack: ${JSON.stringify(await page.evaluate(() => window.__wt.state.players[0].pack))}`);
  const hud = await page.locator('.wt-pack').innerText();
  check(/Stored 23/.test(hud) && /Power 5 \/ 10/.test(hud) && /Storage 23 \/ 120/.test(hud), `the pack readout does not say it: ${hud.replace(/\n/g, ' | ')}`);
  check(await page.evaluate(() => window.__wt.buildings.info().crates === 2), 'the storage room shows no crates');
  check(await walk(() => !window.__wt.state.players[0].moving, null, 10), 'the explorer did not stop inside');
  if (shot) {
    const mid = await page.evaluate((s) => { const g = window.__wt.map.grid, x = g.x0 + (s.cx + 1.5) * g.tile, z = g.z0 + (s.cz - 2.5) * g.tile;
      window.__wt.view.lookAt(x, z); window.__wt.view.setZoom(0.3, true); return { x, z }; }, s);
    await until((m) => { const f = window.__wt.view.focus(); return Math.hypot(f.x - m.x, f.z - m.z) < 0.2; }, mid, 5000);
    await page.waitForTimeout(400); // the cutaway's fade
    await page.screenshot({ path: shot });
  }
  await done();
}
