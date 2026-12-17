// § repo rules: CLAUDE.md bookkeeping rules checked by tool (a rule broken twice gets a check).
import { describe, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, assertNone, read, walk } from './files';

/** Every doc outside archive/ is listed in INDEX.md, and every path INDEX names exists. */
export function indexProblems(index: string, docs: string[], exists: (p: string) => boolean): string[] {
  const listed = [...index.matchAll(/`([^`]+\.md|[^`]+\/)`/g)].map((m) => m[1]);
  const missing = docs.map((d) => d.replace(/^docs\//, '')).filter((d) => d !== 'INDEX.md' && !listed.some((l) => l === d || (l.endsWith('/') && d.startsWith(l))))
    .map((d) => `INDEX.md does not list ${d}`);
  const dead = listed.filter((p) => !exists(`docs/${p}`)).map((p) => `INDEX.md lists missing ${p}`);
  return [...missing, ...dead];
}

/** Every D-xxx / Q-xxx mentioned has a **D-xxx** / **Q-xxx** entry somewhere. */
export function refProblems(texts: Record<string, string>, entries: string): string[] {
  const defined = new Set([...entries.matchAll(/\*\*([DQB]-\d{3})\b/g)].map((m) => m[1]));
  const out: string[] = [];
  for (const [file, text] of Object.entries(texts)) {
    for (const m of new Set([...text.matchAll(/\b([DQ]-\d{3})\b/g)].map((x) => x[1]))) {
      if (!defined.has(m)) out.push(`${file} mentions ${m}, which has no entry`);
    }
  }
  return out;
}

/** PROGRESS: one Next up; counter = VERSION patch = newest LOG entry; Version line = VERSION. */
export function progressProblems(progress: string, version: string, log: string): string[] {
  const out: string[] = [];
  const nextUps = progress.match(/^## Next up\b/gm)?.length ?? 0;
  if (nextUps !== 1) out.push(`PROGRESS.md has ${nextUps} "## Next up" headings (want 1)`);
  const counter = Number(progress.match(/^PR counter: (\d+)/m)?.[1]);
  const patch = Number(version.split('.')[2]);
  if (counter !== patch) out.push(`PROGRESS.md counter ${counter} != VERSION patch ${patch}`);
  const v = progress.match(/^Version: (\S+)/m)?.[1];
  if (v !== version) out.push(`PROGRESS.md Version ${v} != VERSION ${version}`);
  const logs = [...log.matchAll(/^## PR (\d+) \/ (\S+)/gm)];
  const last = logs[logs.length - 1];
  if (!last || Number(last[1]) !== counter || last[2] !== version) {
    out.push(`LOG.md's last entry (${last ? `PR ${last[1]} / ${last[2]}` : 'none'}) != PR ${counter} / ${version}`);
  }
  return out;
}

/** Three.js is the one runtime dependency; public/ holds only code-made icons (CLAUDE.md hard rules). */
export function assetProblems(pkg: string, publicFiles: string[]): string[] {
  const deps = Object.keys(JSON.parse(pkg).dependencies ?? {});
  const out = deps.filter((d) => d !== 'three').map((d) => `runtime dependency ${d} needs a Design-PR decision`);
  const allowed = /^public\/(icons\/[\w-]+\.png|share\.png|manifest\.webmanifest)$/;
  return [...out, ...publicFiles.filter((f) => !allowed.test(f)).map((f) => `${f}: no asset files (make it in code)`)];
}

/** Smoke taps on the game's map go through `tapMap` (tools/browser.mjs), which refuses a point under a button (B-041,
 * Audit 50). Only the dev Map tab's own canvas (smoke-map.mjs) taps directly. */
export function smokeTapProblems(files: Record<string, string>): string[] {
  return Object.entries(files).filter(([f, text]) => !/(browser|smoke-map)\.mjs$/.test(f) && /touchscreen\.tap\(/.test(text))
    .map(([f]) => `${f} taps with page.touchscreen.tap: use tapMap (it checks the point is clear of the HUD, B-041)`);
}

describe('repo rules', () => {
  const docs = walk('docs', ['docs/archive']).filter((f) => f.endsWith('.md'));

  it('INDEX.md lists every doc and nothing missing', () => {
    assertNone(indexProblems(read('docs/INDEX.md'), docs, (p) => existsSync(join(ROOT, p))));
  });

  it('every D-/Q- reference has an entry', () => {
    const entries = ['docs/decisions/DECISIONS.md', 'docs/QUESTIONS.md', ...walk('docs/archive')].map(read).join('\n');
    const files = [...docs, ...walk('docs/archive'), ...walk('src'), ...walk('tests'), 'CLAUDE.md'];
    assertNone(refProblems(Object.fromEntries(files.map((f) => [f, read(f)])), entries));
  });

  it('PROGRESS.md, VERSION and LOG.md agree', () => {
    assertNone(progressProblems(read('docs/PROGRESS.md'), read('VERSION').trim(), read('docs/LOG.md')));
  });

  it('smoke taps on the map check they are clear of the HUD (B-041)', () => {
    const smokes = walk('tools').filter((f) => /\/smoke[\w-]*\.mjs$/.test(f));
    assertNone(smokeTapProblems(Object.fromEntries(smokes.map((f) => [f, read(f)]))));
    assertNone(smokeTapProblems({ 'tools/smoke-x.mjs': 'await page.touchscreen.tap(1, 2);' }).length === 1 ? [] : ['the rule misses a direct tap']);
  });

  it('one runtime dependency, no asset files', () => {
    assertNone(assetProblems(read('package.json'), walk('public')));
  });
});
