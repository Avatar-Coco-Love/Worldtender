// § browser: shared by the smoke and the frame-time tool. Serves dist/ with vite preview and launches headless
// Chromium. Playwright is not a project dependency (pre-installed in cloud sessions; CI installs it, D-053).
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const FALLBACK_CHROMIUM = '/opt/pw-browsers/chromium';
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** vite preview on `port`; resolves with the server process once it answers. */
export async function startServer(port) {
  // Node runs vite's own script (not npx), so kill() stops the server itself and leaves no orphan.
  const vite = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url));
  const server = spawn(process.execPath, [vite, 'preview', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(`http://localhost:${port}/`)).ok) return server; } catch { /* not up yet */ }
    await wait(100);
  }
  server.kill();
  throw new Error(`vite preview did not answer on port ${port}`);
}

export async function launch() {
  const { chromium } = createRequire(import.meta.url)('playwright');
  let browser;
  try { browser = await chromium.launch(); } catch { browser = await chromium.launch({ executablePath: FALLBACK_CHROMIUM }); }
  // Follow behind me (D-121) turns the view after every walk; the smokes read screen spots in a view that holds still,
  // so every page starts with follow off (and auto-zoom indoors off, Build 54) unless the page itself stored a choice.
  // smoke-follow turns them on and tests them.
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (opts) => {
    const context = await newContext(opts);
    await context.addInitScript(() => {
      try { if (localStorage.getItem('wt.camera') === null) localStorage.setItem('wt.camera', '{"follow":false,"indoorZoom":false}'); } catch { /* none */ }
    });
    return context;
  };
  return browser;
}

/** Wait for `fn(arg)` in the page while the game plays up to `simSeconds` of game time (not real time): a slow CI
 * browser plays slower than real time, so walks and builds get a game-time budget (B-026: Audit 30's smoke timed out
 * on a slow runner and passed on a rerun). `ceilingMs` caps the real wait. Resolves with whether `fn` came true. */
export async function untilSim(page, fn, arg, simSeconds, ceilingMs = 240000) {
  const end = await page.evaluate((s) => window.__wt.state.time + s, simSeconds);
  const src = fn.toString();
  await page.waitForFunction(({ src, arg, end }) => new Function(`return (${src})`)()(arg) || window.__wt.state.time >= end,
    { src, arg, end }, { timeout: ceilingMs }).catch(() => undefined);
  return page.evaluate(({ src, arg }) => !!new Function(`return (${src})`)()(arg), { src, arg });
}

/** Where world (x, z) is on screen once the camera has settled: the follow eases over several frames, and a slow CI
 * browser draws only a few frames a second, so a point read too early is stale by the time the tap lands (B-030).
 * Polls each frame until two frames in a row agree within 0.5 px (or `timeoutMs` passes). */
export async function steadyScreen(page, x, z, timeoutMs = 20000) {
  return page.evaluate(({ x, z, timeoutMs }) => new Promise((done) => {
    const end = performance.now() + timeoutMs;
    let prev = null, calm = 0;
    const tick = () => {
      const s = window.__wt.view.toScreen(x, z);
      calm = prev && Math.hypot(s.x - prev.x, s.y - prev.y) < 0.5 ? calm + 1 : 0;
      prev = s;
      if (calm >= 2 || performance.now() > end) done(s); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { x, z, timeoutMs });
}

/** A smoke tap on the game's map (Audit 50, B-041): taps (x, y) only when the map itself is the top element there, so
 * a smoke can never tap through to a button (the Build button, the view controls, the action button, the tray) and
 * then fail on what the button did. A covered point fails the check with what covers it and taps nothing. Every smoke
 * tap on the map goes through here (a unit test holds the smokes to it). Resolves with whether it tapped. */
export async function tapMap(page, x, y, check) {
  const what = await page.evaluate(({ x, y }) => {
    const el = document.elementFromPoint(x, y);
    if (el === window.__wt.renderer.domElement) return '';
    const b = el?.closest('button, [class]');
    return b ? (b.getAttribute('aria-label') || b.className || b.tagName) : 'nothing (off screen)';
  }, { x, y });
  if (what) { check(false, `a smoke tap at (${Math.round(x)}, ${Math.round(y)}) lands on "${what}", not the map (B-041)`); return false; }
  await page.touchscreen.tap(x, y);
  return true;
}
