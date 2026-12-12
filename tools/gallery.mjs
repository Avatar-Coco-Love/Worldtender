// § gallery: `npm run gallery` builds, then copies the gallery page and its scripts to gallery-out/ (gitignored)
// as a standalone Artifact (index.html at the top) and prints the files to publish (devtools.md, T2).
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rewriteGalleryHtml } from './playtest-html.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const OUT = join(ROOT, 'gallery-out');

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(join(DIST, 'assets'), join(OUT, 'assets'), { recursive: true });
writeFileSync(join(OUT, 'index.html'), rewriteGalleryHtml(readFileSync(join(DIST, 'tools', 'gallery.html'), 'utf8')));
console.log('Files to publish (relative to gallery-out/):');
for (const f of ['index.html', ...readdirSync(join(OUT, 'assets')).map((n) => `assets/${n}`)].sort()) console.log(f);
