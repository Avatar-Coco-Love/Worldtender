# Log (one entry per PR; read the tail only)

PRs 0 to 35 moved word for word to `archive/log-2026-12.md`.

## PR 36 / 0.3.36 (2026-12-16): Build 36, free build mode (`systems/free-build.md` § Build 36)
- What changed: new `sim/mode.ts` (`startFree`, `survivalOn`); `GameState.mode` ('story' by default); `startFree`
  is accepted only at tick 0 before the world runs, sets `freeBuild`, reveals the map for every player and does not
  set `devUsed`. `setFreeBuild` off is refused in a free world. Title: Start and Free build stacked, both 200 px
  wide, `onStart(mode)`, key F. New `ui/mode-badge.ts`; the tray's cost line reads "Free"; the dev Map tab's Free
  build button follows the world (on and disabled in a free one). Smoke: `tools/smoke-free.mjs` (own page).
- Observed: tests 154 (+4 in `free-build.test.ts`; all 4 failed on the old `state.ts`/`dev.ts`). Free smoke 15
  checks green: title fits 320 × 568, F starts free, badge clear of the pack strip, an empty pack builds a shelter
  (through the UI), a corridor and an upper room all finished, hidden-then-shown page keeps the free world.
  Shots at 390 × 844: the title and free build mode. No new bugs.
- Claude-led picks: D-097 (module, title look, key F, badge look and place, "Free" only in a free world).

## PR 37 / 0.3.37 (2026-12-16): Build 37, the Random base button (`systems/free-build.md` § Build 37)
- What changed: new `sim/prefab.ts` (`randomBase`, `prefabSeed`) and `data/prefabs.json` (the recipe);
  `GameState.prefabs` counts taps; command `randomBase` (refused unless the world is free); `Player.placed`; notes
  'prefab' and 'noRoom'. Every piece goes through `applyBuild` (the player's rules); a try is undone unless it ends as
  one link apart from older bases. New `ui/random-base.ts` (button above Build, key N, hidden in build mode and in
  the story); the pack strip shows "Random base: n pieces" / "No room here: try open ground" for 3 s. Smoke:
  `tools/smoke-random.mjs` (own page).
- Observed: at the spawn on the test map flat ground is scarce (slopes over 1.2 m); 24 random centres found no room
  for 6 of 50 seeds, so every ring tile is tried now (≤ 12 ms a tap). Tests 158 (+4 in `prefab.test.ts`; all 4
  failed on the old sim): 50 seeds all legal, one link, every kind, a way in. Smoke 207 (+15). A second tap at the
  spawn is legal but often partial (the open ground is taken). A screenshot in software WebGL takes ~4 s.
- B-029 (found by CI on the first push, fixed here): the 3 s note ran on the wall clock, so in CI's slow frames it
  was gone before the smoke saw it. It now counts game time (sim seconds; at most 0.25 s a frame).
- Claude-led picks: D-098 (centres, which base wins, upstairs room and ladder corner, button look, 3 s note).

## PR 38 / 0.4.38 (2026-12-16): Build 38, M4 step 1a: suit charge and the meter strip (`systems/survival.md` § Build 38)
- What changed: new `sim/survival.ts` (`inField`, `stepSurvival`, `suitOf`, `fillMeters`) and `data/survival.json`
  (all four rows, field radii, `lowAt`, slow-downs); `Player.suit` (missing reads full) and `Player.slow`;
  `speedFactor(p)` in `sim/walk.ts`; `step` drains before walking, story world only. Dev command `fillMeters`
  (Map tab "Fill meters", marks dev used). New `ui/meters.ts` (strip top left, note line under it, hidden in a free
  world). Smoke: `tools/smoke-survival.mjs` (own pages, game-time waits).
- Observed: tests 166 (+8 in `survival.test.ts`; the suite fails on the old code, which has no `sim/survival.ts`).
  Smoke 225 (+18 survival checks, game-time waits). At 320 × 568 the low note first overlapped a pack strip with
  items; it now drops below the pack strip. B-030: the first local smoke run failed the walk-tap check (the tap
  set a far target) and 5 checks that follow it; main and two reruns were green: a flake, watched, no fix.
- Claude-led picks: D-099 (34 px bars to clear the pack strip at 320 px, strip as one button, note line under it,
  orange ring pulse, the field counts a dark piece of a powered link, VERSION 0.4.38 as M4 starts).

## PR 39 / 0.4.39 (2026-12-16): Build 39, M4 step 1b: the beacon (`systems/survival.md` § Build 39)
- What changed: `beacon` in `data/blueprints.json` (1 × 1, metal 3 + fibre 2, `field: 10`, no draw, no openings);
  `Blueprint.field`. `sim/survival.ts`: `fieldPieces`, `beaconAt`, `fieldRings`; `inField` adds beacon fields (no
  power); `stepSurvival` keeps `Player.lastBeacon`. A beacon takes no power and no cable (`sim/power.ts`), is not a
  base (`baseNear`), holds no upper piece (`supportOf`), takes no window or ladder, and goes on the ground floor
  only (new site reason `groundOnly`, "Goes on the ground floor"). `field.beacon` left `data/survival.json` (one
  source: the blueprint). Render: `beaconModel` (mast, cell, fins, caged teal light), drawn without a power lamp;
  new `render/field-view.ts` (ground-draped rings, the shared light's pulse); `__wt.fields`. Smoke: `smoke-beacon.mjs`.
- Observed: tests 173 (+7 in `beacon.test.ts`, all 7 failed on the old code; `build.test.ts` and
  `survival.test.ts` updated). Smoke 238 green (+13 in `smoke-beacon.mjs`); the tray and Free checks count 8 cards. In the first shot the ring was
  missing: the explorer walked back out through the field, which refilled the charge above 25, so the ring hid
  (as designed); the smoke now sets the low charge after the walk. Hills hide parts of a ring (it follows the
  ground, depth-tested); fine for a faint cue. A real build of a beacon (walk + 4 s) took over 30 s of game time in
  the unit test from 6 m out on the test map's slopes: the walk, not the build.
- Claude-led picks: D-100.
