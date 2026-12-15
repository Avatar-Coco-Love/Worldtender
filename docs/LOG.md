# Log (one entry per PR; read the tail only)

PRs 0 to 26 moved word for word to `archive/log-2026-12.md`.

## PR 27 / 0.3.27 (2026-12-15): Build 27, M3 step 3: modules snap, door part, linked power, cutaway
- What changed: `sim/modules.ts` (openings per blueprint, turned with the piece; joints, links, `poweredIds`,
  `snapSite`, `doorTarget`, `syncWalls`); `grid.walls` (a bit per tile side) read by `path.ts` (`walled`), so A*
  and held walking stop at walls and pass at joints and doors; finished pieces are walkable inside, unfinished
  still block. `placeDoor` command; `Building.doors`. Data: corridor (1×3), door part, openings, `makesPower`.
  Render: pieces are shells (floor, roof, a group per wall side, cut per tile: panel, doorway, open); a lamp per
  piece; `render/cutaway.ts`; joint glow and door ghost; the explorer stands on floors. B-020 fixed:
  `ChunkProps.cover` hides props on footprints (rocks by their radius). Tray holds five cards.
- Observed: tests 130 (+5 in `modules.test.ts`, which failed on the old code: no `sim/modules`); `build.test.ts`
  updated (finished pieces are walled, not blocked). Smoke 140 (+11, `smoke-modules.mjs`: corridor snaps a tile
  off and turns, joint glows, one link lights 3 lamps with 4 joints, door ghost and door, walking in cuts away 3
  pieces, the explorer stands on the floor, walking out restores). A big rock showed through the power unit's
  floor in the first shot (centre outside the footprint): hence the radius margin. Q-023 still open: (a) is the
  Proposed default. Doubtful: the step from ground to floor can be up to 1.2 m and the explorer pops up it; the
  shelter's built-in door is on its front, so joining at the front leaves it sealed until a door goes elsewhere.
- Claude-led picks: D-080 (joints, walls mask, snap within a tile and a quarter turn, door 2 metal and instant,
  cutaway of the whole link); corridor costs 2 stone + 2 metal; walls 2.6 m (corridor 2.3 m), 0.2 m thick; doorway
  1.25 m with orange trim and a rolled-up shutter; shelter windows on plain walls; storage ribs; power unit's
  generator and cabinet inside, panels and mast on the roof; lamp at the front-right corner, warm `#ffd27a` with a
  ring when lit, `#3a3f46` bare when dark; joint glow `#7ff5e4`; wall facing test dot < −0.25; fade one full
  opacity per 0.25 s; wording ("Tap next to an opening", "Already a passage", "Already has a door", "Tap next to
  an opening, then ✓"); cards shrink to fit five. PRs 23–25's log entries, D-073–D-074 and changelog 0.1.13–0.1.15
  moved word for word to the archive (caps).

## PR 28 / 0.3.28 (2026-12-15): Build 28, M3 step 4: power reach, storage, auto-deposit
- What changed: `sim/power.ts` (`powerOf`: sources, 12 m reach to other links, budget in turn, cables);
  `sim/storage.ts` (rooms per link, `stepStorage` puts the pack away inside, `payFrom` pack then nearby storage,
  `giveBack` overflow to storage, `baseStatus`); `Building.store`, `Player.inBase` / `stored`, notes `stored`,
  `storeFull`. Data: `output`, `draw`, `holds`, `powerReach`. `keepDoorOut` (modules.ts). Render:
  `render/base-parts.ts` (cable, crates, ramp); lamps follow `powerOf`; the explorer's height eases over steps.
  Pack readout: "Stored 23" and a base line "Power 6 / 10 · Storage 23 / 120"; cards count nearby storage.
- Bugs fixed: **B-021** the explorer popped up to 1.2 m onto a floor (now a ramp at high doors and a 0.2 s ease);
  **B-022** a corridor joined at the shelter's only door sealed the base (the door now moves to the new piece).
- Observed: tests 133 (+3 in `power-storage.test.ts`, all 3 failed on the old sim); smoke adds
  `smoke-storage.mjs` (reach across a 6 m gap lights 4 lamps with 1 cable; walking in with 23 stores it all, the
  readout says so, 2 crates show). B-017 to B-019 not taken (step was full): Build 29. Q-023 and Q-024 still
  open; (a) stays the Proposed default for both.
- Claude-led picks: D-081 (output 10; draw shelter 3, storage 2, corridor 1; no hopping; deposit every tick
  inside; refunds overflow to storage; door moves out); cable `#2b2f33`, 3.5 cm, 8 % sag, from wall top to wall
  top; crates `#c49a5a` with bands `#6f5636`, 6 per room (one per 20 units); ramp at doors over 0.25 m, 1.3 m wide,
  one tile long, foundation colour; step ease 14/s, snap under 0.12 m; base line colour `#bfe9e1`; wording
  ("Stored n", "Storage full", "Power u / o", "Storage h / c", "Not enough materials" replacing "Not enough in the
  pack"). D-075 to D-079, PR 26's log entry and changelog 0.2.16 moved word for word to the archive (caps).

## PR 29 / 0.3.29 (2026-12-15): Build 29, readability fixes B-017 to B-019
- What changed: `gatherAt` takes the camera's ground facing (`view`); `sim/gather.ts` `standBeside` routes to the
  nearer side spot 1.7 m from the node, square to the view, else the old stop-short route (bots send no view).
  New `render/node-marks.ts`: one InstancedMesh of slope-tilted discs with a small shader (overview glow while a
  node holds anything, fading with zoom; a regrow ring filling clockwise under nodes that are not full);
  `__wt.nodeMarks`. Owner took every recommendation (2026-12-15): Q-023, Q-024 → D-082 (both already built).
  D-080, D-081 and changelog 0.2.17–0.2.19 moved word for word to the archive (caps).
- Bugs fixed: **B-017** the explorer hid the node it gathered at the overview (now beside it, 16 of 16 test taps
  on the test map); **B-018** nodes read as scenery at the overview (the glow); **B-019** an emptied node looked
  like a pebble (the ring).
- Observed: tests 137 (+1 in `gather.test.ts`, failed on the old sim: 0 of 16 beside; +3 in
  `node-marks.test.ts`); smoke checks one disc per node. Phone shot at 390×844: the explorer stands to the side of
  the scrap heap, the glows show under nearby nodes, faint but clear on sand. A side spot is skipped when the walk
  there is more than 5.1 m longer than the plain route (a node by a cliff).
- Claude-led picks: D-083 (side spot by the camera's view; detour cap 3 × stand-off; disc 1.3 m, lift 4 cm; glow
  `#fff1cf` at 70 %, fading over zoom 0.2–0.55; ring 62–72 % of the radius, `#a8f0b0` filled, white 30 % unfilled,
  95 %; one colour for all kinds); changelog wording.
