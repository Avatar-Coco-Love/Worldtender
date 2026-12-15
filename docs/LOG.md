# Log (one entry per PR; read the tail only)

PRs 0 to 25 moved word for word to `archive/log-2026-12.md`.

## PR 26 / 0.3.26 (2026-12-15): Build 26, M3 step 2: build mode, placing, moving
- Inbox: the owner answered Q-019 to Q-022 with the recommended options: D-075 to D-078, questions moved word for
  word to `archive/questions-answered.md`, build-mode.md lines marked Confirmed. Q-023, Q-024 stay open.
- What changed: `sim/build.ts` (`placeAt`, `moveBuilding`, `takeDown`; `state.buildings`; footprints fill
  `grid.blocked`, which `standable` reads, so A* goes round). `data/blueprints.json`: three 3×3 blueprints and the
  numbers. `render/building-models.ts`, `building-view.ts` (foundations, scaffold, ghost, tinted footprint, grid
  lines), `thumbs.ts` (card pictures from the game's renderer). `ui/build-ui.ts` + `input/build-input.ts`: the
  flow of D-073. Dev: `setFreeBuild`, `clearBuildings` (Map tab); a Buildings group in the asset gallery.
- Observed: 390×844 and 844×390 shots (scale 1): the tray first covered the view controls (lifted them 190 px)
  and in landscape the ghost buttons sat on the pack readout (held below it). Tests 125 (+8 in `build.test.ts`,
  6 of them failed on the old code); smoke 129 (+19, `smoke-build.mjs`: button, grid, tap–pick–✓ places, pack
  pays 12, built in 4 s, a spot on the shelter refuses, a drag moves it, Take down refunds 30, B leaves).
  Frametime (software GL, 4× throttle) overview/close: low 133/100 ms, high 650/433 ms (as PR 24). No save yet, so
  no `SAVE_FORMAT` change. **B-020:** scenery props (dead coral, tufts) are render-only and poke through a building
  placed on them (fix with step 3: hide props under footprints).
- Claude-led picks: D-079 (auto-resume, blocking, site rules, refund what was paid); models: shelter a panelled
  cabin under a vault, storage a ribbed box with a shutter, power unit a platform with a generator, two panels and
  a lamp mast; colours hull `#d9d4c8`, `#b9ae98`, panels `#27405a`, trim the suit orange, foundation `#8a8178`,
  scaffold `#e0c48a`; unfinished at 30 %, ghost 45 %; footprint teal `#52d6c4` or amber `#e9a23b` with stripes;
  grid alpha 0.32 fading to 24 m; tray full width at the bottom (a 170 px right column in landscape); picking a
  card first puts the ghost 8 m ahead; zoom goes back on leaving; walk keys off in build mode, arrows move the
  ghost a tile with the camera; wording ("Tap a spot, or drag a building", "Pick what to build", "Tap again or ✓
  to build", "Drop it on a free spot", "Off the map", "Not open yet", "Too close to the landing spot", "Not enough
  in the pack", "Built", "Can't build there", "Take down"); buildings budget 6,000 triangles, 6 draw calls.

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
