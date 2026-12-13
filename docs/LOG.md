# Log (one entry per PR; read the tail only)

PRs 0 to 13 moved word for word to `archive/log-2026-12.md`.

## PR 14 / 0.1.14 (2026-12-12): Dev tools T2, asset viewer v1 and the gallery page
- What changed: `src/render/asset-catalog.ts` (7 models in 4 categories, `assetStats`: triangles, points, draw
  calls, size, colours; `budgetUse`), budgets and 7 light presets as JSON in `src/data/`, `contrast.ts` (WCAG).
  `props.ts` split into reusable builders (terrain patch, rock/coral material, coral head, explorer at the origin);
  the game scene draws the same as before. `src/dev/viewer*.ts`: turntable with spin, drag/pinch/wheel/arrow orbit,
  game angle, zoom, wireframe, variant seed, budget bar, size, swatches, palette page; thumbnails from a short-lived
  second renderer. New **Assets** dev tab and `tools/gallery.html` (second Vite input, `window.__wtGallery`);
  `npm run gallery` writes `gallery-out/` for its own Artifact. Owner rule: a subagent for every PR (D-057).
- Observed: first screenshot had the explorer backlit (sun opposite the camera); the viewer now uses the game's sun
  direction. One coral head is 40 draw calls (budget 4): shown red, kept as known debt in the test. Shadows read
  near-black under ACES. The viewer chunk is 17 kB and never loads with the game. Tests: `asset-viewer.test.ts`
  (every asset builds headless, sits on y 0, centred; only coral over budget; seeds; stats on known shapes;
  presets; contrast; gallery rewrite) and the lazy-chunk check now covers the viewer. Smoke +14 (51 total): Assets
  tab thumbnails and budget line, gallery page controls, coral shows over budget, palette, buttons ≥ 44 px, no
  sideways scroll. The new smoke failed on the old build (crashed at the missing Assets tab). No B-xxx bugs.
- Claude-led picks: Assets tab last (Flags stays the default, so opening the panel draws nothing heavy); budgets
  terrain 12k tris / 2 calls, character 10k / 8, props 4k / 4, effects 2k / 1 (points = 2 tris); preset colours;
  amber from 80 % of budget; stage 40 vh (30 vh in the panel); thumbnails 84 px at the game angle in day light;
  spin 0.45 rad/s; palette "low" under 3:1; seabed tile 16 m at (12, −8); gallery page path `tools/gallery.html`.

## PR 15 / 0.1.15 (2026-12-12): Design 15, M1 wrap-up and the M2 spec
- What changed: no gameplay code. New `systems/map.md`: M2 in five steps (map format and chunks, walk, camera
  spin/tilt/reset, dev tools T3, reveal and zones) with step 1–4 specs and tests; ROADMAP M2 rewritten; TECH map
  format settled; T3 row points to the spec. D-058 to D-060. Q-014 to Q-017 queued for the owner. D-048 to D-051
  and D-056 moved word for word to `archive/decisions-2026-12.md` (DECISIONS.md was near 8 KB). M1 marked done.
- Observed (screenshots at 390×844, HQ, 0.1.14 build): the overview reads well, but the explorer is a few pixels
  tall there (→ a ring under it, step 2); sand stretches down steep cliff walls in streaks (→ rock blend on steep
  faces, step 1); the pool is very dark at overview (left to the owner's look review); 1,156 draw calls and 407k
  triangles at HQ overview (→ instanced props, ≤ 150 calls, step 1). The close view and dev Assets tab look as
  in PR 14. No console errors. No B-xxx bugs.
- Settled: the map format (TECH said "decided in M2"), the grid's home (`sim`, so pathing stays pure), the M2
  order, and when the draw-call debt is paid (step 1).
- Claude-led picks: recipe shapes (noise, dunes, trench, ridge, rim, basin, plateau); corner heights; 32×32-tile
  chunks with 2 (HQ) / 1 (LQ) vertices per tile side; test map with two zones; A* 8-way, no corner cutting,
  4,000-node cap, line-of-sight smoothing; gestures lock after ~12 px or 6°; Shift + right-drag and R/F tilt;
  reset eases in 0.4 s; T3 map drawn on a 2D canvas. Proposed numbers (Q-017): 2 m tiles, walk 3 m/s, slope cost
  from 0.6 m rise per tile, step limit 1.4 m.
- Owner answered Q-014 to Q-017 before merge (all recommended): D-061 to D-064. Q-014 adds M2 step 6 (three
  explorer mock-ups). D-004 (superseded) moved to the archive to keep DECISIONS.md under the cap.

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
