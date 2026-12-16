# Log (one entry per PR; read the tail only)

PRs 0 to 33 moved word for word to `archive/log-2026-12.md`.

## PR 34 / 0.3.34 (2026-12-15): Build 34, M3 step 5c: the window (closes M3's listed steps)
- What changed: new `sim/windows.ts` (`wallSidesOf`, `windowSides`, `windowWhy`): a window goes in a plain wall side
  of a finished piece on either floor. `Building.windows` (blueprint terms, so it moves and turns with the piece);
  `placeWindow` in `sim/build.ts` pays 2 stone into `paid`. `window` part in `data/blueprints.json`. Render: a
  `window` wall fill (sill, head, posts, orange frame, a 30 % pane that casts no shadow), the window part model for
  the gallery and card, the door ghost cut to pane size; the cutaway and ghost fades keep the pane's own opacity.
  Build mode: Window card, the wall sides of the tapped tile (valid first, then facing the camera; ⟳ / T steps
  through), new words. Tray: cards scroll sideways, each ≥ 60 px. Smoke: `smoke-windows.mjs`.
- Bug found while building it: with a 7th card the tray squeezed cards to ~46 px and broke words mid-word
  ("Shelte r", "Windo w"; "Ladde r" already broke at 6). Fixed by the scrolling row.
- Observed: tests 150 (+2 in `windows.test.ts`; both failed on the old sim). The sim-purity check flagged the
  string `'window'` (the part's id) as the browser global; it now ignores words inside strings. Smoke 177 (+9).
  Shot at 390 × 844: windows on both floors of a shelter with a room on top; crates show through the pane.
- Claude-led picks: D-089. Wording: card "Window", "Tap by a wall, then ✓ (⟳ picks the side)", "Tap next to a
  wall", "An opening: doors go there", "Already has a window", "Faces another room".

## PR 35 / 0.3.35 (2026-12-16): Design 35, M3 wrap-up, free build and M4 specs (no gameplay code)
- What changed: new `systems/free-build.md` (Build 36 free build mode, Build 37 Random base, saves per mode);
  `systems/survival.md` gets the M4 numbers (Q-008 settled, Proposed), the field, the meter strip and slices
  38–39; ROADMAP: M1–M3 steps archived word for word (`archive/roadmap-done.md`), M3 extras 6–7, M4 step 1 split
  in 1a/1b, the Audit 30 debt to pay first (build mode stopping a tap route, Audit 40). Owner answers logged
  D-090 to D-093; picks D-094 to D-096. Archived word for word: D-054, D-055, D-089, LOG PRs 32–33, CHANGELOG
  0.3.24 and older, PROGRESS asks PRs 27–29, Q-008.
- Observed: the M3 playtest asks (PRs 27–34) have no answers yet; they stay open. No new bugs. The sim's dev
  `freeBuild` already makes every placement free and finished, so Build 36 is mostly title, mode and HUD. Tests
  150 green (no new test: docs only); docs under their caps.
- Claude-led picks: free build reveals the whole map and keeps the test map and barriers; a "Free build" badge;
  costs read "Free"; Random base on a ring 8–16 m, earlier bases stay, key N, F on the title; meter strip top
  left with icons and letters, three later meters dimmed; beacon look a 2.2 m mast with a teal light; working
  names Beacon, ration, tap (names wait on the owner, Q-009).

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
