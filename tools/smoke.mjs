// § smoke: `npm run smoke` builds, serves dist/ with vite preview and plays the start of the game in headless
// Chromium at phone size (390×844). One line per failure and a count. Playwright is not a project dependency:
// it is pre-installed in cloud sessions, and CI installs it just for this step.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const PORT = 4178;
const URL_ = `http://localhost:${PORT}/`;
const VERSION = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim();
const FALLBACK_CHROMIUM = '/opt/pw-browsers/chromium';
const failures = [];
let checks = 0;
const check = (ok, line) => { checks++; if (!ok) failures.push(line); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// § server: vite preview on a fixed port; resolved once it answers.
async function startServer() {
  // Node runs vite's own script (not npx), so kill() stops the server itself and leaves no orphan.
  const vite = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url));
  const server = spawn(process.execPath, [vite, 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(URL_)).ok) return server; } catch { /* not up yet */ }
    await wait(100);
  }
  server.kill();
  throw new Error(`vite preview did not answer on port ${PORT}`);
}

async function launch() {
  const { chromium } = createRequire(import.meta.url)('playwright');
  try { return await chromium.launch(); } catch { return chromium.launch({ executablePath: FALLBACK_CHROMIUM }); }
}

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

  await page.getByRole('button', { name: 'Start' }).click();
  await wait(300);
  const after = await page.evaluate(() => ({
    running: window.__wt?.state.running,
    tick: window.__wt?.state.tick ?? -1,
    canvas: getComputedStyle(window.__wt.renderer.domElement).visibility,
  }));
  check(after.running === true, 'state.running is not true after Start');
  check(after.canvas === 'visible', `canvas visibility is ${after.canvas} after Start`);
  await wait(500);
  const tick = await page.evaluate(() => window.__wt?.state.tick ?? -1);
  check(tick > after.tick, `sim tick did not advance (${after.tick} -> ${tick})`);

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

const server = await startServer();
let browser;
try {
  browser = await launch();
  await run(browser);
  await runFramed(browser);
} catch (e) {
  failures.push(`smoke crashed: ${String(e?.message ?? e).split('\n')[0]}`);
} finally {
  await browser?.close();
  server.kill();
}
for (const line of failures) console.log(`FAIL smoke: ${line}`);
console.log(`smoke: ${checks - failures.length} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
