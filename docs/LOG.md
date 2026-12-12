# Log (one entry per PR; read the tail only)

PRs 0 to 9 moved word for word to `archive/log-2026-12.md`.

## PR 10 / 0.1.10 (2026-12-12): Audit 10
- What changed: inbox filed (breath underwater/in caves as Proposed v1? in `IDEAS.md` §15 and the Scenario 1 doc;
  rocket travel as later, linked from `future.md`). Two subagent sweeps (code; docs vs code), each finding checked.
  Fixed: service worker precache and page fetch skip the HTTP cache (Pages max-age=600 could precache an old
  index.html → blank offline launch); no render behind the title; pixel ratio re-read on resize; clock reset when
  the page is shown again; no tap highlight / text select / iOS callout; one `isFramed()` helper; manifest
  orientation `any` (CLAUDE.md: landscape works). Version now in `package.json`/lock (`npm install` kept deleting
  the lock's line because package.json had none) with `npm run bump`. New `tests/repo-rules.test.ts`: INDEX
  complete, every D-/Q- reference defined, PROGRESS counter = VERSION = newest LOG entry, one Next up, only
  `three` as dependency, no asset files. Sim purity is now an allow-list (imports only `src/sim`) and bans real
  time and `Math.random`. Size checks also cover tests, hooks, root config, CLAUDE.md, README. LOG PRs 4–7 archived.
- Observed: every new check failed once on bad input (lock without version; `src/sim` importing `../pwa` and
  using `Math.random`; a made-up decision number in ROADMAP; the old PROGRESS counter). Debt logged in `ROADMAP.md` (bundle split,
  render on change, sim pause flag). No B-xxx bugs seen in play; the blank-offline risk was found by reading.
- Claude-led picks: orientation `any`, `cache: 'reload'` for precache and `no-cache` for the page, the bump script,
  which findings to fix now vs. Debt, CLAUDE.md module list now names `audio`, `telemetry`, `pwa`.

## PR 11 / 0.1.11 (2026-12-12): Look v1
- What changed: the scaffold scene in the realistic look (D-054), from mock-up A: smooth seeded terrain coloured by
  height, slope and noise; sky gradient dome and haze; ACES tone mapping; sun with soft shadows; code-made tileable
  normal maps (sand ripples, rock grain, water) that fade out by texels per screen pixel; welded smooth rocks,
  pebbles, dead coral, dust motes, a pool reflecting the sky with moving ripples; the explorer stand-in. One
  perspective camera zooms smoothly from the ~35° overview to a low close view behind the explorer with the horizon
  (D-055): wheel, pinch, +/− keys, 48 px +/− buttons. HQ/LQ button (localStorage `wt.quality`, try/catch). New:
  `src/world/` (noise, terrain, pure), `src/input/zoom-input.ts`, `src/ui/view-controls.ts`, `tools/browser.mjs`
  (shared by smoke), `npm run frametime`. `window.__wt.view`: zoom state, quality, `setZoom`, `setQuality`.
- Frame time (Playwright Chromium, 390×844, device scale 2, CPU throttled 4×, software WebGL), median / p95:
  low 117 / 133 ms overview, 67 / 83 ms close; high 483 / 500 ms overview, 333 / 350 ms close. High draws 4× the
  pixels (ratio 2 vs 1) plus soft shadows; software GL is fill-bound, so the gap is a worst case. A real phone
  still needs measuring (M7); LQ is one tap away.
- Observed: `onBeforeCompile` sees `#include` lines, so the first detail fade did nothing (overview streaks stayed);
  it now swaps in a patched copy of the chunk and a test checks the hook line still exists in Three.js. Icospheres
  are unwelded, so rocks shaded faceted; welded with `mergeVertices`. Low-quality terrain self-shadowing streaked;
  on LQ the terrain receives shadows but does not cast them. Playwright's wheel of 300 arrives as deltaY 150.
  New tests: `tests/look.test.ts` (rig angles and horizon, monotone zoom, easing, quality storage incl. blocked
  storage, terrain, salts); smoke +6 checks (zoom by key, button, wheel; close-view screenshot has sky and sand;
  quality button sets ratio 1 and survives reload). The new smoke failed on the old build (3 failures: no
  `__wt.view`, + key did nothing, no Zoom out button). No B-xxx bugs.
- Claude-led picks: overview 20° lens, 44 m across a phone, 35° down; close view 60° lens (50° landscape), 13°
  down, 12 m back; zoom eased at rate 8/s, 8 key/button steps; quality default high; LQ = ratio 1, 1024 hard
  shadows, 160-cell terrain, no detail maps, pebbles or dust; detail fade 0.8–2.4 texels per pixel; buttons
  bottom-right, labels HQ/LQ; explorer faces away from the camera; no habitat in the scene (building comes later).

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
