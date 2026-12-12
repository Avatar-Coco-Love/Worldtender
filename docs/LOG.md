# Log (one entry per PR; read the tail only)

PRs 0 to 7 moved word for word to `archive/log-2026-12.md`.

## PR 8 / 0.1.8 (2026-12-12): M1 Scaffold step 2
- What changed: PWA basics. `public/manifest.webmanifest` (standalone, portrait, navy); icons drawn in code by
  `tools/make-icons.mjs` (run by hand, Node zlib PNG writer, no dependency): 192, 512 and a maskable 512. A Vite
  plugin writes `dist/sw.js` from `src/pwa/sw-source.ts` (cache `worldtender-<version>`, precache every built file,
  network-first for the page, cache-first for the rest, older caches deleted on activate). `src/pwa/register.ts`
  registers only on a top-level http(s) page, in try/catch. Title pads by `--wt-safe-*` (notch insets).
  `npm run playtest` (copy to `playtest/`, retitle, add the search meta, drop the manifest link, list files) and
  `npm run smoke` (Playwright, 390×844: version, Start, canvas, tick, offline reload, sandboxed iframe). CI runs the
  smoke after installing Playwright 1.63.0 without saving it (D-053).
- Observed: the offline reload failed at first: module scripts send an Origin header, so `cache.match` missed the
  precached JS (Vary); fixed with `ignoreVary`. In a sandboxed iframe the title's `focus()` logged a
  permissions-policy error; it now focuses only at top level. Killing `npx vite preview` left an orphan server;
  the smoke now runs vite's script with Node directly. New checks failed once on bad input: the iframe check with
  the frame guard removed (1 worker registered), the playtest test with the manifest regex broken.
- Claude-led picks: the icon motif (sand slab, sea on the back half, navy ground), manifest description, port
  4178, `--wt-safe-*` names, no autofocus in frames, smoke also checks offline and the iframe, `allowJs` for tools.

## PR 9 / 0.1.9 (2026-12-12): new look chosen
- What changed: the owner found the flat low-poly scaffold far from what they imagined and asked for a smoother,
  more realistic look. Claude built a looks page (same scene in four styles, two camera views, the game's own
  Three.js; https://claude.ai/artifact/8c28LmfGS42Jk6pwtejZNB). Owner picked A Realistic (D-054) and zoom between
  overview and close view (D-055). Docs updated; roadmap gains M1.3 Look v1 (dev tools move to M1.4/M1.5).
- Observed: much of the "realistic" feel comes from the low close view (horizon, haze). At the isometric angle the
  ripple normal map shows faint streaks: Look v1 should fade detail with distance. Mock-up A took ~5 s to load in
  software-rendered headless Chromium; frame time on a real phone is unmeasured: Look v1 must measure it.
- PR type: counter says Build; docs-only record of owner answers (like PRs 1–5). It exceeds the 3-PR batch at the
  owner's direct request. D-042 to D-047 moved word for word to `archive/decisions-2026-12.md` (8 KB cap).
- Claude-led picks: the four mock-up styles and their palettes, the scene contents, the quality-setting idea.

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
