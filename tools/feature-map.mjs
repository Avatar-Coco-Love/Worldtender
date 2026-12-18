// § feature map (Design 55, D-129): `npm run features` reads the table in docs/FEATURES.md and writes
// feature-map-out/index.html, one self-contained page to publish as a private Artifact for the owner to tick.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { featureMapHtml, featureProblems, parseFeatures } from './feature-map-page.mjs';

const rows = parseFeatures(readFileSync('docs/FEATURES.md', 'utf8'));
const problems = featureProblems(rows);
if (problems.length) {
  for (const p of problems) console.error(p);
  process.exit(1);
}
const version = readFileSync('VERSION', 'utf8').trim();
mkdirSync('feature-map-out', { recursive: true });
writeFileSync('feature-map-out/index.html', featureMapHtml({ rows, version, date: new Date().toISOString().slice(0, 10) }));
console.log(`feature-map-out/index.html: ${rows.length} rows`);
