# Log (one entry per PR; read the tail only)

PRs 0 to 47 moved word for word to `archive/log-2026-12.md`.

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

## PR 50 / 0.4.50 (2026-12-17): Audit 50, touch targets and camera (D-120)
- Sweeps by hand (no subagent tool in this run), verified with Playwright probes at 390×844, 320×568 and 844×390:
  bugs, performance, mobile/touch UX, camera, code health, docs vs code over PRs 41–49.
- **B-042** (the owner's "too easy to tap somewhere unintended"): Build 49's 44 px snap is ~5 m of ground zoomed
  out (~9 px a metre). Inside a shelter with a ladder, 27 of 41 taps on its floor (all 1.4 m or more from the
  ladder) climbed it at the overview, 24 of 40 at zoom 0.5; a metal node 4 m outside the wall took 4 more (the
  plain node pick, 30 px). Fix: the snap and the node pick cover at most 1.2 m of ground where the tap lands
  (`touch.json` `maxMetres`, D-120). After: 9 climbs (taps on the drawn ladder), 31 walk in the room.
- **B-043**: inside, a tap on the floor by the far wall fell through to the ground beyond it and walked out (3 of
  41). Fix: inside, the tap meets the room's floor plane first (`main.ts` `tapPoint`).
- **B-044**: at 320×568 with a base near, the pack strip (196 px: its max width left out its padding) ran 9 px over
  the meter strip, and its base line never wrapped (the space sat inside a no-wrap span). Fixed in `pack-hud.ts`.
- **Check (B-041, a rule broken in PR 49 and hand-guarded in several smokes):** `tapMap` in `tools/browser.mjs`
  taps the map only where the map is the top element, else fails the check naming the button; every smoke map tap
  uses it, and `repo-rules.test.ts` fails on a direct `touchscreen.tap` (10 files failed it on the old tools).
- Camera: no jitter or reset bug found. Logged for Build 51 in `systems/controls-ui.md` § Camera: a base between
  the camera and the explorer hides it outside (shot `audit50-camera-hidden-390.png`), the stick under a following
  camera would walk in circles, Reset leaves the zoom. Touch debt: 5 items in `ROADMAP.md` Debt.
- Measured: `nearbyAction` (every frame) 0.04 ms with a 22-piece random base. Code files ≤ 500 lines (largest 479).
- Observed: tests 242 (+1 B-042 unit test, failed on the old code; +1 repo rule). `smoke-ladder` +2 checks (both
  failed on the old game: they climbed); its 30 px door tap is now 1 m (30 px is 1.7 m at zoom 0.4).
  `smoke-survival` +2 (failed on the old pack strip). Full smoke 322 green. Docs: D-114, LOG PRs 46–47 archived.
- Claude-led picks: D-120 (1.2 m, nodes too, floor plane first, `tapMap` and its rule); the 156 px pack margin.
