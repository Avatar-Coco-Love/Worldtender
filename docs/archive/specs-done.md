# Built slices' specs (word for word)

Spec sections of slices already built, moved here word for word when a system doc neared its 8 KB cap. Grep only.

## From `systems/survival.md` (moved in Build 48)

## § Build 38 (0.4.38), M4 step 1a: suit charge and the meter strip
- `src/sim/survival.ts` (pure, `sim` only): `Player.suit` (charge 0–100; older states read as full),
  `inField(t, world, p)`, `stepSurvival(t, world, dt)` called from `step` only when `survivalOn(t)`
  (`t.mode === 'story'`). Walk speed reads `speedFactor(p)` in `sim/walk.ts`.
- `src/data/survival.json`: the table above (all four rows, so later slices only read more of it), field radii,
  `lowAt: 25`, `slowEmpty: 0.6`, `slowLow: 0.85`.
- **Meter strip** (`src/ui/meters.ts`, Claude-led layout): top left under the safe area, four short bars stacked
  (each 34 × 6 px as built, D-099, to fit beside the pack strip on a 320 px phone; a code-drawn icon and a letter: bolt **S**, drop **W**, bowl **F**, cross **H**;
  never colour alone, D-025). Charge is live; water, food and health are drawn dimmed at full with a tap note
  "Comes in a later update" until their slices. Tap the strip (≥ 44 px area) to show numbers for 3 s.
  Low: the bar pulses and the note line reads "Suit charge low: head back to base". Empty: "Suit empty: moving slowly".
- Dev: Map tab "Fill meters" (sets all to 100, marks `devUsed`).
- Tests: drains outside, refills inside a powered base field, not an unpowered one; speed ×0.6 at 0; free world
  never drains; older state without `suit` reads full. Smoke: walk 20 m out, `untilSim` 30 s, charge < 100; walk
  back, refills; one shot at 390 × 844 and 320 × 568 (strip clear of the pack strip and the badge).


## From `systems/devtools.md` (moved in Build 53)
## Built (T3, PR 19)
`src/dev/tab-map.ts` (UI) and `map-draw.ts` (pure painting and the inspector's lines); the first dev sim command,
`setWaterLevel` (`src/sim/dev.ts`); the `chunkBorders` flag (`src/render/chunk-borders.ts`). Tabs read the game
through `ctx.game` and change it only with `send`. `view.lookAt`, `view.focus()`, `view.chunkInfo()`. To come:
revealed area (M2 step 5), nodes (M3), power and beacon range (M3–M4), buildings to relocate (M3).

