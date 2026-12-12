// § sizes: docs ≤ 8 KB (PROGRESS.md ≤ 4 KB, archive exempt); code files ≤ 500 lines.
import { describe, it } from 'vitest';
import { assertNone, bytes, read, walk } from './files';

export const DOC_MAX = 8192;
export const PROGRESS_MAX = 4096;
export const CODE_MAX_LINES = 500;

export function docProblems(sizes: Record<string, number>): string[] {
  return Object.entries(sizes).flatMap(([file, size]) => {
    const max = file === 'docs/PROGRESS.md' ? PROGRESS_MAX : DOC_MAX;
    return size > max ? [`${file} is ${size} bytes (max ${max})`] : [];
  });
}

export function codeProblems(lineCounts: Record<string, number>): string[] {
  return Object.entries(lineCounts).flatMap(([file, n]) =>
    n > CODE_MAX_LINES ? [`${file} has ${n} lines (max ${CODE_MAX_LINES})`] : []);
}

describe('sizes', () => {
  it('docs stay small', () => {
    const docs = [...walk('docs', ['docs/archive']).filter((f) => f.endsWith('.md')), 'CLAUDE.md', 'README.md'];
    assertNone(docProblems(Object.fromEntries(docs.map((f) => [f, bytes(f)]))));
  });

  it('code files stay under 500 lines', () => {
    const code = [...walk('src'), ...walk('tools'), ...walk('tests'), ...walk('.claude/hooks'), 'vite.config.ts', 'index.html']
      .filter((f) => /\.(ts|js|mjs|css|html|json|sh)$/.test(f));
    assertNone(codeProblems(Object.fromEntries(code.map((f) => [f, read(f).replace(/\n$/, '').split('\n').length]))));
  });
});
