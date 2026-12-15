// § merge-pr: `npm run merge-pr -- <pr> [--check]` merges a PR only when every check run on its head commit has
// finished with conclusion "success" (B-027: Audit 30 was merged while its smoke was red). `--check` only reports.
// Any failure, a pending run, no runs at all or a gh error stops with exit code 1 and one line saying why.
import { execFileSync } from 'node:child_process';

const REPO = 'repos/Avatar-Coco-Love/Worldtender';
const [pr, flag] = process.argv.slice(2);
const stop = (line) => { console.error(`merge-pr: ${line}`); process.exit(1); };
if (!/^\d+$/.test(pr ?? '')) stop('usage: npm run merge-pr -- <pr number> [--check]');
const gh = (...args) => {
  try { return JSON.parse(execFileSync('gh', ['api', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) || 'null'); }
  catch (e) { return stop(`gh api ${args[0]} failed: ${String(e.stderr ?? e.message).trim().split('\n')[0]}`); }
};

const head = gh(`${REPO}/pulls/${pr}`);
if (head.state !== 'open') stop(`PR ${pr} is ${head.merged ? 'merged' : head.state}`);
const sha = head.head.sha;
const runs = gh(`${REPO}/commits/${sha}/check-runs?per_page=100`).check_runs ?? [];
if (!runs.length) stop(`no check runs on ${sha.slice(0, 7)} yet`);
const bad = runs.filter((r) => r.status !== 'completed' || r.conclusion !== 'success');
if (bad.length) stop(`not green on ${sha.slice(0, 7)}: ${bad.map((r) => `${r.name} ${r.conclusion ?? r.status}`).join(', ')}`);
console.log(`merge-pr: PR ${pr} at ${sha.slice(0, 7)}: ${runs.length} check run(s), all success`);
if (flag === '--check') process.exit(0);
const out = gh('-X', 'PUT', `${REPO}/pulls/${pr}/merge`, '-f', 'merge_method=merge', '-f', `sha=${sha}`);
if (!out?.merged) stop(`merge refused: ${out?.message ?? 'no answer'}`);
console.log(`merge-pr: merged PR ${pr}`);
