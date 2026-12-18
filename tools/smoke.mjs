// § smoke: `npm run smoke` builds, serves dist/ with vite preview and plays the start of the game in headless
// Chromium at phone size (390×844). One line per failure and a count. Playwright is not a project dependency:
// it is pre-installed in cloud sessions, and CI installs it just for this step.
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch, startServer, steadyScreen, wait, tapMap } from './browser.mjs';
import { checkCamera } from './smoke-camera.mjs';
import { checkStick } from './smoke-stick.mjs';
import { checkMapTab } from './smoke-map.mjs';
import { checkReveal } from './smoke-reveal.mjs';
import { checkGather } from './smoke-gather.mjs';
import { checkBuild } from './smoke-build.mjs';
import { checkModules } from './smoke-modules.mjs';
import { checkStorage } from './smoke-storage.mjs';
import { checkSolids } from './smoke-solids.mjs';
import { checkFloors } from './smoke-floors.mjs';
import { checkLadder } from './smoke-ladder.mjs';
import { checkWindows } from './smoke-windows.mjs';
import { checkPlace } from './smoke-place.mjs';
import { runFree } from './smoke-free.mjs';
import { runRandom } from './smoke-random.mjs';
import { runSurvival } from './smoke-survival.mjs';
import { runBeacon } from './smoke-beacon.mjs';
import { runSlopes } from './smoke-slopes.mjs';
import { runTap } from './smoke-tap.mjs';
import { runFollow } from './smoke-follow.mjs';
import { runCameraPanel } from './smoke-camera-panel.mjs';
import { runObjects } from './smoke-objects.mjs';

const PORT = 4178;
const URL_ = `http://localhost:${PORT}/`;
const VERSION = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim();
const failures = [];
let checks = 0;
const check = (ok, line) => { checks++; if (!ok) failures.push(line); };
// The screenshot goes outside the repo: WT_SHOTS=<folder>, or the system temp folder.
const SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-close-view.png');
const DEV_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'devtools-panel.png');
const GALLERY_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'asset-gallery.png');
const WALK_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-walk.png');
const SPIN_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-spun-tilted.png');
const STICK_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-stick.png');
const LOW_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-low-tilt.png');
const MAP_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'devtools-map.png');
const EDGE_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-zone-edge.png');
const GATHER_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-gather.png');
const BUILD_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-build.png');
const MODULES_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-modules.png');
const STORAGE_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-storage.png');
const FLOORS_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-floors.png');
const LADDER_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-ladder.png');
const ACTION_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-action.png');
const WINDOWS_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-windows.png');
const PLACE_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-place.png');
const RANDOM_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-random-base.png');
const TITLE_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-title.png');
const FREE_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-free.png');
const SURVIVAL_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-survival.png');
const SURVIVAL_SMALL_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-survival-320.png');
const WATER_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-water-low.png');
const BEACON_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-beacon.png');
const SLOPES_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-slopes.png');
const TAP_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-tap.png');
const FOLLOW_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-follow.png');
const PANEL_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'smoke-camera-panel.png');
const SOLIDS_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'pr52.png');
const OBJECTS_SHOT = join(process.env.WT_SHOTS ?? tmpdir(), 'pr56.png');
/** Draw calls allowed at the HQ overview, shadow pass included (systems/map.md step 1; it was 1,156 before PR 16). */
const MAX_DRAW_CALLS = 150;

// § checks
async function run(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e.message)));

  await page.goto(URL_, { waitUntil: 'load' });
  const version = await page.locator('.wt-version').textContent({ timeout: 5000 }).catch(() => null);
  check(version?.includes(VERSION), `title shows "${version}", expected v${VERSION}`);
  check(await page.evaluate(() => window.__wt?.state.running === false), 'sim is running before Start');
  check(await page.evaluate(() => window.__wt.view.quality) === 'high', 'a fresh start is not at high quality');

  await page.getByRole('button', { name: 'Start' }).click();
  await page.waitForFunction(() => window.__wt?.state.running, null, { timeout: 5000 }).catch(() => undefined);
  const after = await page.evaluate(() => ({
    running: window.__wt?.state.running,
    tick: window.__wt?.state.tick ?? -1,
    canvas: getComputedStyle(window.__wt.renderer.domElement).visibility,
  }));
  check(after.running === true, 'state.running is not true after Start');
  check(after.canvas === 'visible', `canvas visibility is ${after.canvas} after Start`);
  // Poll, never a fixed wait: CI's software WebGL runs the game slower than real time (Audit 20).
  await page.waitForFunction((t) => window.__wt.state.tick > t, after.tick, { timeout: 10000 }).catch(() => undefined);
  const tick = await page.evaluate(() => window.__wt?.state.tick ?? -1);
  check(tick > after.tick, `sim tick did not advance (${after.tick} -> ${tick})`);
  // Low quality until the view checks: software WebGL draws high about 5× slower (B-028: ~0.5 s a frame locally,
  // slower in CI), which starved every real-time wait. The view checks switch back to high and test the switch.
  await page.evaluate(() => window.__wt.view.setQuality('low'));
  await checkWalk(page, context);
  await checkReveal(page, check, EDGE_SHOT);
  await checkGather(page, check, GATHER_SHOT);
  await checkBuild(page, check, BUILD_SHOT);
  await checkModules(page, check, MODULES_SHOT);
  await checkStorage(page, check, STORAGE_SHOT);
  await checkSolids(page, context, check, SOLIDS_SHOT);
  await checkFloors(page, check, FLOORS_SHOT);
  await checkLadder(page, check, LADDER_SHOT, ACTION_SHOT);
  await checkWindows(page, check, WINDOWS_SHOT);
  await checkPlace(page, context, check, PLACE_SHOT);
  await checkCamera(page, context, check, SPIN_SHOT, LOW_SHOT);
  await checkStick(page, context, check, STICK_SHOT);
  await page.evaluate(() => window.__wt.view.setQuality('high'));
  await checkView(page);

  // § offline: the service worker takes control, then a reload with the network off still opens the game.
  const sw = await page.evaluate(() => Promise.race([
    navigator.serviceWorker.ready.then(() => navigator.serviceWorker.controller ? true
      : new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', () => r(true)))),
    new Promise((r) => setTimeout(() => r(false), 5000)),
  ]));
  check(sw, 'service worker never became ready');
  if (sw) {
    await context.setOffline(true);
    await page.reload({ waitUntil: 'load' }).catch(() => undefined);
    const offline = await page.locator('.wt-version').textContent({ timeout: 5000 }).catch(() => null);
    check(offline?.includes(VERSION) ?? false, 'title did not load offline');
    await context.setOffline(false);
  }

  check(errors.length === 0, `console errors: ${errors.join(' | ')}`);
  await context.close();
}

// § walk (systems/map.md step 2): a tap on the ground walks there; W walks away from the camera; a frozen then
// resumed page (like a phone's hidden tab) does not make the explorer jump. One screenshot mid-walk.
async function checkWalk(page, context) {
  const me = () => page.evaluate(() => { const p = window.__wt.state.players[0]; const e = window.__wt.view.explorer();
    return { x: p.x, z: p.z, target: p.target, ex: e.x, ez: e.z }; });
  const fwd = await page.evaluate(() => window.__wt.view.forward());
  const p0 = await me();
  // Hold W until it has walked a metre or 5 s pass: a slow CI browser runs the game slower than real time.
  await page.keyboard.down('w');
  for (let t = 0; t < 5000; t += 100) {
    await wait(100);
    const p = await me();
    if ((p.x - p0.x) * fwd.x + (p.z - p0.z) * fwd.z > 1.2) break;
  }
  await page.keyboard.up('w');
  await wait(150);
  const p1 = await me();
  const along = (p1.x - p0.x) * fwd.x + (p1.z - p0.z) * fwd.z;
  check(along > 1, `W did not walk away from the camera (${along.toFixed(2)} m)`);

  await page.evaluate(() => window.__wt.view.setZoom(0.55, true));
  // B-030 (a flake: the tap set a far target): tap only once the camera has settled, on a spot whose ray meets the
  // ground near the goal with no resource node under it (a node tap gathers instead of walking).
  let goal = null, at = null;
  const tried = [];
  for (const [r, a] of [[5, 3], [4, 5], [-5, 3], [6, 1], [3, 6], [-4, 5], [-6, 1], [-3, 6], [2, 4], [-2, 4]]) {
    const g = { x: p1.x + fwd.z * -r + fwd.x * a, z: p1.z + fwd.x * r + fwd.z * a }; // right (or left) and ahead
    const s = await steadyScreen(page, g.x, g.z);
    const why = await page.evaluate(({ g, s }) => { const w = window.__wt, hit = w.view.groundPoint(s.x, s.y);
      const d = hit ? Math.hypot(hit.x - g.x, hit.z - g.z) : Infinity, node = w.nodes.pick(w.view.camera, w.renderer.domElement, s.x, s.y, 44); // a finger snaps 44 px (Build 49)
      return { d: +d.toFixed(2), node, sx: Math.round(s.x), sy: Math.round(s.y) }; }, { g, s });
    tried.push(`${r},${a}: hit ${why.d} m node ${why.node} at ${why.sx},${why.sy}`);
    if (why.d < 1 && why.node === null) { goal = g; at = s; break; }
  }
  const diag = await me();
  check(goal, `no clear ground to tap near the explorer (p1 ${p1.x.toFixed(1)}, ${p1.z.toFixed(1)}; now ${diag.x.toFixed(1)}, ${diag.z.toFixed(1)}; drawn ${diag.ex.toFixed(1)}, ${diag.ez.toFixed(1)}; ${tried.join(' | ')})`);
  if (!goal) return;
  // At 2× speed a slow CI frame (up to 0.25 s of game time) can finish a short walk between two polls: a recorder in
  // the page keeps the first destination it sees, every frame (Build 41).
  await page.evaluate(() => { window.__wtSeen = null; const rec = () => { const t = window.__wt.state.players[0].target;
    if (t && !window.__wtSeen) window.__wtSeen = { ...t }; if (!window.__wtSeen) requestAnimationFrame(rec); }; requestAnimationFrame(rec); });
  await tapMap(page, at.x, at.y, check);
  await page.waitForFunction(() => window.__wtSeen !== null, null, { timeout: 15000 }).catch(() => undefined);
  const p2 = { ...(await me()), target: await page.evaluate(() => window.__wtSeen) };
  const errand = await page.evaluate(() => window.__wt.state.players[0].gather);
  check(p2.target && Math.hypot(p2.target.x - goal.x, p2.target.z - goal.z) < 3,
    `tap did not set a destination near the tapped ground (${JSON.stringify(p2.target)}, goal ${goal.x.toFixed(1)}, ${goal.z.toFixed(1)}, gather ${JSON.stringify(errand)})`);
  await wait(900);
  await page.screenshot({ path: WALK_SHOT });
  const arrived = await page.waitForFunction(() => window.__wt.state.players[0].target === null, null, { timeout: 20000 })
    .then(() => true, () => false);
  const p3 = await me();
  check(arrived && p2.target && Math.hypot(p3.x - p2.target.x, p3.z - p2.target.z) < 0.05,
    `explorer did not arrive at the tapped spot (at ${p3.x.toFixed(1)}, ${p3.z.toFixed(1)})`);

  const far = { x: p3.x - fwd.x * 20, z: p3.z - fwd.z * 20 }; // back toward the camera
  await page.evaluate((c) => window.__wt.command({ type: 'moveTo', player: 'p1', ...c }), far);
  await wait(300);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Page.setWebLifecycleState', { state: 'frozen' });
  await wait(1500);
  await cdp.send('Page.setWebLifecycleState', { state: 'active' });
  const steps = await page.evaluate(() => new Promise((done) => {
    const out = []; let prev = window.__wt.view.explorer(); const end = performance.now() + 600;
    const tick = (now) => { const e = window.__wt.view.explorer(); out.push(Math.hypot(e.x - prev.x, e.z - prev.z)); prev = e;
      if (now < end) requestAnimationFrame(tick); else done(out); };
    requestAnimationFrame(tick);
  }));
  // One frame may carry at most 0.25 s of game time (the loop's cap): a frozen 1.5 s replayed at once would be 6×
  // that. The limit scales with the real walk speed (2× while in development, D-105).
  const speed = await page.evaluate(() => { const m = window.__wt.move, p = window.__wt.state.players[0];
    return m.walkSpeed * (p.boost ?? m.speedBoost ?? 1); });
  const jump = Math.max(...steps), limit = speed * 0.25 * 1.35;
  check(jump < limit, `explorer jumped ${jump.toFixed(2)} m in one frame after the page was frozen and resumed (limit ${limit.toFixed(2)})`);
  await page.evaluate(() => { window.__wt.command({ type: 'walk', player: 'p1', dx: 0, dz: 0 });
    window.__wt.view.setZoom(0, true); });
  await wait(200);
}

// § view: zoom by key, button and wheel (D-055); the close-view screenshot; the quality switch is kept (D-054).
async function checkView(page) {
  const view = () => page.evaluate(() => ({ zoom: window.__wt.view?.zoom.zoom, target: window.__wt.view?.zoom.target,
    quality: window.__wt.view?.quality, ratio: window.__wt.renderer.getPixelRatio() }));
  const v0 = await view();
  check(v0.zoom === 0 && v0.quality === 'high', `view starts at zoom ${v0.zoom}, quality ${v0.quality} (want 0, high)`);
  // Terrain and props are drawn per chunk, props instanced (D-058): the HQ overview stays within its draw-call budget.
  const calls = await page.evaluate(() => window.__wt.renderer.info.render.calls);
  check(calls > 0 && calls <= MAX_DRAW_CALLS, `HQ overview: ${calls} draw calls (budget ${MAX_DRAW_CALLS})`);
  const chunks = await page.evaluate(() => window.__wt.view.chunks().length);
  check(chunks === 16, `${chunks} terrain chunks (want 16: 128×128 tiles in 32×32 chunks)`);
  for (let i = 0; i < 3; i++) await page.keyboard.press('+');
  await page.waitForFunction(() => window.__wt.view.zoom.zoom > 0.3, null, { timeout: 10000 }).catch(() => undefined);
  const v1 = await view();
  check(v1.target > 0.3 && v1.zoom > 0.3, `+ key did not zoom in (target ${v1.target}, zoom ${v1.zoom})`);
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Zoom out' }).click();
  check((await view()).target === 0, 'Zoom out button did not zoom back out');
  await page.mouse.move(195, 400);
  await page.mouse.wheel(0, -300); // arrives as deltaY -150 at device scale 2
  await wait(100);
  check((await view()).target > 0.1, 'mouse wheel did not zoom in');

  await page.evaluate(() => window.__wt.view.setZoom(1, true));
  await wait(1200);
  await page.screenshot({ path: SHOT });
  const b64 = readFileSync(SHOT).toString('base64');
  const look = await page.evaluate((src) => new Promise((done) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const avg = (y0, y1) => { const d = g.getImageData(0, img.height * y0, img.width, img.height * (y1 - y0)).data;
        let r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
        const n = d.length / 4; return [r / n, gg / n, b / n]; };
      done({ sky: avg(0, 0.12), ground: avg(0.75, 0.85) });
    };
    img.src = `data:image/png;base64,${src}`;
  }), b64);
  check(look.sky[2] > look.sky[0], `close view: no blue sky at the top (rgb ${look.sky.map(Math.round)})`);
  check(look.ground[0] > look.ground[2] + 20, `close view: no sand below (rgb ${look.ground.map(Math.round)})`);

  await page.getByRole('button', { name: /^Quality/ }).click();
  const low = await view();
  check(low.quality === 'low' && low.ratio === 1, `quality button: ${low.quality} at pixel ratio ${low.ratio} (want low, 1)`);
  await page.reload({ waitUntil: 'load' });
  check(await page.evaluate(() => window.__wt.view?.quality) === 'low', 'quality setting not kept after reload');
}

// § dev tools (T1): five taps on the version open the panel (its own chunk); Escape and backtick close and open
// it; a flag switch shows the frame-time overlay; tabs show the log and performance; dev mode survives a reload.
async function runDev(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await context.addInitScript(() => { try { localStorage.setItem('wt.quality', 'low'); } catch { /* none */ } }); // B-028
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.goto(URL_, { waitUntil: 'load' });
  const panel = page.getByRole('complementary', { name: 'Dev tools' });
  const badge = page.getByRole('button', { name: 'Dev tools', exact: true });
  check(await page.evaluate(() => window.__wt.dev?.loaded === false), 'dev panel chunk loaded before dev mode was opened');
  // Taps as iPhone Safari sends them on plain text: pointer events only, no click (B-013).
  const version = page.locator('.wt-version');
  for (let i = 0; i < 3; i++) await version.dispatchEvent('pointerup', { bubbles: true, button: 0, pointerType: 'touch' });
  check(/2 more taps for dev tools/.test(await version.evaluate((el) => el.getAttribute('data-hint') ?? '')),
    'no "2 more taps" hint on the version after three taps');
  for (let i = 0; i < 2; i++) await version.dispatchEvent('pointerup', { bubbles: true, button: 0, pointerType: 'touch' });
  check(await panel.waitFor({ timeout: 3000 }).then(() => true, () => false),
    'five taps on the version did not open the dev panel');
  check(await badge.isVisible(), 'no DEV badge in dev mode');
  const box = await panel.boundingBox();
  check(box && Math.round(box.y + box.height) === 844 && box.y > 250, `phone panel is not a bottom sheet (${JSON.stringify(box)})`);
  await page.keyboard.press('Escape');
  check(!(await panel.isVisible()), 'Escape did not close the dev panel');
  await page.getByRole('button', { name: 'Start' }).click();
  await page.keyboard.press('`');
  check(await panel.isVisible(), 'backtick did not open the dev panel');

  const overlay = page.locator('.wt-dev-perf');
  check(!(await overlay.isVisible()), 'frame-time overlay shows before its flag is on');
  const sw = page.getByRole('switch', { name: 'Frame-time overlay' });
  await sw.click();
  check(await sw.getAttribute('aria-checked') === 'true', 'flag switch did not turn on');
  await wait(600);
  const text = await overlay.textContent().catch(() => '');
  check(await overlay.isVisible() && /\d+\.\d ms · \d+ fps/.test(text), `frame-time overlay missing or empty ("${text}")`);

  await page.evaluate(() => console.warn('smoke: a warning for the log'));
  await page.getByRole('tab', { name: 'Log' }).click();
  const log = await panel.textContent();
  check(log.includes('Game started') && log.includes('smoke: a warning for the log'), 'log tab lacks "Game started" or the warning');
  await page.getByRole('tab', { name: 'Performance' }).click();
  await wait(400);
  const perf = await panel.textContent();
  check(/Draw calls\d+/.test(perf) && /Triangles[\d,]+/.test(perf), 'performance tab lacks draw calls or triangles');
  await page.getByRole('tab', { name: 'Assets' }).click();
  const thumbs = await page.waitForFunction(() => [...document.querySelectorAll('.wt-dev .wt-av-thumb img')]
    .filter((i) => i.src.startsWith('data:image/png')).length >= 6, null, { timeout: 8000 }).then(() => true, () => false);
  check(thumbs, 'Assets tab: thumbnails were not drawn');
  check(/Triangles [\d,]+ \/ [\d,]+ · Draw calls \d+/.test(await panel.textContent()), 'Assets tab lacks the budget line');
  const small = await page.evaluate(() => [...document.querySelectorAll('.wt-dev button, .wt-dev-badge, .wt-dev a')]
    .map((b) => b.getBoundingClientRect()).filter((r) => r.width > 0 && (r.width < 44 || r.height < 44)).length);
  check(small === 0, `${small} dev buttons are under 44 px`);
  await page.screenshot({ path: DEV_SHOT });
  await page.getByRole('tab', { name: 'Log' }).click(); // closing the Assets tab frees its renderer
  check(await page.locator('.wt-av').count() === 0, 'Assets tab left its viewer behind after switching tabs');
  await checkMapTab(page, check, MAP_SHOT);

  await page.reload({ waitUntil: 'load' });
  await badge.waitFor({ timeout: 3000 }).catch(() => undefined);
  check(await badge.isVisible(), 'dev mode not kept after reload');
  check(!(await panel.isVisible()), 'dev panel opened by itself after reload');
  check(await overlay.isVisible(), 'flag not kept after reload');
  await badge.click();
  await page.getByRole('tab', { name: 'Flags' }).click();
  await page.getByRole('button', { name: 'Leave dev mode' }).click();
  check(!(await badge.isVisible()) && !(await overlay.isVisible()), 'Leave dev mode left the badge or overlay');
  await page.reload({ waitUntil: 'load' });
  await wait(300);
  check(!(await badge.isVisible()), 'dev mode came back after leaving it');
  check(errors.length === 0, `console errors with dev tools: ${errors.join(' | ')}`);
  await context.close();
}

// § gallery (T2): the standalone page draws every thumbnail, picks an asset, switches light, wireframe and the game
// angle, shows the budget and the palette page; buttons stay ≥ 44 px; one screenshot at 390×844.
async function runGallery(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.goto(`${URL_}tools/gallery.html`, { waitUntil: 'load' });
  check(await page.waitForFunction(() => window.__wtGallery, null, { timeout: 5000 }).then(() => true, () => false),
    'gallery page has no viewer (window.__wtGallery)');
  await page.evaluate(() => window.__wtGallery?.ready);
  const st = () => page.evaluate(() => window.__wtGallery.state());
  const s0 = await st();
  const count = await page.locator('.wt-av-thumb').count();
  check(count >= 7 && s0.thumbs === count, `gallery drew ${s0.thumbs} of ${count} thumbnails (want all, at least 7)`);
  await page.getByRole('button', { name: 'Explorer' }).click();
  const s1 = await st();
  check(s1.asset === 'explorer' && s1.stats.triangles > 500 && s1.budget > 0 && s1.budget <= 1,
    `Explorer: ${s1.asset}, ${s1.stats.triangles} triangles, budget ${s1.budget}`);
  // Explorer mock-ups (D-061): the side by side is within its budget, has its note, and Front stops the spin.
  await page.getByRole('button', { name: 'A, B, C side by side' }).click();
  await page.getByRole('button', { name: 'Front view' }).click();
  const line = await st();
  const note = await page.locator('.wt-av-note').textContent();
  check(line.asset === 'explorer-lineup' && line.budget > 0 && line.budget <= 1 && !line.spin && line.mode === 'orbit',
    `mock-ups side by side: ${line.asset}, budget ${line.budget}, spin ${line.spin}, mode ${line.mode}`);
  check(/Left to right: A, B, C/.test(note ?? ''), `mock-ups note: "${note}"`);
  await page.getByRole('radio', { name: 'Dusk' }).click();
  await page.getByRole('switch', { name: 'Game angle' }).click();
  await page.getByRole('switch', { name: 'Wireframe' }).click();
  const s2 = await st();
  check(s2.light === 'dusk' && s2.mode === 'game' && s2.wireframe && !s2.spin,
    `controls: light ${s2.light}, mode ${s2.mode}, wireframe ${s2.wireframe}, spin ${s2.spin}`);
  await page.getByRole('switch', { name: 'Wireframe' }).click();
  await page.getByRole('button', { name: 'Dead coral' }).click();
  const coral = await st();
  check(coral.asset === 'coral' && coral.stats.drawCalls === 1 && coral.budget <= 1,
    `coral: ${coral.stats.drawCalls} draw calls, budget ${coral.budget} (one merged mesh, within budget since PR 16)`);
  check(await page.locator('.wt-av-budget[data-level="over"]').count() === 0, 'coral still shows over budget');
  await page.getByRole('button', { name: 'Rock' }).click();
  await page.getByRole('button', { name: 'Next random variant' }).click();
  check((await st()).seed !== s0.seed, 'Variant did not change the seed');
  await page.getByRole('switch', { name: 'Palette' }).click();
  check(await page.locator('.wt-av-pal').count() > 10, 'palette page lists too few colours');
  const small = await page.evaluate(() => [...document.querySelectorAll('.wt-av button')]
    .map((b) => b.getBoundingClientRect()).filter((r) => r.width > 0 && (r.width < 44 || r.height < 44)).length);
  check(small === 0, `${small} gallery buttons are under 44 px`);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  check(wide <= 390, `gallery is ${wide} px wide at 390 (sideways scroll)`);
  await page.getByRole('switch', { name: 'Palette' }).click();
  await page.getByRole('radio', { name: 'Day' }).click();
  await page.getByRole('switch', { name: 'Game angle' }).click();
  await page.getByRole('button', { name: 'Explorer' }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await wait(400);
  await page.screenshot({ path: GALLERY_SHOT });
  check(errors.length === 0, `console errors on the gallery page: ${errors.join(' | ')}`);
  await context.close();
}

// § framed: inside a sandboxed iframe (like the playtest Artifact) the game runs and registers no worker.
async function runFramed(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.route(`${URL_}__frame`, (route) => route.fulfill({ contentType: 'text/html',
    body: `<iframe sandbox="allow-scripts allow-same-origin" src="${URL_}" style="width:390px;height:844px"></iframe>` }));
  await page.goto(`${URL_}__frame`, { waitUntil: 'load' });
  const version = await page.frameLocator('iframe').locator('.wt-version').textContent({ timeout: 5000 }).catch(() => null);
  check(version?.includes(VERSION) ?? false, 'title does not show inside a sandboxed iframe');
  await wait(500);
  const regs = await page.evaluate(() => navigator.serviceWorker.getRegistrations().then((r) => r.length));
  check(regs === 0, `a sandboxed iframe registered ${regs} service worker(s)`);
  check(errors.length === 0, `console errors in the iframe: ${errors.join(' | ')}`);
  await context.close();
}

const server = await startServer(PORT);
let browser;
try {
  browser = await launch();
  await run(browser);
  await runDev(browser);
  await runGallery(browser);
  await runFramed(browser);
  await runFree(browser, URL_, check, TITLE_SHOT, FREE_SHOT);
  await runRandom(browser, URL_, check, RANDOM_SHOT);
  await runSurvival(browser, URL_, check, SURVIVAL_SHOT, SURVIVAL_SMALL_SHOT, WATER_SHOT);
  await runBeacon(browser, URL_, check, BEACON_SHOT);
  await runTap(browser, URL_, check, TAP_SHOT);
  await runSlopes(browser, URL_, check, SLOPES_SHOT);
  await runFollow(browser, URL_, check, FOLLOW_SHOT);
  await runCameraPanel(browser, URL_, check, PANEL_SHOT);
  await runObjects(browser, URL_, check, OBJECTS_SHOT);
} catch (e) {
  failures.push(`smoke crashed: ${String(e?.message ?? e).split('\n')[0]}`);
} finally {
  await browser?.close();
  server.kill();
}
for (const line of failures) console.log(`FAIL smoke: ${line}`);
console.log(`smoke: ${checks - failures.length} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
