# Log (one entry per PR; read the tail only)

PRs 0 to 30 moved word for word to `archive/log-2026-12.md`.

## PR 31 / 0.3.31 (2026-12-15): Hotfix 31, the smoke Audit 30 was merged with red
- What changed: new `untilSim` in `tools/browser.mjs` waits for a state with a budget in game seconds (real-time
  ceiling 4 min); the walk, build and gather waits in `smoke-modules`, `smoke-storage`, `smoke-build` and
  `smoke-gather` use it. Two glow checks in `smoke-modules` that read the next frame once now poll. The smoke
  plays at low quality and switches to high just for the view checks (the dev-tools page stays low). New
  `tools/merge-pr.mjs` (`npm run merge-pr -- <n> [--check]`): merges only when every check run on the PR head
  finished with success, else stops with one line. D-084 moved word for word to the archive (DECISIONS.md cap).
- Bugs fixed: **B-026** the smoke's walk-in checks had a budget of 20–25 real seconds; on a slow CI runner (the
  failed run took 23 min, its rerun of the same commit 15 min) the game plays slower than real time and they timed
  out (6 failures: cutaway, stopping inside, storing the pack and the three after it). **B-027** Audit 30 was
  merged while that check was red. **B-028** the first CI run of this PR failed 12 (taps, build mode, ghosts:
  3 s waits) after 30 min: at high quality software WebGL drew ~0.5 s a frame even here (low: ~0.09 s), so input
  and every real-time wait starved; CI smoke time had grown 16 → 23 → 30 min.
- Observed: no sim cause. The B-025 memo keys every input of joints and power (id, kind, spot, turn, finished);
  the same commit passed the full smoke locally (149) and at 3× CPU throttle, and its CI rerun passed (149).
  Reproduced by holding the page to 1 frame a second (the game at a quarter speed): the old smoke failed 4 of 17
  in modules and storage ("did not cut away the link", "did not stop inside", as in CI; two glow reads); the new
  one passed 17 of 17. Node marks (PR 29) cost nothing measurable; high quality is the cost. Vite 8 keeps a
  lock per project: a second `vite preview` (a stale one included) refuses to start, so run one at a time.
  Tests 139, smoke 150 (+1: a fresh start is at high quality); the local smoke takes 3 min, was 8.
- Claude-led picks: D-086 (game-second budgets: walk-in 30 s, stop 10 s, build 40 s, gather 30 s; smoke at low
  quality except the view checks; merge through the script). Not done: branch protection on `main` (a repo setting only the owner can turn on; offered in the
  handoff).

## PR 32 / 0.3.32 (2026-12-15): Build 32, M3 step 5a: stack and switch
- What changed: `Building.level` (left out = ground, so older states read as ground) and `levels: 2` in
  `data/blueprints.json`. `sim/build.ts`: `supportOf`, `standingOn`, `siteProblem(..., level)` (upper: whole
  footprint on finished ground pieces of one link, else `noSupport`), locks (`onTop`) on move and take-down, no
  doors upstairs. `sim/modules.ts`: joints per floor, links through what a piece stands on (now memoised like
  joints), ground-only walls and doors, snapping per floor. `sim/storage.ts`: the explorer's piece is a ground one.
  Render: upper pieces on the wall tops, covered roofs hidden, lamps moved, ghost and tint at the upper height,
  dimming and the cutaway by floor; `groundPoint` / `toScreen` take a height. Build mode: floor switch (buttons,
  PageUp / PageDown), upper taps on a plane, locked pieces cannot lift, new words. Smoke: `smoke-floors.mjs`.
- Observed: tests 144 (+5 in `floors.test.ts`; all 5 failed on the old sim). Smoke 158 (+8). Tapping the tile the
  card already chose confirms at once (as on the ground), so the smoke taps first, then picks. Shot at 390 × 844:
  the storage room stands on the shelter, the rest of the base dims, the switch reads.
- Claude-led picks: D-087. Wording: "Upper" / "Ground", "Build mode · upper floor", "Upper floor: tap a finished
  room", "Needs a finished room under it", "Something stands on it", "Take the floor above down first", "Doors go
  on the ground floor". Slices renumbered: 5a Build 32, 5b Build 33, 5c Build 34 (PR 31 was a hotfix).

## PR 33 / 0.3.33 (2026-12-15): Build 33, M3 step 5b: the ladder
- What changed: `grid.upper` (floor and walls per tile, `LADDER` bit); `sim/path.ts` takes a floor in every
  query and A* searches both floors (`climbCost`); points upstairs carry `level: 1`. `Player.level` and
  `Player.climb`; `moveTo` takes `level`; key-walking onto a ladder climbs; no floor under you drops you down.
  `sim/build.ts`: ladder part (`placeLadder`, `ladderTarget`, 2 metal), `sim/modules.ts` writes the upper masks.
  Gathering and storage use the explorer's floor. Render: ladder model and hatch, `floorAt(x, z, level)`,
  `upperHit`, cutaway by floor, flat rings on floors, the camera rises upstairs. Build mode: Ladder card and ghost,
  opens on the explorer's floor. Smoke: `smoke-ladder.mjs`; tray check now 6 cards, each ≥ 44 px.
- Bug found while building it: a tap on the upper room picked a resource node hidden behind the building (node
  picking is by screen distance) and walked off to gather; the upper floor now wins.
- Observed: tests 148 (+4 in `ladder.test.ts`; all 4 failed on the old sim). Smoke 168 (+10). The climb takes
  10 ticks. Shot at 390 × 844: the explorer stands upstairs, roof and front walls faded, the ladder's top shows.
  The hatch is dark and small beside the crates: a playtest ask.
- Claude-led picks: D-088. Wording: card "Ladder", "Tap inside a room with a room above, then ✓", "Tap inside a
  finished room", "Needs a finished room above", "Already has a ladder".
