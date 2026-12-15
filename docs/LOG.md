# Log (one entry per PR; read the tail only)

PRs 0 to 31 moved word for word to `archive/log-2026-12.md`.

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
