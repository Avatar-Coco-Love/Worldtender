# Log (one entry per PR; read the tail only)

PRs 0 to 38 moved word for word to `archive/log-2026-12.md`.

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

## PR 40 / 0.4.40 (2026-12-16): Audit 40 (sweeps over PRs 35–39; the build mode stop paid)
- What changed: opening build mode stops only a held walk key (D-101): `walk-input.ts` lets go of held keys itself
  when it turns inactive (one stop; their key-up sends nothing), `build-input.ts` sends no stop. A held B or N acts
  once (`e.repeat`). Smoke: `steadyScreen` in `tools/browser.mjs`; the walk tap waits for a settled camera on
  clear ground (B-030); new checks: a tap route goes on in build mode, held N and B. LOG 36–38, D-100, the paid
  debt and two old asks archived word for word. `survival.md` lost a stale "until Build 36" line.
- Sweeps (by hand: no subagent tool in this run): bugs, performance, phone UX, code health, docs vs code over PRs
  35–39. Verified and fixed: the build mode stop (also a key-up after build mode cancelled the walk to a just-placed
  site), held N built a base per key repeat, held B flickered build mode. Measured: fields 0.05 ms at 64 pieces.
  Logged under Debt: an L-shaped base's ring is generous, `lastBeacon` outlives a take-down, the low note reads two
  boxes a frame, rings in a free world. Code files ≤ 500 lines (largest 483).
- B-030 (walk-tap flake, PR 38): the smoke read the tap point while the camera still eased after the zoom (a slow
  CI frame can be 0.25 s of game time), so the tap landed elsewhere; a tap on a node would gather instead. Fixed in
  the smoke; the failure line now prints the goal and any gather errand.
- Observed: tests 175 (+2 in `walk-input.test.ts`; the key-up one failed on the old code). Smoke 242 (+4); the three
  new behaviour checks failed on the old code (build, held N, held B). Full smoke 7.5 min locally.
- Claude-led picks: D-101.

## PR 41 / 0.4.41 (2026-12-16): Build 41, owner batch 41–46 starts: pathfinding + 2× speed (D-102 to D-106)
- What changed: `sim/path.ts` `findPath` walks a straight line whenever `lineWalkable` says so (no slope detour);
  `searchTiles` scores where to end as walk + `stopShort` × distance to the tapped point: a tile within `tapSlack`
  of it ends the walk when that beats the tapped tile, an unreachable tap ends at the best-scoring tile; the end
  point is the tile's spot nearest the tap. Smoothing jumps to the farthest of 24 points in sight; a first point
  not in sight from the walker starts at its own tile centre. `goBuild` passes a huge `stopShort` (sites are
  still walked to however far round). Speed: `speedBoost: 2` in `movement.json`, `walkSpeedOf`, dev command
  `setWalkBoost` (`Player.boost`, 0.5–5×), a Walk speed slider in the Map tab. ROADMAP: the batch plan.
- B-031 (owner: "tap in front and they turn round and go off in a random direction"): tiles are 2 m and a rise
  over 1.4 m per tile blocks, so a tap a hand's width past the edge of a steep step snapped to the tile on top; A*
  then walked back round to the way up (on the test map, walking west, a tap 0.1 m into a ledge tile went 1 m back
  east first). Second cause: an unreachable tap ended on the tile nearest by straight line, the far bank of a
  pond, however long the walk. Third: greedy smoothing kept tile-centre corners on lines that walked straight.
- Observed: sampled 1,500 mid-walk taps ahead (2–14 m) on the test map: first leg backwards 44 → 21, routes over
  1.5× the straight distance 98 → 46, metres walked −9 %. The 21 left are real cliffs (the way down is behind);
  a Design note for 45. Tests 185 (+8 in `path-quality.test.ts`, +2 in `node-pick.test.ts`; 4 failed on the old code: the ledge, the cliff,
  the pond, the straight line; the mid-walk and speed ones guard). `walk.test.ts` uses the boosted speed.
  Smoke 242 green. Faster walking left the explorer on steep ground before the modules check ("no free strip"):
  it now walks back to spawn and looks again; the walk-tap check tries 10 spots, not 5. The speed readout has
  its own class (the map smoke's water locator matched two).
- B-032 (CI: "no clear ground to tap", twice; reproduced locally with 6× CPU throttling): after the faster W walk
  the camera stood 2–3 m from a fibre node off to its side, inside its near plane. `nodeView.pick` projected it
  with a drawn size of thousands of pixels, so every tap on screen picked it: in play a tap ahead would send the
  explorer off to gather a node behind the camera, likely part of the owner's report. Fix: only a node whose
  middle is on screen can be tapped. `node-pick.test.ts` (+2; the first failed on the old code, 48 taps caught).
  The smoke's failure line now lists, per spot tried, the ground-hit distance and any node picked.
- Then CI failed the walk-tap smoke three ways, all the 2× speed against old timings: a slow frame (up to 0.25 s of
  game time) let the short walk finish between two polls, so `target` read null and the arrival check had nothing
  to compare; and the freeze check allowed 1 m a frame, which 6 m/s × 0.25 s (1.5 m) passes legitimately. Fixed in
  the smoke, keeping 2× speed on: a per-frame recorder in the page keeps the first destination seen; the jump limit
  is walk speed × 0.25 s × 1.35, read from `__wt.move` (new on the debug handle); a replayed 1.5 s freeze is still
  6× over it. Locally even 10× CPU throttling did not reproduce these three (the walk check passes old and new).
- Claude-led picks: D-106 (`stopShort` 4, `tapSlack` 0.75 m, look-ahead 24); slider 0.5–5× in 0.25 steps under
  the water slider, per player, not kept over a reload.
