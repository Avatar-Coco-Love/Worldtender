// § catalogue: `npm run catalogue` builds, then draws every building piece (tools/gallery.html?shot=<kind>, drawn by
// src/dev/catalogue-shot.ts) and three real Random bases (the game in a free world, seeded: the same world gives the
// same bases), and writes catalogue-out/ (gitignored): index.html, pieces/*.png, bases/*.jpg, a self-contained page
// to publish as its own private Artifact (Build 53, D-124, devtools.md). Prints the files to publish.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, startServer, steadyScreen, untilSim, wait } from './browser.mjs';
import { catalogueHtml, missingObjects, missingPieces, objectFacts, pieceFacts, recipeLines } from './catalogue-page.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, 'catalogue-out');
const PORT = 4187;
const json = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const bps = json('src/data/blueprints.json'), prefabs = json('src/data/prefabs.json'), objs = json('src/data/objects.json');
const tile = json('src/data/maps/test.json').tile;
const version = readFileSync(join(ROOT, 'VERSION'), 'utf8').trim();
/** Random bases drawn (taps in one fresh free world) and the overview zoom they are seen at. */
const BASES = 3, BASE_ZOOM = 0.42;

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'pieces'), { recursive: true });
mkdirSync(join(OUT, 'bases'), { recursive: true });
const server = await startServer(PORT);
const browser = await launch();
const url = `http://localhost:${PORT}/`;
const fail = (line) => { console.error(`catalogue: ${line}`); process.exitCode = 1; };
try {
  // § pieces: one picture each, clear background
  const kinds = Object.keys(bps.blueprints);
  const context = await browser.newContext({ viewport: { width: 400, height: 320 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  for (const kind of kinds) {
    await page.goto(`${url}tools/gallery.html?shot=${encodeURIComponent(kind)}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__wtShot?.ready, null, { timeout: 60000 });
    await page.locator('#shot').screenshot({ path: join(OUT, 'pieces', `${kind}.png`), omitBackground: true });
  }
  for (const kind of Object.keys(objs.kinds)) { // Build 56: the objects, the same way
    await page.goto(`${url}tools/gallery.html?shot=obj:${encodeURIComponent(kind)}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__wtShot?.ready, null, { timeout: 60000 });
    await page.locator('#shot').screenshot({ path: join(OUT, 'pieces', `obj-${kind}.png`), omitBackground: true });
  }
  await context.close();

  // § Random bases: a fresh free world, one tap per base, the explorer set just in front of each base (toward the
  // camera) so the follow camera frames it; the HUD hidden. The roof stays on: the base as you walk up to it.
  const ctx = await browser.newContext({ viewport: { width: 390, height: 440 }, deviceScaleFactor: 2, hasTouch: true });
  const game = await ctx.newPage();
  await game.goto(url, { waitUntil: 'load' });
  await game.getByRole('button', { name: 'Free build' }).tap();
  await game.waitForFunction(() => window.__wt.state.running && window.__wt.state.mode === 'free', null, { timeout: 60000 });
  await game.addStyleTag({ content: '#app > :not(canvas){visibility:hidden!important}' });
  const bases = [], start = await game.evaluate(() => ({ x: window.__wt.state.players[0].x, z: window.__wt.state.players[0].z }));
  for (let i = 0; i < BASES; i++) {
    // each base alone: the last one cleared and the explorer back at the start (the tap count, so the seed, goes on)
    const n0 = await game.evaluate((at) => { const w = window.__wt, p = w.state.players[0];
      w.command({ type: 'clearBuildings', player: 'p1' });
      p.path = []; p.target = null; p.x = p.prevX = at.x; p.z = p.prevZ = at.z;
      return w.state.buildings.length; }, start);
    await game.keyboard.press('n');
    if (!await untilSim(game, (n) => window.__wt.state.buildings.length > n + 3 && window.__wt.state.buildings.every((b) => b.built === 1), n0, 30)) {
      fail(`Random base ${i + 1} did not build`); continue;
    }
    const spot = await game.evaluate(({ n0, zoom }) => {
      const w = window.__wt, g = w.map.grid, cfg = w.build, mine = w.state.buildings.slice(n0);
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const b of mine) {
        const [sw, sd] = cfg.blueprints[b.type].size, turned = b.rot % 2 === 1, bw = turned ? sd : sw, bd = turned ? sw : sd;
        x0 = Math.min(x0, b.tx); x1 = Math.max(x1, b.tx + bw); z0 = Math.min(z0, b.tz); z1 = Math.max(z1, b.tz + bd);
      }
      const cx = g.x0 + ((x0 + x1) / 2) * g.tile, cz = g.z0 + ((z0 + z1) / 2) * g.tile;
      const home = mine.find((b) => b.type === 'shelter' && !b.level) ?? mine[0];
      const az = w.view.orbit.azimuth, out = (Math.hypot(x1 - x0, z1 - z0) / 2 + 0.5) * g.tile; // toward the camera, clear of the base
      w.view.setZoom(zoom, true);
      const counts = {};
      for (const b of mine) counts[b.type] = (counts[b.type] ?? 0) + 1;
      return { cx, cz, n: mine.length, up: mine.filter((b) => b.level === 1).length, counts,
        outside: { x: cx + Math.sin(az) * out, z: cz + Math.cos(az) * out },
        inside: { x: g.x0 + (home.tx + 1.5) * g.tile, z: g.z0 + (home.tz + 1.5) * g.tile },
        wins: mine.reduce((a, b) => a + (b.windows?.length ?? 0), 0), ladder: mine.some((b) => b.ladder) };
    }, { n0, zoom: BASE_ZOOM });
    const label = (k) => bps.blueprints[k]?.label.toLowerCase() ?? k;
    const parts = Object.entries(spot.counts).map(([k, c]) => `${c} ${label(k)}${c > 1 ? 's' : ''}`).join(', ');
    const about = `Random base ${i + 1} (free world, tap ${i + 1}): ${spot.n} pieces (${parts}), ${spot.up} upstairs`
      + `${spot.ladder ? ' with a ladder' : ''}, ${spot.wins} window${spot.wins === 1 ? '' : 's'}`;
    for (const view of ['outside', 'inside']) {
      const at = spot[view];
      await game.evaluate((at) => { const p = window.__wt.state.players[0]; p.path = []; p.target = null;
        p.x = p.prevX = at.x; p.z = p.prevZ = at.z; }, at);
      await steadyScreen(game, at.x, at.z);
      await wait(800); // the cutaway eases in 0.25 s
      const file = `bases/base-${i + 1}-${view}.jpg`;
      // the follow camera holds the explorer mid-screen: outside, the base stands above, so keep the top part
      const clip = view === 'outside' ? { x: 0, y: 0, width: 390, height: 290 } : { x: 0, y: 70, width: 390, height: 300 };
      await game.screenshot({ path: join(OUT, file), type: 'jpeg', quality: 82, clip });
      bases.push({ img: file, caption: view === 'outside' ? `${about}.`
        : `Random base ${i + 1} from inside its Room with its kit (water unit, food store, bed, lamp): roofs off and near walls faded, as in play.` });
    }
  }
  await ctx.close();

  const pieces = kinds.map((k) => ({ ...pieceFacts(k, bps.blueprints[k], { tile, powerReach: bps.powerReach }), img: `pieces/${k}.png` }));
  const labels = Object.fromEntries(kinds.map((k) => [k, bps.blueprints[k].label]));
  const objects = Object.entries(objs.kinds).map(([k, o]) => ({ ...objectFacts(k, o, objs), img: `pieces/obj-${k}.png` }));
  const html = catalogueHtml({ pieces, bases, objects, recipe: recipeLines(prefabs, labels), version, date: new Date().toISOString().slice(0, 10) });
  const missing = [...missingPieces(bps.blueprints, html), ...missingObjects(objs.kinds, html)];
  if (missing.length) fail(`pieces left out of the page (add a PLACES line in tools/catalogue-page.mjs, or an object card): ${missing.join(', ')}`);
  writeFileSync(join(OUT, 'index.html'), html);
} finally {
  await browser.close();
  server.kill();
}
console.log('Files to publish (relative to catalogue-out/):');
for (const f of ['index.html', ...['pieces', 'bases'].flatMap((d) => readdirSync(join(OUT, d)).map((n) => `${d}/${n}`))].sort()) console.log(f);
