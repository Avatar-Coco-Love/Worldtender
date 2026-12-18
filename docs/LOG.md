# Log (one entry per PR; read the tail only)

PRs 0 to 51 moved word for word to `archive/log-2026-12.md`.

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

## PR 54 / 0.4.54 (2026-12-18): Build 54, camera slice 2: settings panel + auto-zoom indoors (D-119, D-127)
- What changed: `render/camera-settings.ts` (the stored `wt.camera` object moved here from `camera-presets.ts` and
  grew: follow speed, turn speed, invert sideways / up-down drag, zoom in indoors; `cleanCameraSettings` gives an
  older or broken save the defaults; `handFeel`). `camera-indoor.ts` (pure: waits, zoom in, give back, hands off).
  `camera-control.ts` runs both (`setSettings`, `indoor`); `camera-follow.ts` takes a speed; `camera-input.ts` a
  `feel()` for drags, keys and the fling. `ui/camera-panel.ts` (the sheet); the View card gets a full-width
  Settings button; key C. `main.ts` tells the camera `indoors` from the sim's `inBase`.
- Observed: tests 283 (+11 in `camera-settings.test.ts`; they need the new modules, so fail on the old code). New
  `smoke-camera-panel.mjs` (panel on screen at 390×844, 320×568, 568×320, 11 buttons ≥ 44 px, choices kept over a
  reload, key C, an older save, walking into a room zooms to 0.6 and walking out gives 0.25 back); smoke-follow's
  card now has 5 buttons. `browser.mjs` starts smokes with indoor zoom off too (as follow). Full smoke 359 of
  360; the one failure ("close view: no blue sky") predates this PR in this sandbox (LOG PR 53); CI decides.
- Checked: an older save (`{"follow":false}`); reduced motion (a cut); build mode (no indoor zoom); pause and a
  hidden page (the waits count frame time only). Shots: `pr54.png` (panel), an indoor view at zoom 0.6 (the room
  and explorer fill the lower middle, the cutaway shows the floor).
- Claude-led picks (D-127): the panel's rows, order and wording; Slow 0.5× / Normal / Fast 1.75×; invert for drags
  and the fling only; key C; indoor zoom 0.6, waits 0.3 s in / 0.4 s out, never zooms out, on by default; the
  sheet at the bottom centre like Walk options, scrolling inside itself on a phone on its side.
