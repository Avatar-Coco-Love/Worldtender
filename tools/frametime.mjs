// § frame time: `npm run frametime` builds, then measures the median and 95th-percentile frame time at 390×844
// with the CPU throttled 4× (CDP), at both quality settings and both ends of the zoom. Headless Chromium draws
// WebGL in software (SwiftShader), so the numbers are a worst case for comparing builds, not a phone's real rate.
// Optional: WT_SHOTS=<folder> saves one PNG per case there (never in the repo).
import { join } from 'node:path';
import { launch, startServer, wait } from './browser.mjs';

const PORT = 4179;
const SAMPLE_MS = 4000;
const shots = process.env.WT_SHOTS;

async function measure(browser, quality, zoom) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await context.addInitScript((q) => { try { localStorage.setItem('wt.quality', q); } catch { /* none */ } }, quality);
  const page = await context.newPage();
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Start' }).click();
  await page.evaluate((z) => window.__wt.view.setZoom(z, true), zoom);
  await wait(1500); // shaders compile, shadow map fills
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const ms = await page.evaluate((span) => new Promise((done) => {
    const out = []; let prev = performance.now(); const end = prev + span;
    const tick = (now) => { out.push(now - prev); prev = now; if (now < end) requestAnimationFrame(tick); else done(out); };
    requestAnimationFrame(tick);
  }), SAMPLE_MS);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  if (shots) await page.screenshot({ path: join(shots, `frame-${quality}-zoom${zoom}.png`) });
  await context.close();
  ms.sort((a, b) => a - b);
  const pick = (f) => ms[Math.min(ms.length - 1, Math.floor(ms.length * f))].toFixed(1);
  return `${quality} zoom ${zoom}: median ${pick(0.5)} ms, p95 ${pick(0.95)} ms (${ms.length} frames)`;
}

const server = await startServer(PORT);
const browser = await launch();
try {
  for (const q of ['low', 'high']) for (const z of [0, 1]) console.log(await measure(browser, q, z));
} finally {
  await browser.close();
  server.kill();
}
