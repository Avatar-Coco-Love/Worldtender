// § catalogue page (Build 53, D-124): pure. Turns data/blueprints.json and data/prefabs.json into the base catalogue's
// plain-words lines and its one self-contained HTML page (tools/catalogue.mjs draws the pictures and writes it).
// Tested in tests/catalogue.test.ts: every blueprint gets a card, so a new piece cannot be left out silently.
// Working names stay working names (Q-009): every name comes from a blueprint's `label`.

/** Where each kind can go and how it joins: the one thing the data does not say in a field (sim/build.ts, sim/windows.ts,
 * sim/modules.ts hold the rules). A new blueprint without a line here fails the catalogue test. */
export const PLACES = {
  shelter: 'Stands on the ground or on top of a finished ground room of the same base. Joins other pieces at any of its openings.',
  storage: 'Stands on the ground or on top of a finished ground room of the same base. Joins other pieces at any of its openings.',
  power: 'Stands on the ground or on top of a finished ground room of the same base. Joins other pieces at any of its openings.',
  corridor: 'Stands on the ground or upstairs; snaps its ends to a room\'s openings to link rooms into one base.',
  door: 'A part, not a piece: goes in a free opening of a finished piece (one not joined to another piece).',
  ladder: 'A part: goes on a tile of a finished ground room that has a finished room on top. Joins the two floors.',
  window: 'A part: goes in a plain wall side of a finished piece, on either floor (not an opening, not facing another piece).',
  beacon: 'Stands alone on the ground only. Has no walls to join, holds no room up, takes no window or ladder.',
  tap: 'Stands alone on the ground only. Has no walls to join and holds no room up.',
};

/** What each object does (data/objects.json `does`), in plain words (Build 56). */
const DOES = {
  water: (r) => `Refills your water while you stand within ${r}${'\u00a0'}m of it. Needs no power.`,
  food: (r) => `Refills your food while you stand within ${r}${'\u00a0'}m of it, and the Ration is made here. Needs no power.`,
  rest: () => 'Where you rest: health will refill here once health is in the game.',
  light: () => 'Lights the room while its base has power.',
};

/** One object (Build 56) in plain words: what it does, size, cost, where it goes. */
export function objectFacts(kind, def, data) {
  const [w, d] = def.cells, c = data.cell;
  const does = [DOES[def.does]?.(data.reach) ?? 'No job of its own yet.'];
  if (def.draw) does.push(`Will use ${def.draw} power.`);
  return { kind, label: def.label ?? kind, does, cost: costText(def.cost),
    size: `${w}${NB}×${NB}${d} cells (${w * c}${NB}×${NB}${d * c}${NB}m, ${def.h ?? 1}${NB}m tall)`,
    place: 'Inside a finished Room, on its floor grid, a quarter turn at a time. Keeps the doorways and the ladder clear and leaves a way round it. Solid: you walk around it. Taking it down gives back what it cost.' };
}

/** What a `look` in `solids` is, in plain words. */
const LOOKS = { box: 'a stack of boxes', drum: 'a round drum', console: 'a console (orange)' };
/** A no-break space: a number stays on the line with its unit. */
const NB = '\u00a0';
const SIDE = { s: 'front', e: 'right', n: 'back', w: 'left' };

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const costText = (cost) => Object.entries(cost ?? {}).map(([k, n]) => `${n} ${k}`).join(', ') || 'free';

/** One piece in plain words: what it does, size, cost, what is inside, where it goes. */
export function pieceFacts(kind, bp, data) {
  const tile = data.tile ?? 2, [w, d] = bp.size;
  const does = [];
  if (bp.room) does.push('An empty room: objects go on its floor (see Objects). It refills nothing on its own.');
  if (bp.holds) does.push(`Keeps up to ${bp.holds} units of materials.`);
  if (bp.makesPower) does.push(`Makes ${bp.output ?? 0} power for its whole base and reaches other buildings within ${data.powerReach} m.`);
  if (bp.field) does.push(`Gives a suit-charge field ${bp.field} m around it. Needs no power.`);
  if (bp.tap) does.push(`Refills your water within ${bp.tap} m of it. Needs no power.`);
  if (bp.draw) does.push(`Uses ${bp.draw} power.`);
  if (kind === 'corridor') does.push('Links rooms so they share one base (and its power).');
  if (kind === 'door') does.push('Closes an opening with a doorway the explorer walks through.');
  if (kind === 'ladder') does.push('Climbs between the ground room and the room on top.');
  if (kind === 'window') does.push('A see-through pane in a wall: looks only for now (still a wall for walking).');
  if (!does.length) does.push('No job of its own yet.');

  const inside = [];
  for (const s of bp.solids ?? []) {
    if (!s.look) continue;
    const size = s.r !== undefined ? `${(s.r * 2).toFixed(1)}${NB}m across` : `${s.w}${NB}×${NB}${s.d}${NB}m`;
    inside.push(`${LOOKS[s.look] ?? s.look}, ${size}${s.h ? `, ${s.h}${NB}m tall` : ''}`);
  }
  if (bp.crates) inside.push(`${plural(bp.crates.at.length, 'crate')} on the floor, shown as it fills (one per ${Math.round(bp.holds / bp.crates.at.length)} units held)`);
  const solidNote = (bp.solids ?? []).some((s) => !s.look) ? 'Its base is solid: you walk around it.' : '';
  const openings = (bp.openings ?? []).map((o, i) => `${SIDE[o.side] ?? o.side}${(bp.doors ?? []).includes(i) ? ' (with a door)' : ''}`);
  return {
    kind, label: bp.label ?? kind,
    does,
    size: bp.part ? 'Fits one tile' : `${w}${NB}×${NB}${d} ${w * d === 1 ? 'tile' : 'tiles'} (${w * tile}${NB}×${NB}${d * tile}${NB}m)`,
    cost: costText(bp.cost),
    inside: inside.length ? inside : [bp.part ? 'A part: nothing inside.' : 'Empty floor: nothing to bump into but the walls.'],
    solidNote,
    openings: openings.length ? `Openings: ${openings.join(', ')}.` : '',
    place: PLACES[kind] ?? '',
  };
}

const range = ([a, b], one, many) => (a === b ? plural(a, one, many) : `${a} to ${b} ${many ?? `${one}s`}`);

/** The Random base recipe (data/prefabs.json) in plain words, one line each. */
export function recipeLines(p, labels) {
  const L = (k) => (labels[k] ?? k).toLowerCase();
  return [
    `Only in a free-build world: the Random base button (or the N key) builds one whole base near you, free.`,
    `It starts with a ${L(p.shelter)} centred ${p.ring[0]} to ${p.ring[1]} m from you (up to ${p.tries} spots tried; the first that fits a whole base wins).`,
    `Rooms: a ${L(p.power)} and ${range(p.storageRooms, L(p.storage))}. ${range(p.corridors, L(p.corridor))} lead out from the ${L(p.shelter)}, each with a room at its far end (the ${L(p.power)} first); rooms left over join the base directly.`,
    `Upstairs: a ${p.upperTypes.map(L).join(' or ')} on top of a ${p.upperOn.map(L).join(' or ')}, with a ladder up.`,
    `Then ${range(p.windows, 'window')} and ${range(p.extraDoors, 'extra door')} in free walls and openings.`,
    `A base has at least ${p.minPieces} pieces. Every piece follows the same rules as your own building, and the same world gives the same bases in the same order.`,
  ];
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const STYLE = `:root{color-scheme:light dark;--bg:#f4efe6;--card:#fffaf2;--ink:#1d2b3a;--soft:#5b6673;--line:#e2d8c8;--tag:#c8642c}
@media (prefers-color-scheme:dark){:root{--bg:#141d27;--card:#1d2b3a;--ink:#f3ead8;--soft:#b5bcc4;--line:#2c3e52;--tag:#f0975c}}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--ink)}
body{font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-text-size-adjust:100%}
main{max-width:760px;margin:0 auto;padding:max(14px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(24px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
h1{font-size:24px;margin:4px 0 4px}h2{font-size:20px;margin:28px 0 10px}h3{font-size:19px;margin:0}
p,li,dd,dt{font-size:16px}.lead{color:var(--soft);margin:0 0 10px}.soon{margin:0 0 14px;padding:10px 14px;border-radius:12px;border:1px solid var(--tag)}
nav{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px}nav a{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:22px;background:var(--card);border:1px solid var(--line);color:var(--ink);text-decoration:none;font-size:15px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;margin:0 0 14px;overflow:hidden}
.card img{display:block;width:100%;height:auto;aspect-ratio:4/3;background:linear-gradient(#0000 60%,#8881)}
.body{padding:12px 14px 14px}.kind{color:var(--soft);font-size:15px;margin-left:6px;font-weight:400}
.does{margin:6px 0 10px}dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:6px 12px}
dt{color:var(--tag);font-weight:600}dd{margin:0}ul{margin:0;padding-left:20px}
.base img{aspect-ratio:auto}figcaption{padding:10px 14px 12px;font-size:15px;color:var(--soft)}
footer{margin:28px 0 0;color:var(--soft);font-size:15px}
@media (min-width:700px){.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.grid .card{margin:0}}`;

/** The whole page. `pieces`: pieceFacts per kind with `img`; `bases`: { img, caption }; `recipe`: lines. */
/** @param {{ pieces: any[]; bases: any[]; recipe: string[]; version: string; date: string; objects?: any[] }} page */
export function catalogueHtml({ pieces, bases, recipe, version, date, objects = [] }) {
  const card = (p) => `<article class="card" id="${esc(p.kind)}">
<img src="${esc(p.img)}" alt="${esc(p.label)}, seen from above at an angle${p.inside.length ? ', roof off' : ''}" width="720" height="540" loading="lazy">
<div class="body"><h3>${esc(p.label)}<span class="kind">${esc(p.kind)}</span></h3>
<p class="does">${p.does.map(esc).join(' ')}</p>
<dl><dt>Size</dt><dd>${esc(p.size)}</dd><dt>Cost</dt><dd>${esc(p.cost)}</dd>
<dt>Inside</dt><dd><ul>${p.inside.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>${p.solidNote ? esc(p.solidNote) : ''}</dd>
<dt>Goes</dt><dd>${esc(p.place)}${p.openings ? ` ${esc(p.openings)}` : ''}</dd></dl></div></article>`;
  const objCard = (o) => `<article class="card" id="obj-${esc(o.kind)}">
<img src="${esc(o.img)}" alt="${esc(o.label)}, seen from above at an angle" width="720" height="540" loading="lazy">
<div class="body"><h3>${esc(o.label)}<span class="kind">${esc(o.kind)}</span></h3>
<p class="does">${o.does.map(esc).join(' ')}</p>
<dl><dt>Size</dt><dd>${esc(o.size)}</dd><dt>Cost</dt><dd>${esc(o.cost)}</dd><dt>Goes</dt><dd>${esc(o.place)}</dd></dl></div></article>`;
  const base = (b) => `<figure class="card base"><img src="${esc(b.img)}" alt="${esc(b.caption)}" loading="lazy"><figcaption>${esc(b.caption)}</figcaption></figure>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Worldtender base catalogue</title>
<meta name="claude:search" content="Base catalogue for Worldtender, an early-development survival and terraforming game: every building piece with a picture, what it does, its size, cost, what is inside and where it can go, plus the Random base recipe.">
<style>${STYLE}</style></head>
<body><main>
<h1>Base catalogue</h1>
<p class="lead">Every piece a base can hold today, drawn by the game's own code. Names are working names. Pictures: a 3/4 view with the roof off and the near walls faded, as when you stand inside.</p>
<p class="soon"><strong>New:</strong> rooms start empty and you place objects in them (D-128). More objects and themed rooms come next.</p>
<nav>${pieces.map((p) => `<a href="#${esc(p.kind)}">${esc(p.label)}</a>`).join('')}${objects.map((o) => `<a href="#obj-${esc(o.kind)}">${esc(o.label)}</a>`).join('')}<a href="#random">Random base</a></nav>
<h2>Pieces (${pieces.length})</h2>
<div class="grid">${pieces.map(card).join('\n')}</div>
<h2 id="objects">Objects inside a room (${objects.length})</h2>
<div class="grid">${objects.map(objCard).join('\n')}</div>
<h2 id="random">What Random base builds</h2>
<ul>${recipe.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
<h2>Real Random bases</h2>
<div class="grid">${bases.map(base).join('\n')}</div>
<footer>Worldtender ${esc(version)} · generated ${esc(date)} by <code>npm run catalogue</code> from blueprints.json, objects.json and prefabs.json.</footer>
</main></body></html>
`;
}

/** Objects (data/objects.json kinds) the page leaves out: no card with its label. Empty = complete (Build 56). */
export function missingObjects(kinds, html) {
  return Object.entries(kinds).filter(([k, o]) => !html.includes(`<article class="card" id="obj-${esc(k)}">`) || !html.includes(`<h3>${esc(o.label ?? k)}<`)).map(([k]) => k);
}

/** Blueprints the page leaves out: no card (`id="<kind>"` with its label) or no PLACES line. Empty = complete.
 * tools/catalogue.mjs refuses to finish otherwise, and tests/catalogue.test.ts checks it. */
export function missingPieces(blueprints, html) {
  return Object.entries(blueprints).filter(([k, bp]) => !PLACES[k]
    || !html.includes(`<article class="card" id="${esc(k)}">`) || !html.includes(`<h3>${esc(bp.label ?? k)}<`)).map(([k]) => k);
}
