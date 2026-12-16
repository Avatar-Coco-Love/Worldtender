# Log (one entry per PR; read the tail only)

PRs 0 to 41 moved word for word to `archive/log-2026-12.md`.

## PR 42 / 0.4.42 (2026-12-16): Build 42, owner batch: full camera rotation (D-102, D-107)
- What changed: `input/camera-gesture.ts` one finger: `halfOf`, `oneFingerTurns`, `DragTracker` (locks past
  `tapMaxPx`, no jump; smoothed sideways speed), `flingStep`. `camera-input.ts`: a one-finger drag turns
  (0.6°/px) and tilts (0.25°/px), a fling after a quick release (off with reduced motion; Reset, Home, a new touch
  or the title stop it); a drag only starts with one finger down; right-drag spins and tilts, Shift only tilts.
  `camera-rig.ts`: tilt 15°–85°, `elevationFor` scales the tilt around each zoom's own angle (the close view tilts
  too, never below its default). `build-input.ts` `grabs(x, y)`: a drag on a building or the ghost stays build
  mode's. Docs: `map.md` step 3, `controls-ui.md` camera. D-101, D-106 to the archive (DECISIONS cap); PR 39 log too.
- Observed: tests 195 (+9 in `camera-drag.test.ts`, +1 in `camera.test.ts` for the range; on the old code 8 failed:
  range, close-view tilt, the drag turns, the fling). Smoke 251 green (+9: a one-finger drag of 370 px turns ~215°
  and tilts, sends no walk, drag up reaches 15°; plain right-drag tilts, Shift does not spin); also green at 6× CPU
  throttling (camera smoke alone, plus a tap that walks after it). At 15° in the overview the far hills fade into the
  haze at the top: no sky, the ground lift keeps clearance. No new bugs found.
- Claude-led picks: D-107 (left half turns until Build 43, free both-axis drag, speeds 0.6 and 0.25°/px, drag down
  = steeper as the two-finger drag, fling decay 5/s capped 720°/s, R/F 40°/s, mouse tilt 0.25°/px, close view never
  below its own low angle). Screenshot of the low tilt: `smoke-low-tilt.png` (smoke shot folder).

## PR 43 / 0.4.43 (2026-12-16): Build 43, owner batch: left-half walk stick + walk options (D-102, D-108)
- What changed: `input/stick.ts` (pure): `StickTracker` (a tap within 12 px, then the knob offset, held on a 56 px
  rim), `stickDirection` (screen-up = camera facing, the WASD turn), `turnedEnough` (resend past 2°), the four
  `WALK_OPTIONS` stored in `wt.walk` (try/catch). `input/stick-input.ts` wires it (touch and pen only, the first
  finger only; a second finger before walking cancels it; one stop on lift, cancel, hidden page or build mode).
  `camera-gesture.ts` `leftTurns: false`, `oneFingerTurns` takes the stick's half. `camera-input.ts` never turns
  with a finger the stick owns and lets go of one that walks (the other thumb then turns; its lift no longer ends
  the other finger's turn). `walk-input.ts` `tapWalks` ("Stick only"). `ui/stick-view.ts` (ring + knob),
  `ui/walk-options.ts` (Walk button above +, a sheet of four radio choices, arrows and Escape). `__wt.walk`.
  `controls-ui.md` touch rules. D-107, LOG 40–41 and CHANGELOG 0.3.28–0.3.34 archived word for word (size caps).
- Observed: tests 206 (+11 in `stick.test.ts`; `camera-drag.test.ts` reworded; on the old camera input the
  walk-and-turn test failed, on the old `leftTurns` the left-half test did). Smoke +12 (`smoke-stick.mjs`: a held
  left drag walks 1.5 m forward with no turn, the stick is drawn, lifting stops, a quick left tap walks, the sheet
  stores a pick); smoke 263 locally; the two-finger twist across the middle and the right-half drag stay green.
- B-033 (smoke only, not the game): the left-tap check failed twice in CI. Reproduced at 6× CPU throttle from
  CI's spot: (1) CDP sends the lift only after the press is handled, so the "tap" lasted 430–1,190 ms in the
  events' own stamps, over the 350 ms limit (real touches carry hardware times); (2) the guessed spot was behind a
  cliff, so the route's best end was where the explorer stood (D-106 as designed). Fix: press and lift stamped
  60 ms apart; the tap spot and the stick's push way are probed with real routes; the check asserts the tap's
  decision (`__wt.lastTap`, new) and its route. 2 of 2 green at 6× from that spot. `page.touchscreen.tap` in the
  walk check has the same timing weakness (green so far); a later Audit may stamp it too.
- Claude-led picks: D-108 (floating stick, full speed, 12 px dead zone = the tap limit, 56 px reach, 2° resend,
  touch only, first finger only, the four options and their wording, the Walk button above + with a stick icon,
  no stick in build mode). Screenshot: `smoke-stick.png` (smoke shot folder).

## PR 44 / 0.4.44 (2026-12-16): Build 44, owner batch: drag, magnet snap and twist placing (D-104, D-109)
- What changed: `input/place-gesture.ts` (pure): `TwistSteps` (a quarter turn per `twistDeg` of twist, no jitter
  at the threshold), `rotLooks` / `rotStep` (which `rot` change looks clockwise on screen from any camera),
  `onGhost`. `build-input.ts`: a one-finger drag that starts on the ghost slides it past `liftPx` (grab offset
  kept, the existing one-tile snap pulls it in, a short buzz on a new snap); a lifted building keeps its grab
  offset too; a second finger while one holds the ghost or a building tracks the two-finger gesture and turns the
  piece on a twist (`twisting()`); ⟳ and T turn clockwise on screen, Shift+T back. `camera-input.ts` skips a
  twist build mode holds; a pinch or tilt stays the camera's. `blueprints.json` `twistDeg: 40`. Docs:
  `controls-ui.md` Placing; D-108 to the archive (DECISIONS cap); the Audit 40 ask to `archive/progress-asks.md`.
- Observed: tests 212 (+6 in `place-gesture.test.ts`), smoke 273 green. New smoke `smoke-place.mjs` (11 checks: the ghost dragged 8 tiles to an opening snaps
  with one joint and the camera still; lifting does not build; a 50° twist turns it one quarter turn clockwise
  on screen without spinning the camera; a pinch with a finger on the ghost zooms; Shift+T turns back). On the old
  code 6 of the 11 failed. The checks read `__wt.buildMode.debug()`, never event timing (B-033). No new bugs found.
- Claude-led picks: D-109 (slide keeps the grab point, release never builds, one-tile magnet kept, 40° per quarter
  turn, twist only with a finger on the piece, ⟳/T clockwise on screen, Shift+T back, a 12 ms buzz, part ghosts
  grabbed within a tile, hint "Drag it, twist or ⟳ to turn, ✓ to build"). Screenshot: `smoke-place.png`.

## PR 45 / 0.4.45 (2026-12-16): Design 45, owner batch: building on slopes spec + playtest of 41–44 (D-103)
- What changed: no game code. New `systems/slopes.md`: three bands by the corner spread (≤ 1.2 m fill, ≤ 4.8 m a
  slab and legs, more "Too steep"), leg cost 0.25 metal per metre (min 1, refunded on take-down, free in free
  build), the teal "Needs support · +N metal" sign, no save change now; slices 46 (bands, legs, cost, sign), 2
  (level a little) and 3 (finish). D-110 to D-113; Q-025 (how steep), Q-026 (what support costs). D-104, D-105,
  D-109 to the archive (DECISIONS cap). ROADMAP 46 = the slice list.
- Observed: measured on the test map, dry open spots within 40 m of the landing: a room fits at 13 % today, 52 %
  with 4.8 m (36 % at 3.6 m, 68 % at 6 m); median spread under a room 4.7 m. Playtest at 390 × 844 (walk, place,
  camera, stick shots; reusing the smoke steps in another order): walking ahead and the stick behave; the snapped
  corridor and its glow read well.
- B-034: with the camera tilted straight down, hill shadows read as black pits (ground hard to read).
- B-035: on a slope the explorer's ring is drawn as a tall oval (looks like a capsule) while the stick walks.
- B-036: run after a walk, `smoke-place`'s spot search found a corridor spot free (`buildMode.check`), but the
  ghost tapped there said "Something is in the way" (a plant node under it); the later steps then failed in
  cascade. The CI order stays green. Also: the reason does not say what is in the way. All three: ROADMAP Debt.
- Claude-led picks: D-112 (legs and slab drawn live in the ghost, teal sign with the extra in amber, tray keeps
  the base cost, merged leg mesh, round 0.16 m posts); D-113 slicing; mock-up kept out of the repo.
