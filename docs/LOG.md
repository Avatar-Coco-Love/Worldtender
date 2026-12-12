# Log (one entry per PR; read the tail only)

## PR 0 / 0.0.0 (2026-12-12): design docs
- What changed: the whole scope written down before any code (D-008): CLAUDE.md, vision, scope, six system docs,
  Scenario 1, future scenarios, tech, roadmap, decisions D-001 to D-033, questions Q-001 to Q-011.
  The original spec is kept word for word in `archive/2026-12-12-original-spec.md`.
- Observed: the owner's other repos were read once for working habits (`WORKFLOW.md`). "Tidewright" is already an
  Emergent Arcade game, so Scenario 1 needs a new name. Watershed overlaps in theme (water, terrain, floods); the
  owner is pausing it.
- Not done: the start-up hook and permission allowlist in `.claude/` (Q-011); the owner approves those themselves.
- Claude-led picks: the doc layout (modelled on Watershed), the PR type rotation, version scheme `0.<milestone>.<patch>`,
  the debug handle `window.__wt`, the roadmap's step split, and every line marked Proposed.

## PR 1 / 0.0.1 (2026-12-12): ideas and dev tools scope
- What changed: the owner asked for as much scope as possible before building, e.g. a full dev tools set with an
  asset viewer. New `systems/devtools.md` (12 tabs, build order T1–T8) and `IDEAS.md` (14 areas, tagged v1? / later
  / maybe). Roadmap: dev tools T1–T2 in M1, sound steps in M4 and M6, a bare title screen in M1. Q-012, Q-013, D-034.
- Observed: the roadmap had no sound step at all; feedback/telemetry need an endpoint a static site lacks (Q-012).
- PR type: counter says Build, but the owner asked for scope first, so this is a docs-only Design-style PR.
- Claude-led picks: the 12 tabs and their order; opening by `?dev`, 5 taps on the version, or backtick; the
  gallery and sound pages as Artifacts for art review; every v1? tag in `IDEAS.md`; where the new roadmap steps sit.
- Owner answers (same PR): keep every idea, v1? tags as the plan (D-035); Claude merges on green (D-036); add the
  start-up hook (D-037). Scope map Artifact published for phone reading.

## PR 2 / 0.0.2 (2026-12-12): camera and modular base
- What changed: owner picks D-038 to D-041. Camera spins 360°, zooms smoothly, tilts a little, resets (supersedes
  D-004's fixed angle); no first person; cutaway inside the base; snap-together modules with doors and stacked
  floors. `controls-ui.md`, `building.md` and the M2/M3 roadmap steps updated.
- Observed: free spin means every model must look right from all sides (the asset viewer should show 4+ angles).
  Open for a Design PR: module piece list, and how a big linked base relocates in a flood.
- PR type: counter says Build; this is a docs-only record of owner answers, like PR 1.
- Claude-led picks: tilt range ~30°–60°, Q/E and Home keys, linked pieces share power and air, roadmap placement.

## PR 3 / 0.0.3 (2026-12-12): owner answers to open questions
- What changed: D-042 to D-047. Names: The Dry Deep, Pip, Wren. Research station in (upgrade tiers). Water rises in
  small steps within a stage. Twist directions recorded; "worlds connect" parked. Q-012 stays open until M7.
- Observed: "creatures remember you" brushes the "no pets" line in `life.md`; the Design PR for creatures must say
  how far it goes (reacting and helping, not following like a pet?).
- PR type: counter says Build; this is a docs-only record of owner answers, like PRs 1 and 2. The hook moves to PR 4.
- Claude-led picks: the option lists themselves (owner chose from them); where each answer lands in the docs.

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

