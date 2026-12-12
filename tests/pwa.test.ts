// § pwa: manifest, icons, service worker source, registration guard and the playtest html rewrite.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read } from './files';
import { canRegister, type SwEnv } from '../src/pwa/register';
import { cacheName, serviceWorkerSource, shellFiles } from '../src/pwa/sw-source';
import { PLAYTEST_SEARCH, rewritePlaytestHtml } from '../tools/playtest-html.mjs';

const TOP: SwEnv = { protocol: 'https:', origin: 'https://a.example', framed: false, hasServiceWorker: true, dev: false };

describe('service worker registration guard', () => {
  it('registers only on a top-level http(s) build page', () => {
    expect(canRegister(TOP)).toBe(true);
    expect(canRegister({ ...TOP, protocol: 'http:' })).toBe(true);
    expect(canRegister({ ...TOP, framed: true })).toBe(false);
    expect(canRegister({ ...TOP, origin: 'null' })).toBe(false);
    expect(canRegister({ ...TOP, protocol: 'file:' })).toBe(false);
    expect(canRegister({ ...TOP, hasServiceWorker: false })).toBe(false);
    expect(canRegister({ ...TOP, dev: true })).toBe(false);
  });
});

describe('service worker source', () => {
  it('names the cache by version and precaches the shell without itself', () => {
    expect(shellFiles(['sw.js', 'index.html', 'assets\\a-1.js', './icons/i.png', 'assets/a-1.js.map']))
      .toEqual(['assets/a-1.js', 'icons/i.png', 'index.html']);
    const src = serviceWorkerSource('9.9.9', ['index.html', 'sw.js']);
    expect(src).toContain(`const CACHE = "${cacheName('9.9.9')}"`);
    expect(src).toContain('const SHELL = ["./","index.html"]');
    expect(src).toContain('caches.delete');
    expect(() => new Function(src)).not.toThrow();
  });
});

describe('playtest html', () => {
  const built = '<head>\n    <title>Worldtender</title>\n    <link rel="manifest" href="./manifest.webmanifest" />\n' +
    '    <link rel="icon" href="./icons/icon-192.png" />\n    <script type="module" src="./assets/a.js"></script>\n</head>';

  it('retitles, adds the search meta after the title, drops only the manifest link', () => {
    const out = rewritePlaytestHtml(built);
    expect(out).toContain(`<title>Worldtender playtest</title>\n    <meta name="claude:search" content="${PLAYTEST_SEARCH}">`);
    expect(out).not.toContain('manifest');
    expect(out).toContain('<link rel="icon" href="./icons/icon-192.png" />');
    expect(out).toContain('<script type="module" src="./assets/a.js"></script>');
  });

  it('refuses a page without a title', () => {
    expect(() => rewritePlaytestHtml('<head></head>')).toThrow(/no <title>/);
  });
});

describe('manifest and icons', () => {
  it('manifest names the game and lists PNG icons of the stated sizes', () => {
    const m = JSON.parse(read('public/manifest.webmanifest'));
    expect([m.name, m.display, m.orientation, m.theme_color, m.background_color])
      .toEqual(['Worldtender', 'standalone', 'any', '#1d2b3a', '#1d2b3a']);
    expect(m.icons.some((i: { purpose: string }) => i.purpose === 'maskable')).toBe(true);
    for (const icon of m.icons as { src: string; sizes: string }[]) {
      const png = readFileSync(join(ROOT, 'public', icon.src));
      expect(png.subarray(1, 4).toString('ascii')).toBe('PNG');
      expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(icon.sizes);
    }
  });
});

describe('service worker skips the HTTP cache', () => {
  it('precaches with cache: reload and fetches the page with cache: no-cache', () => {
    const src = serviceWorkerSource('0.0.0', ['index.html']);
    expect(src).toContain("new Request(scoped(p), { cache: 'reload' })");
    expect(src).toContain("fetch(request, { cache: 'no-cache' })");
  });
});
