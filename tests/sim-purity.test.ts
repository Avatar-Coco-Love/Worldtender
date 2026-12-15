// § sim purity: `sim` never imports Three.js or touches the DOM, so tests and bots run it headless.
import { describe, it } from 'vitest';
import { posix } from 'node:path';
import { assertNone, read, walk } from './files';

const IMPORT = /\b(?:import|export)\b[^'"]*?from\s*['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)|\bimport\s+['"]([^'"]+)['"]|\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
// Browser globals, real time and unseeded randomness (sim uses its seeded RNG, TECH.md rules).
const DOM = new RegExp('\\b(document|window|navigator|localStorage|sessionStorage|requestAnimationFrame|HTMLElement|' +
  'globalThis|self|location|performance|setTimeout|setInterval|fetch|Date\\.now|Math\\.random)\\b');

export function purityProblems(file: string, source: string): string[] {
  const problems: string[] = [];
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  for (const m of code.matchAll(IMPORT)) {
    const spec = m[1] ?? m[2] ?? m[3] ?? m[4];
    if (spec === 'three' || spec.startsWith('three/')) problems.push(`${file} imports ${spec}`);
    else if (!spec.startsWith('.')) problems.push(`${file} imports package ${spec} (sim imports only sim files)`);
    else if (!posix.normalize(posix.join(posix.dirname(file), spec)).startsWith('src/sim/')) {
      problems.push(`${file} imports ${spec} (outside src/sim)`);
    }
  }
  code.split('\n').forEach((line, i) => {
    const hit = line.replace(/'[^'\n]*'|"[^"\n]*"/g, "''").match(DOM); // a word in a string is data ('window', the part)
    if (hit) problems.push(`${file}:${i + 1} uses ${hit[1]}`);
  });
  return problems;
}

describe('sim purity', () => {
  it('src/sim has no three, DOM or browser globals', () => {
    const files = walk('src/sim').filter((f) => /\.(ts|js)$/.test(f));
    assertNone(files.flatMap((f) => purityProblems(f, read(f))));
  });
});
