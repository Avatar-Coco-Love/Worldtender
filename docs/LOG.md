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
