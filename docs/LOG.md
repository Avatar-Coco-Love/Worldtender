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

## PR 21 / 0.2.21 (2026-12-14): Build 21, M2 step 5: map reveal and zone boundaries
- What changed: `sim/reveal.ts`: a seen bit grid per player, filled within `revealRadius` (24 m, `movement.json`)
  each time the explorer reaches a new tile (D-062). Recipe zones take `locked` + `barrier`; `grid.closed` makes a
  closed zone's tiles unstandable, so A* and held keys stop at its edge (D-063). The test map's Salt Flats starts
  closed behind a rockfall (`world/barrier.ts` places, `render/barrier-view.ts` draws, per chunk and shape).
  Dev commands `revealAll`, `setZoneOpen`; Map tab: Seen layer, Reveal all, Open/Close zone, inspector Seen + "(closed)".
- Observed: the rockfall shows from the spawn at the overview (screenshot at 390×844 of the edge, part-way zoomed).
  Frametime (software GL, 4× throttle), overview/close, origin/main → 0.2.21 in the same session: low 67/50 →
  83/50–67 ms, high 450/283 → 483/283 ms (one barrier mesh for the whole edge was 100/67 low: split per chunk so
  far parts are culled). Tests: `reveal.test.ts` (10; 100 in all), 8 failed on the old code. Smoke +13 (101):
  revealed tiles after walking, a tap in the closed zone routes to its edge, the barrier goes and comes back, Seen
  layer lights up after Reveal all, Open/Close zone from the inspector. No B-xxx bugs.
- Claude-led picks: D-069; reveal radius 24 m (Proposed, tune freely); rockfall look (3 boulders a tile, 1.5–3.1 m,
  tipped, the last stacked; HQ shape detail 3, LQ 1); unseen tiles #14181e and closed zones darkened 60 % on the
  map (dev only); smoke picks tile 110, 60 inside the Salt Flats. D-066 moved word for word to the archive (cap).

## PR 22 / 0.2.22 (2026-12-14): Build 22, M2 step 6: explorer mock-ups (D-061)
- What changed: `render/explorer-mockups.ts`: three candidate explorers, merged per material: **A** sturdy work
  suit (orange, grey joints, wide visor, two tanks), **B** slim light suit (pale, teal bands, small helmet), **C**
  diving-style suit (bronze helmet with windows on a bolted collar, canvas suit, hose). Gallery and Assets tab: new
  group "Explorer mock-ups" with each one and "A, B, C side by side"; a plain note line per asset; a **Front**
  button. The game still walks today's explorer. Q-018 queued for the owner.
- Observed: 390×844 shot of the side by side in day light, all three about 2 m tall (A 1.98, B 2.02, C 2.09; today
  2.07). Per model under 9,500 triangles and 4–5 draw calls (budget 10,000 / 8). Tests: `explorer-mockups.test.ts`
  (5; 105 in all), 4 failed on the old code. Smoke +2 (103): side by side within budget with its note, Front stops
  the spin. No B-xxx bugs.
- Claude-led picks: D-070; colours, proportions and parts of each mock-up (owner may change any); Front view 0.38 rad
  off straight on, 0.16 rad up; lineup 1.15 m apart; D-067 and CHANGELOG 0.0.x moved word for word to the archive (caps).
