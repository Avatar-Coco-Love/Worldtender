# Log (one entry per PR; read the tail only)

PRs 0 to 3 moved word for word to `archive/log-2026-12.md`.

## PR 4 / 0.0.4 (2026-12-12): co-op planned
- What changed: owner asked for co-op with a join code. D-048 to D-050; new `systems/coop.md`; M8 Co-op in the
  roadmap; co-op-ready rules in `TECH.md` (players as a list, commands with a player id, split saves).
- Observed: a static Pages site cannot pair players alone, so join codes need a small server; it can double as the
  Q-012 feedback endpoint. WebRTC is built into browsers, so no new runtime dependency.
- PR type: counter says Build; docs-only record of owner answers again. The hook moves to PR 5.
- Claude-led picks: host-authoritative WebRTC, server only pairs players, code format, M8 after M7, the rules list.

## PR 5 / 0.0.5 (2026-12-12): Pip's two modes
- What changed: owner's idea, Pip can attach to you as well as follow. Owner picked "scout vs. suit" (D-051);
  noted in `IDEAS.md` and Scenario 1.
- Observed: attached mode needs an unlock point and its exact boosts; both go to the survival Design PR (Q-008).
- PR type: counter says Design; docs-only record of an owner answer. The hook moves to PR 6.
- Claude-led picks: the option lists, the boost list (lamp, scanner cone, air/power buffer, faster gathering).

## PR 6 / 0.0.6 (2026-12-12): start-up hook
- What changed: `.claude/hooks/session-start.sh` (D-037) prints `[start-up]` lines: branch and how far behind
  `origin/main`, uncommitted changes, unmerged remote branches (commits not on main), open PRs, inbox drops; runs
  `npm install` in cloud sessions only when `package.json`/lock changed (hash in `node_modules`). Never fails a session.
  `.claude/settings.json` registers it and pre-approves common git, npm, vitest, tsc and PR-listing commands; denies
  force-push and pushing to `main`.
- Observed: runs in ~0.7 s. `fetch --prune` drops refs of deleted branches, so only live branches are flagged.
  Tested the unmerged check with a fake ref (flagged `test-x(1)`), then removed it.
- Claude-led picks: the status-line wording, the allow/deny lists, synchronous hook (deps ready before work starts).

## PR 7 / 0.1.7 (2026-12-12): M1 Scaffold step 1
- What changed: first code. Vite + TypeScript (strict) + Three.js; `VERSION` injected as `__WT_VERSION__`; title
  screen (`src/ui/title.ts`) with name, version and a 160×52 px Start; empty isometric scene (`src/render/scene.ts`:
  orthographic camera from (1,1,1), 48×48 low-poly sand ground, hemisphere + sun light, portrait-first resize);
  `src/sim/state.ts` tick stub; `window.__wt` = { version, state, renderer }. Workflows: `pages.yml` (push to main: npm
  ci, test, build, deploy `dist/`) and `ci.yml` (pull requests). Tests: version vs CHANGELOG, doc sizes, code
  lines, sim purity, sim tick (5, one-line reporter, D-052).
- Observed: each new test failed once on bad input (top CHANGELOG 0.0.6; a 8300-byte doc, PROGRESS at 5.6 KB, a
  501-line file; a sim file importing `three` and using `document`), then passed. The line count first read 502 for
  501 lines (trailing newline); fixed. Screenshots at 390×844: title and scene render, no console errors. Bundle
  533 kB (Three.js; 133 kB gzipped). Enabling Pages via the API was refused by the session proxy (owner step).
  `DECISIONS.md` neared 8 KB: D-035 to D-041 moved word for word to `archive/decisions-2026-12.md`.
- Claude-led picks: the colours (sand, dark sand, rock, sky blue; navy title with a gold button), system font
  stack, ground size and bumps, 24-unit view across the short side, 0.1 s tick, `@types/three` + `@types/node`,
  the reporter, Node 22 in CI.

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
