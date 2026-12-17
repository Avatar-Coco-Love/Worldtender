# Log (one entry per PR; read the tail only)

PRs 0 to 50 moved word for word to `archive/log-2026-12.md`.

## PR 51 / 0.4.51 (2026-12-17): Build 51, camera slice 1: follow behind me + view presets (D-119, D-121)
- What changed: `render/camera-follow.ts` (follow behind me, pure: averaged travel, delay, dead zone, pause after a
  turn by hand, the stick-frame rule `walkAzimuth`), `camera-presets.ts` (Overview, Close, Top-down; the stored
  settings object `wt.camera` `{ follow }`, every access in try/catch), `camera-control.ts` (zoom, spin, tilt,
  follow and presets in one headless object; `scene.ts` delegates). `camera-rig.ts`: `CAMERA.behind`,
  `CAMERA.presets`, `startMove`. Stick and WASD walk by `view.walkForward()`. `ui/view-controls.ts`: the needle is
  now the **View** button and opens a 2 × 2 card (presets + Follow me switch); keys 1, 2, 3, V; Home = Overview.
  Audit 50 findings 2 (stick), 3 (Reset leaves the zoom) and 4 done; 1 (a base hides the explorer) is in Debt.
- Observed: tests 255 (+13 in `camera-follow.test.ts`); the stick-frame test fails with the old walk frame (walk
  by the camera's own facing: the held walk turned with the view; proved once). New `smoke-follow.mjs` (17 checks:
  a walk to the side turns the view behind it, the card, Top-down, key 2, Overview with zoom, the switch kept over a
  reload, key V, the card on screen at 320×568 and 568×320). The first full smoke with follow on everywhere failed
  9 checks in smokes that read screen spots after a walk (the view had turned): `browser.mjs` now starts every page
  with follow off unless the page stored a choice; smoke-follow turns it on. Full smoke 339 green.
- Checked: pause/resume and a hidden page (follow acts only while the explorer moves; a resumed frame's 0.25 s cap
  is one small eased step); an older save (no `wt.camera`, `{}`, broken JSON: follow on); 320×568 and landscape
  (the card fits left of the column). Shot: `pr51.png` (390×844, card open).
- Claude-led picks (D-121): delay 0.6 s, average 0.5 s, steady 0.6, dead zone 12°, settle 1.5°, 1.2/s up to 75°/s,
  reduced motion 0.4/s up to 25°/s, pause 2.5 s of walking, stick follow within 60°; follow on by default, off in
  build mode and during a preset; presets Overview (= Reset, zoom 0), Close (zoom 1, behind the explorer), Top-down
  (85°, zoom 0.2, spin kept), 0.6 s ease, instant with reduced motion, a preset pauses follow like a hand turn; the
  card (2 × 2, 96 × 48 px buttons, beside the View button, closes on a pick, a tap elsewhere or Escape), labels
  Overview, Close, Top-down, Follow me; key hints hidden on touch screens; keys 1, 2, 3, V.

## PR 52 / 0.4.52 (2026-12-17): Build 52, owner report: walls and furniture are solid (D-122, D-123)
- What changed: the owner said the explorer clips through walls and walks through objects in a base. New
  `sim/solids.ts`: walls as drawn (`walls` in `blueprints.json`, read by the view too), door posts, furniture
  `solids` and storage `crates` per blueprint, per floor, indexed by tile; `syncSolids` runs with `syncBlocked` and
  each tick (crates come and go). `walk.ts` `stepFree`: the body (`bodyRadius` 0.4 m) is pushed out of solids in
  0.1 m pieces (slides along walls, round posts). `path.ts`: tile free points, `bodyStep` between tiles near solids,
  `lineWalkable` checks the body, a tap in a solid ends beside it. The view draws furniture and crates from the same
  data. The storage room's boxes and crates moved to its corners (B-046's fix kept its west opening walkable).
- Bugs: **B-045** the explorer was a point and walls had no thickness: the body (and, against a drawn wall's inset,
  the centre too) went into walls. **B-046** furniture, crates, the power drum and console were drawn only, never
  solid. **B-047** (found by the new 50-seed test) a step between two tiles of joined rooms on a slope counted the
  terrain rise under the flat floors: over 1.4 m it blocked the way (seed 11: a storage room cut off). Fixed: a
  step between two finished ground floors (`grid.blocked` = `INDOOR`) is flat. Beacon, tap and ladder were never
  walk-through (their tile is walled; entering the ladder tile climbs); the beacon and tap got solids anyway.
- Observed: tests 268 (+9 `solids.test.ts`, +4 `solids-render.test.ts`); with `walk.ts`, `path.ts`, `modules.ts`
  from main, 7 of the 9 sim tests fail (proved once). 50 Random base seeds: every room and ladder reached, the body
  never in a solid. New `smoke-solids.mjs` (5 checks, real stick touches): stops 0.4 m from the back wall's face,
  slides 0.5 m+ along it, stops at the crates; green at 390×844 and 320×568; paused, it stays put; after resume and
  after hidden/shown, still clear. Shot `pr52.png`. Full smoke 344/344.
- Claude-led picks: D-123 (0.4 m body; walls as drawn; push-out sliding; tile free points; ladder tile clear; the
  storage room's new corner layout: three boxes west, four crates north-east, two south-east). Not done: a route
  is not re-planned if crates appear on it mid-walk (rare: crates appear as you walk in).

## PR 53 / 0.4.53 (2026-12-17): Build 53, the base catalogue page (D-122 c, D-124)
- What changed: the owner said they don't know what can show up in a base or which assets the generations use.
  `npm run catalogue` (`tools/catalogue.mjs`) builds, draws each of the 9 pieces alone on `gallery.html?shot=<kind>`
  (`src/dev/catalogue-shot.ts`: the game's models, roof off, near walls faded, storage full of crates) and three
  real Random bases (fresh free world, taps 1–3, each alone, outside and from inside its shelter), and writes
  `catalogue-out/` (index.html, 9 PNGs, 6 JPEGs, about 0.6 MB). The text comes from `blueprints.json` and
  `prefabs.json` through `tools/catalogue-page.mjs` (pure); where a piece goes is one `PLACES` line per kind.
- Observed: tests 272 (+4 in `catalogue.test.ts`); with the tap's `PLACES` line removed, two fail (proved once).
  The page is 390 px wide at 390 (no side scroll), light and dark checked. Bases: tap 1 has 6 pieces, tap 2 7,
  tap 3 6, each with a room upstairs and a ladder. Full smoke here: 343 of 344; the one failure ("close view: no
  blue sky", rgb 180,172,161) fails the same on `origin/main` in this sandbox (checked), so it predates this PR; CI decides.
- Owner's answers (2026-12-17, recorded here, no code): **D-125** rooms start empty, themed rooms come with real
  objects, refills from objects, solar panels + a generator, Random base places a working kit; **Q-028** (the
  Shelter's fate) for Design 55; **D-126** our own version of every kind of system the genre has (feature map in 55). The page says "Changing soon: rooms start empty and you place objects (D-125)."
- Bugs: **B-048** the white coral props stay where a base is built and poke up through its floors (Random bases 1
  and 3 show one inside a room and a corridor). Not fixed here: a Debt line in `ROADMAP.md`.
- Claude-led picks (D-124): pictures at the game camera's angle (elevation 0.62 rad), 28° lens,
  360 × 270 at 2×, near walls 15 %, a clear background with a soft shadow; bases 390 × 290 (outside) and
  390 × 300 (inside) at 2×, JPEG 82, zoom 0.42, HUD hidden; card order as in `blueprints.json`; wording ("Goes",
  "Inside", "Keeps up to …"); chip row to jump; 16 px text; two columns from 700 px; the warm light / navy dark scheme.
