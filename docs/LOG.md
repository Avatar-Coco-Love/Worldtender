# Log (one entry per PR; read the tail only)

PRs 0 to 45 moved word for word to `archive/log-2026-12.md`.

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

## PR 48 / 0.4.48 (2026-12-17): Build 48, M4 step 2b: the tap and the ration (D-117)
- What changed: spec § Build 48 in `systems/survival.md` (§ Build 38 moved word for word to `archive/specs-done.md`).
  `blueprints.json`: `tap` (1 × 1, metal 3 + stone 2, `tap: 3`). `sim/build.ts` `standsAlone` (beacon or tap: no
  power, not a base, no walls, ground only) replaces the beacon-only checks. `sim/survival.ts`: `tapAt`, water
  refills at 5/s by a tap; `makeRation` (in the shelter, fibre 3, notes full/short); a ration is eaten at food ≤ 25
  (+30). `gather.ts` `PACK_ONLY`: storage leaves rations in the pack. `render`: `tapModel`. `ui/ration-button.ts`
  (key M). D-116 and LOG PR 44 to the archive (caps).
- Observed: tests 233 (+8 in `tap-ration.test.ts`; 7 fail on the old code, the free-world refusal passes on it
  trivially). New smoke `smoke-tap.mjs` (16 checks; shot `smoke-tap.png`). Full smoke 306/308: the build and free
  smokes still counted 8 tray cards; now 9, `smoke-free.mjs` alone green. Free build: meters never move, the
  button never shows, the sim refuses `makeRation`. No save yet (M5): no `SAVE_FORMAT` change. No new bugs.
- Claude-led picks: D-117 (tap anywhere, 3 m, no power, its cost; ration 3 fibre, made in the shelter, eaten at
  the low line, kept from storage); the tap's look; the Ration button's place, size, glyph and key M; notes
  "Made a ration" / "Ate a ration". Shared question queued: Q-027 (where a tap may stand).

## PR 49 / 0.4.49 (2026-12-17): Build 49, owner ask: forgiving taps and the action button (D-118, D-119)
- What changed: the owner said the ladder and the base are hard to tap. `input/tap-targets.ts` (pure): snap radius
  (44 CSS px finger, 22 mouse; `data/touch.json`), nearest target, ray-box entry, `tapInside`. `input/tap-resolve.ts`
  builds the targets (ladder from inside, doorways on the ground floor, nodes via `pickHit`) and the base's boxes.
  `sim/actions.ts` `nearbyAction` (Climb, Climb down, Enter, Exit within 2.6 m) and `doorways`; `ui/action-button.ts`
  (bottom centre, 52 px high, key Enter). `sim/path.ts` `wallBetween` (B-039 fix). Health from hazards → PR 52.
- Bugs: **B-039** D-106's tap slack reached through walls: a tap within 0.75 m inside a room's wall, from outside
  that wall, ended the walk outside it (the outside tile is "near" and the walk round to the door costs more).
  **B-040** (the main cause of "hard to get in"): a tap ray met only the terrain, so a tap on a base's wall or roof
  went to the ground behind the base (13 m behind in the close view): the explorer walked round the back.
- Observed: tests 240 (+7 in `tap-targets.test.ts`); the B-039 test fails on the old `path.ts` (proved once).
  `smoke-ladder.mjs` +6 checks (Enter button, Exit by the Enter key, a tap 30 px off the doorway, a wall tap goes
  in); the wall tap failed before the fix (old ray). Button at 320 px: 151 px wide between Build (68) and the view
  controls (260). Full smoke 317/318: B-041 `smoke-windows` picked its spot without checking the door's
  front tile was on screen clear of the buttons; with the explorer now left elsewhere by the ladder smoke that tile
  fell under the view controls (x 340) and the tap missed. It now checks it (and waits with `steadyScreen`).
- Claude-led picks: 44 / 22 px radius; ladder only snaps from inside; 2.6 m reach; wording Climb, Climb down,
  Enter, Exit; bottom centre, arrow and door glyphs, key Enter (not when a button or field has focus); a snapped
  ladder or door walks even with "Stick only"; taps inside a base land where they look (cutaway).
