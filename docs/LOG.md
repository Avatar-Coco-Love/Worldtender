# Log (one entry per PR; read the tail only)

PRs 0 to 15 moved word for word to `archive/log-2026-12.md`.

## PR 16 / 0.2.16 (2026-12-13): Build 16, M2 step 1: map format and terrain chunks
- What changed: `src/data/maps/test.json` (recipe: today's seabed as shapes, 128×128 tiles of 2 m, 4 biomes, 2
  zones, a `props` block); `world/map-load.ts` bakes it (`recipeProblems` names bad recipes); `world/maps.ts`;
  `sim/grid.ts` (corner heights, biome/zone per tile, `tileOf`, `groundAt`, `slopeAt`, `isFlooded`, `depthAt`,
  `chunkOf`, chunk bounds, flooded count per chunk); `state.water.level` (the water plane reads it every frame);
  `world/scatter.ts` (seeded per chunk and kind); `render/terrain-chunks.ts` (16 chunk meshes, rebuilt only when
  their flooded count changes), `terrain-material.ts`, `chunk-props.ts`. Coral head merged into one mesh (D-065).
  `world/terrain.ts` removed; `window.__wt.map`, `view.chunks()`.
- Observed (390×844, renderer.info at overview): HQ 1,156 → 107 draw calls, 807 → 30 geometries, 407k → 546k
  triangles (more ground, culled per chunk); LQ 1,152 → 71. `npm run frametime` medians, overview/close, old →
  new: low 133/83 → 83/67 ms, high 600/410 → 533/333 ms. Bake about 20 ms warm in Node (50 ms first, cold JIT).
  First chunks showed light/dark teeth on slopes (per-vertex rock blend on 1 m triangles): fixed by blending rock
  per pixel and splitting quads on the flatter diagonal. Full triplanar rock grain cost +20 % HQ frame time and
  only showed up close: left out. Tests: `map.test.ts` (15; 58 in all); the coral budget test failed on the old code; smoke
  +2 (draw calls ≤ 150, 16 chunks; the old build gives 1,156). No B-xxx bugs.
- Claude-led picks: shapes in metres from the map centre, spawn and zones in tiles; biomes sand/salt/rock/silt;
  rim moved out to 92–124 m for the wider map; Catmull-Rom ground fit; 3 rock and 3 coral shapes; per chunk 9 rocks,
  6 coral, 220 pebbles (HQ); rock from normal-y 0.86 to 0.66; zone border near tile x 80.

## PR 17 / 0.2.17 (2026-12-14): Build 17, M2 step 2: walk
- What changed: `sim/path.ts` (A* on tiles, 8 neighbours, no corner cutting, slope cost, `maxStep` and deep water
  block, capped at 4,000 tiles, nearest reachable tile when the goal is not, line-of-sight smoothing); `sim/walk.ts`
  (`state.players`, commands `moveTo` and `walk` with a player id, movement in the tick); `sim/state.ts` `command()`;
  numbers in `src/data/movement.json`. `render/walker-view.ts`: explorer turns smoothly, bobs, destination ring,
  soft ring under it at the overview (both follow the ground); camera focus and the sun's shadow box follow the
  explorer. `input/walk-input.ts`: short tap or click → raycast on the chunks → `moveTo`; WASD/arrows → `walk`
  relative to the camera; keys let go on blur or hide. `__wt.command()`, `view.toScreen/groundPoint/explorer()`.
- Observed: frametime (software GL, 4× throttle), overview/close, 0.2.16 → 0.2.17: low 83/50 → 83/50 ms, high
  433/283 → 450/283 ms (noise). In the headless browser one frame takes ~300 ms at HQ, so the 0.25 s gap cap makes
  the sim run slower than real time there; a real phone is not affected. On show after hide, the part-tick is now
  kept (it used to reset to 0, which would pull the explorer back up to 0.3 m). Tests: `walk.test.ts` (11; 69 in
  all), failed on the old code (no `sim/path`). Smoke +4 (58): W walks forward, tap arrives, a frozen then resumed
  page does not jump. Screenshot at 390×844 mid-walk. No B-xxx bugs.
- Claude-led picks: D-066; turn rate 12/s, bob 5 cm per 1.1 m stride, camera follow 5/s; destination ring 0.9 m
  warm white with a short pulse, overview ring 1.6 m white fading out by zoom 0.5; tap = under 350 ms and 12 px;
  sun's shadow box snaps to whole tiles; player id "p1".
- The owner asked for a batch of 6 PRs this conversation (one-off, above the usual 3).
- CI review fix: the smoke W check waited a fixed 700 ms and failed in CI (0.9 m walked; software WebGL runs the
  game slower than real time). It now holds W until 1.2 m or 5 s; arrival waits up to 20 s. Rule in `TECH.md`.

## PR 18 / 0.2.18 (2026-12-14): Build 18, M2 step 3: camera spin, tilt and reset
- What changed: `render/camera-rig.ts` gains `OrbitState` (spin, tilt, reset ease), `clampTilt`, `spinBy`,
  `tiltBy`, `startReset`, `easeOrbit`; `poseFor` takes the orbit. New `input/camera-gesture.ts` (pure classifier
  and `GestureTracker`) and `input/camera-input.ts` (replaces `zoom-input.ts`: wheel, pinch/twist/tilt, right-drag,
  Shift + right-drag, +/−, Q/E/R/F held, Home). Scene: `view.orbit`, `spinBy`, `tiltBy`, `resetView`; `forward()`
  follows the spin and a held WASD re-aims each frame. Reset button (compass needle) in the +/− stack.
- Observed: screenshot at 390×844 spun 60° and tilted to ~56° reads well; the needle shows the turn. Frametime
  (software GL, 4× throttle), overview/close, 0.2.17 → 0.2.18: low 83/50 → 67/67 ms, high 450/283 → 483/283 ms
  (noise; nothing new is drawn). Tests: `camera.test.ts` (8; 77 in all), failed on the old code (no orbit).
  Smoke +12 (70): CDP two-finger twist spins ~60° with the fingers and does not zoom or tilt, drag tilts, Reset
  button, Q, Home, right-drag and Shift + right-drag. No B-xxx bugs.
- Claude-led picks: D-067; keys 90°/s spin, 30°/s tilt; drags 0.45°/px spin, 0.2°/px tilt; Q turns the picture
  anticlockwise, E clockwise, R steeper, F flatter; needle button 48 px, upright = default view; D-058 to D-060
  moved word for word to the decisions archive (DECISIONS.md near 8 KB).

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
