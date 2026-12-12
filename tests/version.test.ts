// § version: VERSION matches the top CHANGELOG entry, package.json and package-lock.json (TECH.md rules).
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

export function packageProblems(version: string, pkg: string, lock: string): string[] {
  const problems: string[] = [];
  const p = JSON.parse(pkg).version;
  const l = JSON.parse(lock).packages?.['']?.version;
  if (p !== version) problems.push(`package.json version ${p} != VERSION ${version}`);
  if (l !== version) problems.push(`package-lock.json version ${l} != VERSION ${version} (run npm install)`);
  return problems;
}

describe('version', () => {
  it('VERSION matches the top CHANGELOG.md entry', () => {
    assertNone(versionProblems(read('VERSION').trim(), read('docs/CHANGELOG.md')));
  });

  it('package.json and package-lock.json carry VERSION', () => {
    assertNone(packageProblems(read('VERSION').trim(), read('package.json'), read('package-lock.json')));
  });
});
