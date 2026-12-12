// § playtest: `npm run playtest` builds, then this copies dist/ to playtest/ (gitignored), rewrites
// playtest/index.html for the private Artifact and prints the files to publish (paths relative to playtest/).
import { cpSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rewritePlaytestHtml } from './playtest-html.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const OUT = join(ROOT, 'playtest');

function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const abs = join(dir, name);
    return statSync(abs).isDirectory() ? listFiles(abs) : [abs];
  });
}

rmSync(OUT, { recursive: true, force: true });
cpSync(DIST, OUT, { recursive: true });
const index = join(OUT, 'index.html');
writeFileSync(index, rewritePlaytestHtml(readFileSync(index, 'utf8')));
console.log('Files to publish (relative to playtest/):');
for (const file of listFiles(OUT).map((f) => relative(OUT, f).replace(/\\/g, '/')).sort()) console.log(file);
