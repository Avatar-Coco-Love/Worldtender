# Log (one entry per PR; read the tail only)

PRs 0 to 43 moved word for word to `archive/log-2026-12.md`.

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

## PR 46 / 0.4.46 (2026-12-16): Build 46, owner batch: building on slopes, slice 1 (D-110, D-111, D-114, D-115)
- Inbox: the owner's note `2026-12-16-slope-answers.md` (on branch `claude/hopeful-albattani-10fgf1`, not merged)
  is processed here: Q-025 → 4.8 m, Q-026 → metal per metre of leg (D-114; D-110 and D-111 Confirmed); both
  questions to `archive/questions-answered.md`. That branch can be deleted (added to the PROGRESS ask).
- What changed: new `sim/slopes.ts` (`supportFor`: spread, fill, edge-corner legs, leg metres, extra, steep);
  `blueprints.json` `slopes` replaces `maxSpread`; `build.ts` `pieceSupport`, `placeAt` pays base + extra,
  `missing()` takes an extra, a move pays or refunds the difference (at most what was paid). Render: new
  `render/support-legs.ts` (one merged leg mesh), the slab depth `min(spread, fill) + 0.3`, slab and legs in the
  ghost; `faded`, `scaffoldGeometry`, `hatchTexture` moved word for word to `render/ghost-parts.ts` (500-line cap).
  `build-input.ts`: the teal "Needs support · +N metal" sign, `debug().ghost.legs/extra`, `legs()`, `checkFlat()`.
  Docs: D-102, D-103, D-112, D-113 to the archive (DECISIONS cap); the owner-batch ROADMAP section to
  `archive/roadmap-done.md`; LOG PRs 42–43 to the archive; ROADMAP M4 step 2 split into 2a (Build 47) and 2b (48).
- Observed: tests 218 (+6 in `slopes.test.ts`; all 6 fail on the old code). Measured on the test map within 40 m
  of the landing: rooms fit 14 % → 51 %, corridors 26 % → 76 %; mean extra for a room 2 metal. The nearest
  fitting spots now often need legs, so `build.test`, `beacon.test` and ten older smokes look for level spots
  (`checkFlat`); before that fix the full smoke had 4 failures (exact refunds, the ladder's spot, the stick's
  open way, one tap timeout). New smoke `smoke-slopes.mjs` (15 checks; shot `smoke-slopes.png`). The built legs
  cost exactly one draw call. Full smoke 288 green (unit 218 green, build green).
- B-037: in one full smoke run the slopes page closed mid-check (it runs last, after ~10 min of pages); the rerun
  and the file alone were green. Watch it; if it comes back, give the slopes check its own browser.
- B-038: CI went red on PR 47: the novice bot test (many seeds, ~2 s locally on main and branch alike, not
  slower with slopes) passed its 5 s limit on a slow runner. Now 20 s for that test.
- Claude-led picks: D-115 (leg look, beacon legs, sign wording from the label's first word, colours, lifted
  piece shows only the added extra, refunds capped at what was paid, `checkFlat` for older smokes).

## PR 47 / 0.4.47 (2026-12-17): Build 47, M4 step 2a: water and food meters go live (D-116)
- What changed: spec § Build 47 in `systems/survival.md`. `sim/survival.ts`: `Player.water`, `Player.food` (older
  states read full), `habitatAt` (inside a finished piece with blueprint `habitat`, on its floor), drain 0.14 / 0.08
  a second everywhere, refill 5/s at the habitat; `slowFor` takes the slowest meter (low water/food ×0.85, any empty
  ×0.6). `blueprints.json`: shelter `habitat: true`. `ui/meters.ts`: W and F live, one note (worst first), the tap
  shows all three. Dev: Fill meters fills all three; new `lowMeters` command and "Low meters" button (all at 20).
  D-110, D-111, D-115 moved word for word to `archive/decisions-2026-12.md` (DECISIONS cap).
- Observed: tests 225 (+7 in `water-food.test.ts`; all 7 fail on the old code). Smoke `smoke-survival.mjs` +5
  checks (low water note and W pulse, ×0.85 walk, the shelter refills water and food, the pulse clears); single
  file 22/22, full smoke 292 green. Free build: the free world already never drains (`survivalOn`); the dev free-build cheat in a
  story leaves meters running, as the suit. No save exists yet (M5), so no `SAVE_FORMAT` change. No new bugs.
- Claude-led picks: D-116 (habitat = inside a finished shelter, no power; slowest meter wins; one note, worst first;
  wording "Water low: back to the shelter" / "Out of water: moving slowly", same for food; Low meters at 20).
  Screenshot: `smoke-water-low.png` (390 × 844, water low).

