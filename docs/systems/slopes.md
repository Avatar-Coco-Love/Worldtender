# Building on slopes (owner batch, Design 45; Build 46 is slice 1)

The owner's ask (D-103, **Confirmed**): on a small slope the ground under a piece levels a little and a foundation
fills down so it looks built in; steeper, support legs appear under it on their own; the ghost shows that it needs
support, and that costs extra. The bands (D-110) and the cost (D-111) are **Confirmed** (the owner's answers to
Q-025 and Q-026, D-114); the rest is **Proposed** (slicing Shared, D-113; look, wording, code Claude-led, D-112, D-115).

## § Why (measured on the test map, Design 45)
Today a piece fits only if its corner heights differ by ≤ 1.2 m (`maxSpread`). Dry, open spots within 40 m of the
landing: a 3 × 3 room fits at **13 %** of them, a corridor at 25 %. Allowing legs up to a 4.8 m spread: rooms 52 %,
corridors 76 % (3.6 m: 36 % / 57 %; 6 m: 68 % / 84 %). Median spread under a room there: 4.7 m.

## § How slope is measured
- Unchanged measure: the **spread** = highest minus lowest tile-corner height under the footprint
  (`footprintHeights`, 2 m tiles; a room has 4 × 4 corners, a corridor 2 × 4). Players never see a number; they
  see the ghost.
- The floor stands at the **highest** corner (as now), so nothing already built moves.
- The **gap** at a corner = floor − that corner's height (0 on the high side, the spread at the lowest).

## § Three bands (numbers in `blueprints.json` → `slopes`, D-110)
| Spread | What happens | Ghost |
| --- | --- | --- |
| ≤ `fill` (1.2 m) | foundation fills down to the lowest corner (today's look) | teal, fits |
| ≤ `fill` + `legMax` (4.8 m) | a foundation slab `fill` deep under the floor; a leg under every **edge** corner whose gap > `fill`, from the slab's bottom to the ground | teal + the support sign |
| more | refused: "Too steep" (today's `steep`) | amber, as now |
Upper pieces (level 1) stand on the rooms below: no legs, no extra. A beacon (1 × 1) follows the same bands.

## § Cost (D-111)
- `legMetres` = sum over legs of (gap − `fill`). Extra = for each resource r in `legCost`:
  `ceil(legMetres × legCost[r])`, at least `minExtra` (1) when there is any leg. Tuning: `legCost: { "metal": 0.25 }`.
- Examples on an even slope: room at 4.8 m spread → 19.2 leg-m → **+5 metal**; room at 2.4 m → 5.6 leg-m →
  +2; corridor at 4.8 m → 12 leg-m → +3.
- Paid with the piece (`placeAt`), into `paid`, so a take-down refunds it. Free build: nothing (as all costs).
- Moving a piece re-measures: more support pays the difference, less gives it back; short → "short" note, no move.

## § The ghost and the sign (Claude-led, D-112)
- Legs and slab are drawn in the see-through ghost, live while it is dragged (D-109), so the player sees them grow
  and vanish as the ghost slides across a slope. No buzz (the buzz stays the snap's).
- Sign, in the reason pill's place over the ghost, teal: **"Needs support · +5 metal"** (the extra in amber bold);
  free build: "Needs support". The tray's card for the pick shows the base cost; the extra shows in the sign only.
  Short on the extra → the ✓ stays disabled and the sign's extra turns the "short" colour, like the tray's.
- Built: legs are metal posts (round, 0.16 m, a small foot pad), one merged mesh per building (draw calls).
  While building, they are part of the faded shell and scaffold.

## § Phone touch flow
Unchanged from D-104/D-109: pick a card, drag the ghost, twist to turn, ✓ to build. The only new thing is the
sign; nothing extra to tap. Keyboard and mouse the same. The sign fits a 320 px wide screen (≤ 26 characters).

## § Save impact
No saves exist yet (`SAVE_FORMAT` comes with M5.4). Slice 1 adds nothing to `Building` (legs are worked out from
the ground each time; the extra lives in `paid`). Slice 2 adds `floorY` per building and the ground cuts to the
state; M5.4's first save format carries them from the start, so no bump is needed now.

## § Slices
### Build 46 (0.4.46): bands, legs, cost, sign (one PR)
**Done in PR 46.** As built: `sim/slopes.ts` `supportFor`, `build.ts` `pieceSupport`; `render/support-legs.ts`;
`buildMode.legs()` and `checkFlat()` (older smokes look for level spots); `info().legs` / `ghostLegs`. The sign
names a resource by its label's first word ("+2 metal"). Measured on the test map, within 40 m of the landing:
rooms fit 14 % → 51 %, corridors 26 % → 76 %; a room's mean extra 2 metal. The plan as written:
- **Data:** `blueprints.json` gains `"slopes": { "fill": 1.2, "legMax": 3.6, "legCost": { "metal": 0.25 },
  "minExtra": 1 }`; the top-level `maxSpread` goes (its job is `slopes.fill`); `BuildConfig.slopes` typed.
- **Sim** (new `src/sim/slopes.ts`, pure, imports only sim): `supportFor(g, cfg, tx, tz, w, d)` →
  `{ floor, min, spread, fill, legs: { cx, cz, len }[], legMetres, extra, steep }`. `siteProblem` returns
  `steep` only when `spread > fill + legMax`. `placeAt` pays `cost + extra` (into `paid`); `missing()` takes an
  optional extra; `moveBuilding` pays or refunds the difference. Random base (`prefab.ts`) needs no change; its
  bases change with the wider rule (re-check the prefab test's expectations, not its seeds).
- **Render** (`building-view.ts`; `footprintPose` stays): the slab depth is `min(spread, fill) + 0.3`; legs from
  `supportFor` as one merged mesh, in the ghost too. `__wt.buildings.info()` gains `legs` (count, ghost and built).
- **Input/UI** (`build-input.ts`): `WHY`-style sign "Needs support · +N metal" when the site is fine and
  `extra` is not empty; `buildMode.debug().ghost` gains `extra` and `legs`.
- **Tests (fail on the old code first):** a hand-made grid: flat → no legs; spread 1.0 → fill only; even slope
  of 3.0 m → legs only on edge corners whose gap > 1.2 m, exact `legMetres`, extra `ceil`; 5.0 m → `steep`; `placeAt` at 3.0 m
  pays base + extra and a take-down refunds both; free build pays nothing; short on the extra → `short`, nothing
  placed; a move to a flatter spot refunds the difference. The old code refuses the 3.0 m site.
- **Smoke** (`tools/smoke-slopes.mjs`): free build off, pack filled by dev; find a spot near the explorer with a
  spread in (1.2, 4.8]; put the ghost there: no reason, `extra.metal > 0`, the sign shows "Needs support"; ✓;
  the building finishes with `legs > 0`; one shot at 390 × 844. Checks: draw calls under the cap, the sign on a
  320 × 568 screen, page hidden then shown.
- **Measure:** the share of room spots that fit within 40 m of the landing (expect about 13 % → 52 %).

### Slice 2 (after M4 step 2): level a little (D-113)
The high side is cut down by up to `cut` (0.5 m): floor = max − min(`cut`, spread / 2). Corners under the footprint
above the floor are lowered to it in the grid (`state.groundCuts`, so walking, flooding and saves see it); the
terrain chunks there rebuild. The piece stores `floorY`, so a later cut next door never moves it. Take-down leaves
the ground cut. Tests: a cut changes `cornerHeight`, path and flood use it, a neighbour's floor stays.

### Slice 3 (later): finish
Cross braces between tall neighbouring legs (> 1.5 m); legs rise first while building; a short step or ramp where
two joined pieces' floors differ by > 0.3 m; a novice bot that places rooms near the landing (share that fit, extra
paid per base). Each item playable alone.
