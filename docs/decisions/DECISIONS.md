# Decisions

Settled decisions, newest last. Supersede with a new ID; never silently edit. Each lists the options not taken.
All of D-001 to D-033 were made by the owner on 2026-12-12, in the design conversation before the first commit.

## How we work
- **D-001** Reins shared, as in Watershed (table in `PROGRESS.md`). Not taken: owner leads everything (Gloamdeep);
  Claude leads everything (Foldwork, Lumen Core).
- **D-005** Only the Worldtender repo is used in its conversations. The owner's other repos were read once, for
  learning (`WORKFLOW.md`).
- **D-006** First share with real players after Stages 1–3 (end of M5). Not taken: after M3; only when Scenario 1 is done.
- **D-007** No cap on open asks to the owner. Not taken: cap at 3; cap at 5.
- **D-008** The whole scope goes into the docs before any code.

## Tech and look
- **D-002** TypeScript + Vite + Three.js with a build step, as the original spec says. Not taken: plain JS +
  Three.js copied in, no build; plain JS with 2D canvas (fake isometric).
- D-004 (superseded by D-038, D-054, D-055): moved to `archive/decisions-2026-12.md`.
- **D-022** Sound synthesized in code (Web Audio). Not taken: a licensed sound pack; a mix.
- **D-026** Full PC parity (mouse and keyboard). Not taken: mouse only; phone only.

## Systems
- **D-014** The world is fully paused while the app is closed. Not taken: paused with capped catch-up; keeps running.
- **D-015** Day/night cycle of about 10 minutes with light gameplay. Not taken: looks only; none.
- **D-016** Suit charge, food, water and health stay four separate meters. Not taken: merge food + water; suit +
  health only.
- **D-017** A flood gives a full refund; the cost is downtime. Not taken: partial refund; drowned but salvageable.
- **D-018** Unlocks come from stages, salvage finds and tending life; a research station is still Open (Q-005).
- **D-019** Hostile creatures and events can knock machines offline (repairable). Not taken: beacons only; no damage.
- **D-020** Personal gear is crafted at the workshop. Not taken: upgrades menu only; no personal gear.
- **D-021** Calm creatures produce materials, have a journal, settle and breed in habitats, and follow you to a
  habitat site. No pets: the drone is the companion.
- **D-023** Defense as in the spec: placed defenses do the work; the player flees or fires one recharging pulse.
  Not taken: an aimable hand tool; avoid only.
- **D-024** Water travel: wade, boat, dive, pressure gear for the deepest zones. Not taken: swim freely; boats only.
- **D-025** In v1: accessibility basics, telemetry + feedback, photo mode. Co-op is a far-future idea only (co-op part superseded by D-048).

## Archived
- D-035 to D-041 (answered in PR 1 and the camera and base conversation) moved word for word to
  `archive/decisions-2026-12.md`.
- D-052 and D-053 (Builds 7 and 8: test reporter, service worker and smoke) moved there word for word in PR 14.
- D-048 to D-051 (co-op, Pip) and D-056 (asset viewer v1) moved there word for word in PR 15.
- D-027 to D-033 (scope and scenarios) moved there word for word in PR 16.
- D-003, D-010 to D-013 (world and story) and D-034 (dev tools) moved there word for word in PR 17.
- D-065 (Build 16: ground fit, instanced props) moved there word for word in PR 19.
- D-066 (Build 17: walking details) moved there word for word in PR 21.
- D-067 (Build 18: camera spin, tilt and reset) moved there word for word in PR 22.

## Owner rule 2026-12-12 (asked in conversation)
- **D-057** On "continue", the main conversation briefs a fresh background subagent for **every** PR, even a batch
  of one, and checks each result itself (keeps the main context small, and makes several PRs per conversation
  easier). Owner's call. Supersedes the "over 1 PR" condition in `CLAUDE.md`. Not taken: subagents only when a
  batch has more than one PR (the old rule); the main conversation builds each PR itself, using subagents only for
  wide reading.

## Archived since Design 15
- Moved word for word to `archive/decisions-2026-12.md`, under their PR headings: D-058 to D-064 (Design 15 and
  its answers), D-068 to D-070 (Builds 19, 21, 22), D-071 to D-084 (Q-018, Builds 24 to 29, Design 25 and its
  answers, the owner taking the recommendations, Audit 30), D-085 (step 5 stacked floors; the rules live in
  `systems/floors.md`), D-086 (Hotfix 31) D-087 (Build 32, step 5a as built; moved in PR 33) D-088 (Build 33, step 5b as built; moved in PR 34) and D-089 (Build 34, step 5c
  as built) and D-054, D-055 (look and camera; the rules live in `TECH.md` and `controls-ui.md`), moved in Design 35;
  D-094 (free build details; the rules live in `systems/free-build.md`) and D-097 (Build 36), moved in Build 37;
  D-098 (Build 37, Random base as built), moved in Build 38; D-099 (Build 38, suit charge and the strip as built;
  the rules live in `systems/survival.md`) and D-090 to D-092 (free build, owner's calls; the rules live in
  `systems/free-build.md`), moved in Build 39; D-100 (Build 39, the beacon as built; the rules live in
  `systems/survival.md`), moved in Audit 40; D-093 (the owner takes the recommendations for now), D-095, D-096
  (Design 35, survival numbers and step 1 order; the rules live in `systems/survival.md`), moved in Build 41;
  D-101 (Audit 40, build mode stops only a held walk key) and D-106 (Build 41, where taps go), moved in Build 42;
  D-107 (Build 42, the camera drag mapping; the rules live in `controls-ui.md`), moved in Build 43; D-108 (Build 43,
  the walk stick and walk options), moved in Build 44; D-109 (Build 44, placing as built) and
  D-104, D-105 (owner batch: placing, walk speed; built in 41 and 44), moved in Design 45.

## Owner batch 41–46 (owner's answers, 2026-12-16; the plan is in `ROADMAP.md`)
- **D-102** Phone controls: **split screen**. One-finger drag on the left half walks like a joystick, on the right
  half turns and tilts the camera; a quick tap still walks to that spot. Walk options (tap to walk and others) go
  in the settings, Claude's pick of which. Owner's call. Not taken: a fixed visible joystick; tap-only walking with
  drag-anywhere turning.
- **D-103** Uneven ground: **both, automatically**. On a small slope the ground under a piece levels a little and a
  foundation fills down so it looks built in; steeper, support legs appear under it on their own. The ghost shows
  that it needs support, and that costs extra. Owner's call. Not taken: support pieces placed by hand; levelling
  the ground only.

## Design 45: building on slopes (Proposed; Shared mechanics, the rules live in `systems/slopes.md`)
- **D-110** Slope bands: the spread (highest minus lowest corner under a piece) decides. ≤ 1.2 m: the foundation
  fills down (as now); ≤ 4.8 m: a 1.2 m slab plus legs under edge corners whose gap is deeper; more: "Too steep".
  The floor stays at the highest corner. Numbers in `blueprints.json` → `slopes`. How steep waits on Q-025. Not taken:
  a slope angle per tile (players cannot see it, and the spread already rules); legs under every corner, inner too;
  fill only, deeper (heavy blocks on hillsides).
- **D-111** Support cost: 0.25 metal per metre of leg, rounded up, at least 1; paid with the piece into `paid`
  (a take-down refunds it), free in free build; a move pays or refunds the difference. Waits on Q-026. Not taken:
  +50 % of the piece's own cost; a flat +2 metal.
- **D-112** Showing it (Claude-led): legs and slab in the see-through ghost, live while dragging; a teal sign
  "Needs support · +N metal" in the reason pill's place; the tray keeps the base cost; built legs are one merged
  mesh. Not taken: a confirm step for the extra; legs hidden until built; an amber ghost (amber means "does not fit").
- **D-113** Slices: Build 46 = bands, legs, cost, sign; slice 2 (after M4 step 2) = "levels a little": the high
  side is cut down up to 0.5 m in the grid, the piece keeps its `floorY`, the ground stays cut after a take-down;
  slice 3 = braces, legs rise first, steps between joined floors, a novice bot. Not taken: levelling drawn only
  (walking and water would not match); raising the low side with earth; one big PR.
