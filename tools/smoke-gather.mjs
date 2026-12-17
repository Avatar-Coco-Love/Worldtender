// § smoke gather (M3 step 1, D-072): every node is drawn; a tap on a node walks the explorer there and it gathers
// into the pack; the pack readout says so. One screenshot while gathering. Waits for states, never a fixed time.
import { untilSim, tapMap } from './browser.mjs';

/** The game is running. `check(ok, line)` records a result. */
export async function checkGather(page, check, shot) {
  const until = (fn, arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
  const drawn = await page.evaluate(() => {
    const c = window.__wt.nodes.counts();
    return { drawn: Object.values(c).reduce((a, b) => a + b, 0), nodes: window.__wt.state.nodes.length, kinds: Object.keys(c).length };
  });
  check(drawn.nodes > 30 && drawn.drawn === drawn.nodes && drawn.kinds === 3,
    `resource nodes: ${drawn.drawn} drawn of ${drawn.nodes} in ${drawn.kinds} kinds (want all, 3 kinds)`);
  const marks = await page.evaluate(() => window.__wt.nodeMarks.mesh.count);
  check(marks === drawn.nodes, `node marks: ${marks} discs for ${drawn.nodes} nodes (B-018)`);

  // § tap: look at the nearest full node, part-way zoomed in, then tap just above its foot.
  const node = await page.evaluate(() => {
    const p = window.__wt.state.players[0];
    window.__wt.command({ type: 'walk', player: 'p1', dx: 0, dz: 0 });
    const n = window.__wt.state.nodes.filter((q) => q.amount === q.max)
      .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    window.__wt.view.lookAt(n.x, n.z);
    window.__wt.view.setZoom(0.45, true);
    return { id: n.id, x: n.x, z: n.z, type: n.type };
  });
  check(await until((n) => { const f = window.__wt.view.focus(); return Math.hypot(f.x - n.x, f.z - n.z) < 0.3; }, node),
    'the camera did not move to the node');
  const at = await page.evaluate((n) => window.__wt.view.toScreen(n.x, n.z), node);
  await tapMap(page, at.x, at.y - 8, check);
  const started = await until((id) => window.__wt.state.players[0].gather?.node === id, node.id, 3000);
  check(started, `a tap on node ${node.id} did not start gathering it`);
  const got = await untilSim(page, (type) => (window.__wt.state.players[0].pack[type] ?? 0) >= 1, node.type, 30);
  check(got, `nothing gathered from node ${node.id} (${node.type})`);
  if (shot) await page.screenshot({ path: shot });
  const hud = await page.locator('.wt-pack').textContent().catch(() => '');
  check(/Pack [1-9]\d* \/ \d+/.test(hud ?? ''), `pack readout says "${hud}"`);

  // § walking away ends the errand; the dev cheats reset the pack and the node.
  await page.evaluate(() => window.__wt.command({ type: 'walk', player: 'p1', dx: 0, dz: 0 }));
  check(await page.evaluate(() => window.__wt.state.players[0].gather === null), 'walking did not end the gathering');
  await page.evaluate(() => { window.__wt.command({ type: 'emptyPack', player: 'p1' }); window.__wt.command({ type: 'regrowAll', player: 'p1' }); });
  check(await until(() => /Pack 0 \//.test(document.querySelector('.wt-pack')?.textContent ?? ''), null, 5000),
    'the pack readout did not go back to 0 after Empty pack');
  await page.evaluate(() => window.__wt.view.setZoom(0, true));
}
