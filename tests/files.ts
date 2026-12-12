// § files: small helpers the repo-check tests share.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export const ROOT = join(import.meta.dirname, '..');

/** Every file under `dir` (repo-relative paths, forward slashes), skipping any folder in `skip`. */
export function walk(dir: string, skip: string[] = []): string[] {
  const out: string[] = [];
  for (const name of readdirSync(join(ROOT, dir))) {
    const rel = `${dir}/${name}`;
    if (skip.includes(rel)) continue;
    if (statSync(join(ROOT, rel)).isDirectory()) out.push(...walk(rel, skip));
    else out.push(rel);
  }
  return out;
}

export const read = (rel: string): string => readFileSync(join(ROOT, rel), 'utf8');
export const bytes = (rel: string): number => statSync(join(ROOT, rel)).size;
export const rel = (abs: string): string => relative(ROOT, abs);

/** Throws one line per problem, so the reporter prints one line per failure. */
export function assertNone(problems: string[]): void {
  if (problems.length) throw new Error(problems.join('\n'));
}
