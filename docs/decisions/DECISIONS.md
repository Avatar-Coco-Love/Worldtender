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

## World and story
- **D-003** Scenario 1 gets a new name; "Tidewright" is the owner's Emergent Arcade game. Not taken: keep Tidewright.
- **D-010** The player is a hired restorer on contract. Not taken: returning native; lone volunteer; no backstory.
- **D-011** Story is light and found in the world. Not taken: almost none; a full story thread.
- **D-012** Old machines of a past civilization pumped the ocean out. Not taken: natural disaster; a mystery; decide later.
- **D-013** A small drone companion that may need repairing, plus a radio voice in some moments. Not taken: radio
  only; no companion.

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

## Tools
- **D-034** (Claude-led, Proposed; owner may change) Dev tools are a lazy-loaded in-game panel with 12 tabs, plus
  standalone gallery and sound pages that can be published as Artifacts for art review. Every dev action is a sim
  command. Not taken: a minimal cheat menu only; a separate dev-only app outside the game build.

## Archived
- D-035 to D-041 (answered in PR 1 and the camera and base conversation) moved word for word to
  `archive/decisions-2026-12.md`.
- D-052 and D-053 (Builds 7 and 8: test reporter, service worker and smoke) moved there word for word in PR 14.
- D-048 to D-051 (co-op, Pip) and D-056 (asset viewer v1) moved there word for word in PR 15.
- D-027 to D-033 (scope and scenarios) moved there word for word in PR 16.

## Answered 2026-12-12 (owner, look mock-ups)
- **D-054** Look: **realistic and smooth** (mock-up A on the looks page). Smooth-shaded terrain with fine detail
  (sand ripples, rock grain) from code-made textures, soft shadows, reflective water, haze, drifting dust, a sky
  gradient. Still all made in code. A quality setting keeps phones at frame rate. Supersedes D-004's "low-poly,
  flat colours". Not taken: B smooth without detail; C soft painted; D faceted low-poly (the M1 scaffold).
- **D-055** Camera: zooming moves smoothly between the isometric overview (zoomed out) and a low close view behind
  the character (zoomed in), with perspective and visible horizon there. Refines D-038/D-039 (spin, tilt, reset,
  no first person all stay). Not taken: isometric only; close view only.

## Owner rule 2026-12-12 (asked in conversation)
- **D-057** On "continue", the main conversation briefs a fresh background subagent for **every** PR, even a batch
  of one, and checks each result itself (keeps the main context small, and makes several PRs per conversation
  easier). Owner's call. Supersedes the "over 1 PR" condition in `CLAUDE.md`. Not taken: subagents only when a
  batch has more than one PR (the old rule); the main conversation builds each PR itself, using subagents only for
  wide reading.

## Design 15 (Claude, M1 wrap-up, M2 spec in `systems/map.md`)
- **D-058** (Claude-led, Proposed) Maps are a readable JSON recipe (shape steps, biome rules, zone polygons) baked
  into the grid at load; heights on tile corners; the grid is plain data in `sim/grid.ts`, baked by `world`, drawn
  by `render` in 32×32-tile chunks with props instanced per chunk. Not taken: baked layers committed as base64
  (unreadable diffs); a heightmap image (no asset files); a hand-typed number grid (128² numbers); the grid in
  `world` (pathing and flooding in `sim` could not read it).
- **D-059** (Claude-led, Proposed) M2 order: map, walk, camera spin/tilt/reset, dev tools T3, then reveal and zones;
  the explorer's new look whenever the owner picks (Q-014). The questions that shape reveal and zones (Q-015,
  Q-016) get two PRs to come back, so nothing stalls. Not taken: the roadmap's three big steps (step 2 held
  character, pathing and the whole camera); T3 last in M2 (pathing and flooding would be debugged blind).
- **D-060** (Claude-led, Proposed) Walking is sim commands (`moveTo`, `walk`) with a player id; A* on the tile
  grid with 8 neighbours, slope cost, a step limit and line-of-sight smoothing; render interpolates between ticks.
  Not taken: a navigation mesh (more code, no gain on a grid); free physics movement (not deterministic for bots
  and co-op); walking in render only (bots and co-op could not see it).

## Owner answers to Design 15 (2026-12-13, all the recommended options)
- **D-061** (Q-014) The explorer's look: Claude builds 3 code-made mock-ups in the asset gallery; the owner picks.
  Not taken: work suit, slim light suit, diving-style suit chosen blind.
- **D-062** (Q-015) Unwalked land stays visible; only the map fills in, finds show once found. Not taken: dust haze; dark.
- **D-063** (Q-016) Locked zones end at natural barriers a later stage opens. Not taken: fast suit drain; invisible edge.
- **D-064** (Q-017) Map 256 m (128 tiles of 2 m), walk 3 m/s. Not taken: 384 m; 512 m.

## Build 16 (Claude, M2 step 1: map format and terrain chunks)
- **D-065** (Claude-led, Proposed) `groundAt` is a Catmull-Rom fit through the tile corners (smooth, exact at every
  corner); the mesh samples it. Props are one `InstancedMesh` per chunk and shape variant (3 rock, 3 coral, 1
  pebble); a coral head is one merged mesh. Steep faces turn to rock per pixel and the sand ripples and tint fade
  there. Not taken: bilinear heights (a crease at every tile edge); a B-spline (misses the corners); one unique
  merged rock mesh per chunk (no shape reuse); full triplanar rock grain (+20 % frame time in software GL, unseen
  at overview).
