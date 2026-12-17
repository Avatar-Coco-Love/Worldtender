# Log (one entry per PR; read the tail only)

PRs 0 to 44 moved word for word to `archive/log-2026-12.md`.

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
