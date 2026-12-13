# Log (one entry per PR; read the tail only)

PRs 0 to 11 moved word for word to `archive/log-2026-12.md`.

## PR 12 / 0.1.12 (2026-12-12): Dev tools T1
- What changed: `src/dev/`. Always loaded (`boot.ts`, small): captures console warnings/errors, uncaught errors and
  rejections into a 200-line ring with a state summary (tick, title/playing, zoom, quality); the game loop records
  frame, sim and render ms into a 240-frame ring (`perf-meter.ts`); ways in: `?dev`, 5 taps on the version within
  3 s, backtick (toggles), Escape closes. The panel (`panel.ts`, `tab-flags/log/perf.ts`, `style.ts`) is its own
  9.8 KB chunk loaded by `import()` only in dev mode. Phone: bottom sheet 58 vh; ≥ 760 px wide: 380 px right dock.
  DEV badge top-left toggles it. Flags from `src/data/flags.json` (`perfOverlay`, `safeArea`), stored in
  `wt.flags`; dev mode kept in `wt.dev` (try/catch). Perf tab: median/p95/fps, sim vs render ms, draw calls,
  triangles, geometries, textures, memory, pixel ratio, long frames, quality switch (the HQ/LQ button now
  re-labels on a `wt:quality` event). Overlays repaint 4×/s only while shown. `window.__wt.dev`.
- Observed: the Performance tab shows 1,156 draw calls and 807 geometries at HQ overview (corals and rocks are
  separate meshes, plus the shadow pass): added to Debt. Render ms (CPU submit, ~9 ms) is far below frame time in
  software GL (GPU-bound). `npm run frametime` after: low 117/100 ms, high 500/333 ms median (overview/close), same
  as PR 11 within noise (low close was 67). The DEV badge first drew in a serif font (its `font: inherit` reached
  the page default); fixed. Tests: `tests/devtools.test.ts` (flags incl. junk and blocked storage, log ring,
  perf stats and pause gaps, taps, `?dev`, panel never imported statically); smoke +18 checks at 390×844 (37 total) (chunk
  not loaded before, 5 taps open, badge, bottom sheet, Escape, backtick, flag shows the overlay with numbers, log
  has "Game started" and a warning, perf has draw calls, all dev buttons ≥ 44 px, kept after reload, Leave dev
  mode). The new smoke failed on the old build (4 failures, then crashed on the missing panel). No B-xxx bugs.
- Claude-led picks: badge top-left in red with a gold edge; overlay top-right; sheet height 58 vh, dock 380 px
  from 760 px wide; tab order Flags, Log, Performance; first flags `perfOverlay` and `safeArea`; 5 taps in 3 s;
  backtick toggles, Escape closes; dev mode remembered until "Leave dev mode" or `?dev=0`; log keeps 200 lines
  (300 characters each), shows 100; long frame = over 50 ms; graph top 66.7 ms with 60/30 fps lines; repaint 4×/s.

## PR 13 / 0.1.13 (2026-12-12): Fix, dev tools would not open on the installed phone app
- What changed: the owner installed the game on their phone and could not open the dev tools. Five taps on the
  version now count `pointerup` instead of `click`; the version has `cursor: pointer` and `touch-action:
  manipulation`; from the second tap it shows "3 more taps for dev tools" (clears after 3 s). `tapsLeft`, `tapHint`.
- B-013: iPhone Safari sends no `click` to the page for a tap on plain text (a `<p>` with no click handler of its
  own), so the document listener never counted taps; rapid taps could also be read as a double-tap zoom. Chromium
  phone emulation tapped fine (5 taps opened the panel), so the bug is iOS-only; found by reading, not seen live.
- Observed: smoke now taps with pointer events only (as iOS sends them) and checks the hint; it failed on the old
  build (4 failures, panel never opened). Unit test for the countdown. Next up (asset viewer) moves to PR 14.
- Claude-led picks: the hint wording and that it starts at the second tap; pointerup over touchend (one path for
  touch, pen and mouse).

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
