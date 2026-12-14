# Log (one entry per PR; read the tail only)

PRs 0 to 18 moved word for word to `archive/log-2026-12.md`.

## PR 19 / 0.2.19 (2026-12-14): Build 19, M2 step 4: dev tools T3, the Map tab
- What changed: new sim dev command `setWaterLevel` (`sim/dev.ts`; works on the title too, sets
  `state.devUsed`); `grid.floodedCount`, `cornerHeightRange`; `path.tileWalkCost`. Dev **Map** tab
  (`dev/tab-map.ts`, `dev/map-draw.ts`): layers Height, Biome, Zone, Depth, Walk; tap, click or arrow keys pick a
  tile for the inspector (tile, world, height, biome, zone, flooded, depth, walk cost, chunk); "Look here"; water
  slider + Reset with the flooded-tile count. `chunkBorders` flag: `render/chunk-borders.ts` draws chunk outlines
  in 3D and flashes the ones that rebuild. Dev tabs get `ctx.game` (state, map, move, send).
- Observed: screenshot at 390×844 with the water raised to −2.5 m over an inspected tile (703 tiles flooded, from
  333); the 3D water, borders and map follow. Frametime (software GL, 4× throttle), overview/close, 0.2.18 → 0.2.19:
  low 67/67 → 67/50 ms, high 483/283 → 433/300 ms (noise; borders are off by default). Tests: `map-tab.test.ts`
  (10; 87 in all), failed on the old code (no `setWaterLevel`).
  Smoke +15 (85): the tab draws, a tap inspects, Look here moves the camera, ArrowRight moves the pick, the slider
  raises the water and rebuilds and flashes chunks, Reset, borders on/off, controls ≥ 44 px. No B-xxx bugs.
- Claude-led picks: D-068; map colours (dev only); 384 px canvas shown at 220 px, chunk lines amber, explorer a
  red dot, pick a white square; borders amber, flash white for 0.8 s, 0.25 m over the ground. PR 15's log entry
  and D-065 moved word for word to the archive (caps).

## PR 20 / 0.2.20 (2026-12-14): Audit 20, M2 so far (PRs 16–19)
- Sweeps done in this one agent with grep and line ranges (no subagent tool here): bugs, performance, mobile/touch,
  code health, docs vs code. Each finding verified by a probe or a screenshot before fixing.
- **B-014** close view under the ground: `poseFor` never looked at the terrain; over the test map (standable tiles,
  12–16 spins, zoom 0.7–1) 18.4 % of camera poses were within 0.3 m of or under the ground, worst 19 m under.
  Fix: `camera-rig.groundLift` keeps the camera and the outer 65 % of its sight line 0.6 m clear; the scene raises
  it at once and lets it settle at 3/s. Test in `camera.test.ts` (failed on the old code: 2,757 poses under).
- **B-015** dev panel at narrow widths: tab buttons shrank and their labels ran into each other at 320 px; when the
  Map tab scrolled (it is 21 px too tall at 390×844) the layer row slid 11 px under the tab row, which read as
  clipped; on a phone on its side (568×320) the body was 63 px tall. Fix: tabs `flex: none` in a sideways-scrolling
  row (padded for the focus ring, chosen tab scrolled into view), sticky layer row, landscape phones dock right.
  Smoke +3 (layout at 390×844, 320×568, 568×320), all three failed on the old code.
- **B-016** `moveTo` with a point off the map walked off it (`tileOf` clamps the tile, the goal point was kept).
  Bots and co-op can send that. Fix: goal held inside the map. Test in `walk.test.ts` (failed on the old code).
- Smoke: Start, tick and `+` zoom now poll instead of fixed waits. TECH.md input line updated.
- Checked, fine: hidden → shown (keys let go, part-tick kept, frozen page does not jump: smoke); pause is only the
  hidden page for now; old storage (`wt.flags` without `chunkBorders` falls back to the default; no saves yet); 320×568
  and 568×320 game view (44–48 px buttons, nothing overlaps).
- Tests: 90 (+3); smoke 88 (+3). Claude-led picks: clearance 0.6 m, sight line sampled 8 times from 35 % out,
  settle 3/s; landscape dock below 500 px tall and from 500 px wide at min(380 px, 62 vw).
- PRs 16–18 log entries moved word for word to the archive.
