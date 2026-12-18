// § feature map page (Design 55, D-126, D-129): pure. Turns the table in docs/FEATURES.md into one self-contained
// HTML page where the owner ticks Keep / Change / Skip per row on the phone (tools/feature-map.mjs writes it).
// Tested in tests/feature-map.test.ts: every row of the table gets a card, so none is left out silently.

export const STATUSES = ['built', 'planned', 'new', 'skip'];
const STATUS_WORDS = { built: 'In the game', planned: 'Planned', new: 'New idea', skip: 'Recommend skip' };
const COUNT_WORDS = { built: 'in the game', planned: 'planned', new: 'new', skip: 'to skip' };

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** The rows of the feature table: `| F-01 | kind | version | status | when |`. */
export function parseFeatures(md) {
  return md.split('\n').filter((l) => /^\|\s*F-\d{2}\s*\|/.test(l)).map((l) => {
    const [id, kind, version, status, when] = l.split('|').slice(1, -1).map((c) => c.trim());
    return { id, kind, version, status, when };
  });
}

/** Rows that break the table's rules (unknown status, a repeated id, an empty cell). */
export function featureProblems(rows) {
  const seen = new Set();
  return rows.flatMap((r) => {
    const out = [];
    if (!STATUSES.includes(r.status)) out.push(`${r.id}: status "${r.status}" is not one of ${STATUSES.join(', ')}`);
    if (seen.has(r.id)) out.push(`${r.id}: repeated`);
    if (!r.kind || !r.version || !r.when) out.push(`${r.id}: an empty cell`);
    seen.add(r.id);
    return out;
  });
}

/** The ids a page shows (for the test: none left out). */
export const idsOnPage = (html) => [...html.matchAll(/data-id="(F-\d{2})"/g)].map((m) => m[1]);

/** One self-contained page: no fetch, no outside file. Picks are kept on the device and copied as one short text. */
export function featureMapHtml({ rows, version, date }) {
  const counts = STATUSES.map((s) => `${rows.filter((r) => r.status === s).length} ${COUNT_WORDS[s]}`).join(' · ');
  const cards = rows.map((r) => `<li class="card" data-id="${esc(r.id)}">
<div class="top"><span class="id">${esc(r.id)}</span><span class="tag ${esc(r.status)}">${esc(STATUS_WORDS[r.status] ?? r.status)}</span></div>
<h2>${esc(r.kind)}</h2><p>${esc(r.version)}</p><p class="when">When: ${esc(r.when)}</p>
<div class="picks" role="group" aria-label="Your pick for ${esc(r.id)}"><button data-pick="keep">Keep</button><button data-pick="change">Change</button><button data-pick="skip">Skip</button></div>
</li>`).join('\n');
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Worldtender feature map</title>
<style>
:root { color-scheme: light dark; --bg: #f6f1e8; --fg: #1d2430; --card: #fffdf8; --line: #ddd3c2; --amber: #c9731c; --muted: #5d6675; }
@media (prefers-color-scheme: dark) { :root { --bg: #111826; --fg: #e9edf3; --card: #1a2335; --line: #2c3850; --amber: #f0a04b; --muted: #a8b2c2; } }
* { box-sizing: border-box; } body { margin: 0; background: var(--bg); color: var(--fg); font: 16px/1.45 system-ui, sans-serif; }
main { max-width: 760px; margin: 0 auto; padding: 16px; } h1 { font-size: 22px; margin: 4px 0; } .lead { color: var(--muted); margin: 4px 0 12px; }
ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; } @media (min-width: 700px) { ul { grid-template-columns: 1fr 1fr; } }
.card { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 12px; }
.top { display: flex; justify-content: space-between; align-items: center; } .id { color: var(--muted); font-size: 14px; }
.tag { font-size: 13px; padding: 2px 8px; border-radius: 99px; border: 1px solid currentColor; }
.tag.built { color: #2f7d4a; } .tag.planned { color: #2d6aa8; } .tag.new { color: var(--amber); } .tag.skip { color: #9a4a4a; }
h2 { font-size: 17px; margin: 6px 0 2px; } p { margin: 2px 0; } .when { color: var(--muted); font-size: 14px; }
.picks { display: flex; gap: 6px; margin-top: 8px; } .picks button, .copy { flex: 1; min-height: 44px; font: inherit; border-radius: 10px;
  border: 1px solid var(--line); background: transparent; color: var(--fg); }
.picks button[aria-pressed="true"] { background: var(--amber); border-color: var(--amber); color: #1d1408; font-weight: 600; }
.bar { position: sticky; bottom: 0; background: var(--bg); padding: 10px 0; } .copy { width: 100%; background: var(--amber); color: #1d1408; font-weight: 600; border: 0; }
.note { color: var(--muted); font-size: 14px; min-height: 20px; }
</style></head><body><main>
<h1>Feature map</h1>
<p class="lead">Every kind of system the genre has, as Worldtender's own version. Tick each: <b>Keep</b>, <b>Change</b> or <b>Skip</b>. ${esc(counts)}.</p>
<ul>
${cards}
</ul>
<div class="bar"><button class="copy">Copy my picks</button><p class="note" aria-live="polite"></p></div>
<p class="lead">Version ${esc(version)} · ${esc(date)}</p>
</main>
<script>
const KEY = 'wt.featureMap';
let picks = {};
try { picks = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { picks = {}; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(picks)); } catch (e) { /* private mode: picks last this visit */ } };
const show = () => document.querySelectorAll('.card').forEach((c) => c.querySelectorAll('[data-pick]').forEach((b) =>
  b.setAttribute('aria-pressed', String(picks[c.dataset.id] === b.dataset.pick))));
document.querySelectorAll('.card').forEach((c) => c.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
  picks[c.dataset.id] = picks[c.dataset.id] === b.dataset.pick ? undefined : b.dataset.pick; save(); show();
})));
document.querySelector('.copy').addEventListener('click', async () => {
  const text = 'Feature map picks: ' + (Object.entries(picks).filter(([, v]) => v).map(([k, v]) => k + ' ' + v).join(', ') || 'none yet');
  const note = document.querySelector('.note');
  try { await navigator.clipboard.writeText(text); note.textContent = 'Copied. Paste it in the chat.'; } catch (e) { note.textContent = text; }
});
show();
</script></body></html>
`;
}
