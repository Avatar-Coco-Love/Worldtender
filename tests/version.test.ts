// § version: VERSION matches the top CHANGELOG entry (TECH.md rules).
import { describe, it } from 'vitest';
import { assertNone, read } from './files';

export function versionProblems(version: string, changelog: string): string[] {
  const problems: string[] = [];
  if (!/^0\.\d+\.\d+$|^\d+\.\d+\.\d+$/.test(version)) problems.push(`VERSION "${version}" is not x.y.z`);
  const top = changelog.match(/^## (\S+)/m)?.[1];
  if (!top) problems.push('CHANGELOG.md has no "## x.y.z" entry');
  else if (top !== version) problems.push(`VERSION ${version} != top CHANGELOG entry ${top}`);
  return problems;
}

describe('version', () => {
  it('VERSION matches the top CHANGELOG.md entry', () => {
    assertNone(versionProblems(read('VERSION').trim(), read('docs/CHANGELOG.md')));
  });
});
