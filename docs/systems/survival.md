# Survival

Light pressure that never punishes a short session. All four meters show on the HUD, kept **separate** (D-016).
Numbers: a recommended set below (Q-008 settled as Proposed, D-095); tuning lives in `src/data/survival.json`.
In a free build world (`free-build.md`) survival is off: nothing drains and the meter strip is hidden.

## Suit charge (Confirmed)
- Drains while you are away from base beacons; refills at beacons and charging pads.
- Drains faster in dust storms (Scenario 1) and other harsh weather.
- At zero the suit slows you and warns you (drone line + HUD pulse). It never kills you outright.
- Upgrades: a bigger suit battery, filters (slower drain in storms). Crafted at the workshop.

## Food and water (Confirmed: separate meters, D-016)
- Two simple meters, refilled by base production: water from spring taps, pumps and stored water; food from
  growing and, later, tended creatures and fish.
- Rain squalls refill water.
- Running low slows you; it never ends a session abruptly.
- The habitat room is a safe zone that refills supplies.
- Proposed: eating and drinking are automatic when you're at the habitat or carrying rations; no menu juggling.

## Health (Confirmed)
- Hostile weather, events and creatures reduce it.
- At zero you **wake at the last beacon**, with part of your pack left where you fell, marked on the map to recover.
- Proposed: recovering the dropped pack is a small, safe errand (it never despawns).

## Time
- The world is **fully paused** while the app is closed (D-014). No meter drains, nothing happens while away.
- Proposed: on return, a one-line re-anchor from the drone ("Water's rising at the Salt Flats; your pump is offline").

## Numbers (Proposed, D-095; balance Shared, tune in data)
All meters run 0–100 and start full. Rates are per sim second; nothing moves while the sim is paused or the
page is hidden (D-014). Aim: a 10-minute session never ends in trouble; a careless trip far out is slowed, not ended.
| Meter | Drains | Refills | Low (≤ 25) | Empty |
| --- | --- | --- | --- | --- |
| Suit charge | 0.3/s outside a field (≈ 5.5 min away) | 4/s inside a field (≈ 25 s to full) | HUD pulse, drone line | walk ×0.6 |
| Water | 0.14/s (≈ 12 min) | 5/s at the habitat or a tap; a squall +2/s | walk ×0.85 | walk ×0.6 |
| Food | 0.08/s (≈ 20 min) | 5/s at the habitat; a ration +30 | walk ×0.85 | walk ×0.6 |
| Health | only from hazards (M6) | 1/s at the habitat, 0.2/s elsewhere | HUD pulse | wake at last beacon |
Slow-downs do not stack below ×0.6. Storms double suit drain (M6); a filter halves that again (M4.5).

## The field (Proposed, D-096)
- **Base field:** within **8 m** of any finished piece of a **powered** link (power from `sim/power.ts`). No power,
  no field: a base still needs its power unit.
- **Beacon field:** within **10 m** of a finished Beacon (below). A beacon has its own cell: no power needed.
- Distance: from the explorer to the nearest footprint edge (`distToFootprint`), any floor.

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

## § Build 39 (0.4.39), M4 step 1b: the beacon (built in PR 39, D-100)
- **Beacon** in `blueprints.json`: a building (not a part), `size [1, 1]`, cost metal 3 + fibre 2, built in 4 s
  like the rest, `field: 10`, no `draw`, no openings, may stand alone anywhere a 1 × 1 site is valid. Ground floor.
- Look (Claude-led): a 2.2 m mast with a soft teal light on top that pulses slowly; in build mode and while charge
  is low, its field shows as a faint ring on the ground (base fields too, as one ring per link).
- The last beacon you stood in is kept (`Player.lastBeacon`) for M4 step 3's waking.
- Tests: field from a lone beacon; an unfinished beacon gives none; take-down refunds. Smoke: build a beacon 20 m
  out, stand in it, charge refills.
- As built (D-100): the radius lives on the blueprint only; a beacon takes no power or cable, is not a base, holds
  nothing up, takes no window or ladder; a link's ring is its bounding box grown by 8 m (`render/field-view.ts`).

## § Build 47 (0.4.47), M4 step 2a: water and food go live (D-116)
- `Player.water`, `Player.food` (0–100; older states read as full). Both drain everywhere at the table's rates and
  refill at 5/s at the **habitat**: standing inside a finished piece whose blueprint has `habitat: true` (the
  shelter for now), on its floor. No power needed. No tap, squall or ration yet (Build 48).
- Walk factor: the lowest of each meter's own (water/food ≤ 25: ×0.85; any meter at 0: ×0.6), so slow-downs never
  stack. The suit's low band stays a warning only (table).
- Strip: W and F bars live; H stays dimmed. One note at a time, the worst first (empty before low; suit, water,
  food): "Water low: back to the shelter", "Out of water: moving slowly", the same for food. A tap shows all three
  numbers. In a free world, and while the sim is paused or hidden, nothing moves (as the suit).
- Dev: Fill meters fills all three; new "Low meters" sets all three to 20 (try the low notes on a phone).
- Tests: drains, refills in a shelter (not next to it, not an unfinished one), ×0.85 low, ×0.6 empty, no stacking,
  free world and paused never drain, older state full. Smoke: low water note and pulse, the shelter refills.

## Next slices (outline; a Design or Build PR refines)
- Step 2: water and food live, the shelter as the safe zone (Build 47, above); then a tap and a ration (Build 48).
- Step 3: health from hazards, waking at `lastBeacon` with half the pack dropped and marked.

## Open
- The day/night clock's place beside the strip (M4 step 4).
- Names of the beacon, rations and the tap (Owner, Q-009); the working names above stand in.
