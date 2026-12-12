// § bump: `npm run bump -- 0.1.11` writes VERSION, package.json and package-lock.json together.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const v = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(v ?? '')) {
  console.error('usage: npm run bump -- x.y.z');
  process.exit(1);
}
writeFileSync('VERSION', `${v}\n`);
execFileSync('npm', ['version', v, '--no-git-tag-version', '--allow-same-version'], { stdio: 'ignore' });
console.log(`version ${v}: VERSION, package.json, package-lock.json (add the CHANGELOG entry by hand)`);
