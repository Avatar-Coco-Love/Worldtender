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
