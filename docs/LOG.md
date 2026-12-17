# Log (one entry per PR; read the tail only)

PRs 0 to 48 moved word for word to `archive/log-2026-12.md`.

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

## PR 51 / 0.4.51 (2026-12-17): Build 51, camera slice 1: follow behind me + view presets (D-119, D-121)
- What changed: `render/camera-follow.ts` (follow behind me, pure: averaged travel, delay, dead zone, pause after a
  turn by hand, the stick-frame rule `walkAzimuth`), `camera-presets.ts` (Overview, Close, Top-down; the stored
  settings object `wt.camera` `{ follow }`, every access in try/catch), `camera-control.ts` (zoom, spin, tilt,
  follow and presets in one headless object; `scene.ts` delegates). `camera-rig.ts`: `CAMERA.behind`,
  `CAMERA.presets`, `startMove`. Stick and WASD walk by `view.walkForward()`. `ui/view-controls.ts`: the needle is
  now the **View** button and opens a 2 × 2 card (presets + Follow me switch); keys 1, 2, 3, V; Home = Overview.
  Audit 50 findings 2 (stick), 3 (Reset leaves the zoom) and 4 done; 1 (a base hides the explorer) is in Debt.
- Observed: tests 255 (+13 in `camera-follow.test.ts`); the stick-frame test fails with the old walk frame (walk
  by the camera's own facing: the held walk turned with the view; proved once). New `smoke-follow.mjs` (17 checks:
  a walk to the side turns the view behind it, the card, Top-down, key 2, Overview with zoom, the switch kept over a
  reload, key V, the card on screen at 320×568 and 568×320). The first full smoke with follow on everywhere failed
  9 checks in smokes that read screen spots after a walk (the view had turned): `browser.mjs` now starts every page
  with follow off unless the page stored a choice; smoke-follow turns it on. Full smoke 339 green.
- Checked: pause/resume and a hidden page (follow acts only while the explorer moves; a resumed frame's 0.25 s cap
  is one small eased step); an older save (no `wt.camera`, `{}`, broken JSON: follow on); 320×568 and landscape
  (the card fits left of the column). Shot: `pr51.png` (390×844, card open).
- Claude-led picks (D-121): delay 0.6 s, average 0.5 s, steady 0.6, dead zone 12°, settle 1.5°, 1.2/s up to 75°/s,
  reduced motion 0.4/s up to 25°/s, pause 2.5 s of walking, stick follow within 60°; follow on by default, off in
  build mode and during a preset; presets Overview (= Reset, zoom 0), Close (zoom 1, behind the explorer), Top-down
  (85°, zoom 0.2, spin kept), 0.6 s ease, instant with reduced motion, a preset pauses follow like a hand turn; the
  card (2 × 2, 96 × 48 px buttons, beside the View button, closes on a pick, a tap elsewhere or Escape), labels
  Overview, Close, Top-down, Follow me; key hints hidden on touch screens; keys 1, 2, 3, V.
