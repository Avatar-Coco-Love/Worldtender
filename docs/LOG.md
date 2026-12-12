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
