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
- The list of what moved between Design 15 and Build 46 (D-054, D-055, D-058 to D-064, D-068 to D-111) moved word
  for word to `archive/decisions-2026-12.md` in Build 52; every entry is there under its PR heading.

## Archived since Build 41 (word for word in `archive/decisions-2026-12.md`)
- D-102 to D-105 (owner batch 41–46; D-103's words are quoted in `systems/slopes.md`); D-110, D-111 and D-114
  (slopes, Confirmed; rules in `systems/slopes.md`); D-115 to D-117 (Builds 46–48 as built; rules in
  `systems/slopes.md` and `systems/survival.md`).

## Build 49: hard-to-tap things and the camera (owner's answers, 2026-12-17)
- **D-119** Camera (Confirmed, owner): the owner picked all four, **follow behind me**, **view preset buttons**, a
  **camera settings panel** and **auto-zoom indoors**: "if they work well together, implement them in a manner that
  seems appropriate, high quality". Built in two slices (51: follow and presets; later: panel and indoor zoom).
  Not taken: picking only one of them.
- D-118 (Build 49, the forgiving tap and the action button; rules in `controls-ui.md`) and D-120 (Audit 50, the
  tap's reach on the ground) moved word for word to `archive/decisions-2026-12.md` in Build 51.

## Build 51: camera slice 1
- D-121 (follow behind me and the view presets, as built; rules in `controls-ui.md`) moved word for word to
  `archive/decisions-2026-12.md` in Build 52.

## Owner's answers 2026-12-17: walking in a base and base-building freedom
- **D-122** (Confirmed, owner): (a) the walking fix (solid walls and furniture, the explorer has a body) goes ahead
  of camera slice 2. (b) Base-building freedom "like The Planet Crafter or Subnautica" is built **in steps**, each
  leaving something playable: step 1 place furniture and machines anywhere inside rooms (beds, lockers, lights,
  plants, workbench…); step 2 more room shapes (big hall, round room, tall room, stairs, glass panels); step 3
  optional small pieces (single walls, floors, roofs) later. Not taken: a full snap-together piece kit now (a large
  rework that replaces rooms); more room types only (least freedom inside rooms). The originality rule holds: genre
  mechanics only, our own pieces, names and look. (c) A picture catalogue page of every base piece, what is inside
  it, its cost and what Random base uses, kept up to date.

## Build 52: solid walls and furniture
- **D-123** The explorer is a circle of `bodyRadius` 0.4 m (the drawn model's shoulders and arms; torso 0.28 m,
  hands 0.54 m). Walls are solid where they are drawn (`walls` in `blueprints.json`, which the view reads too), a
  doorway keeps its two posts; furniture is data (`solids` per blueprint, rectangles or circles; storage `crates`
  are solid while shown) and the view draws each item from the same numbers (a test holds every drawn vertex inside
  its solid). The stick pushes the body out of solids in 0.1 m pieces, so it slides along walls and round corners;
  a step across a tile edge still needs the old tile rules. Routes use each tile's clear point, check a clear line
  between tiles near solids and when smoothing, and a tap inside a solid ends at the nearest clear spot in its tile.
  A ladder tile is kept clear (furniture or crates over it are left out, and not drawn). The storage room's boxes
  and crates moved into its corners so all four openings stay walkable. A step between two finished ground floors
  ignores the terrain under them (B-047). Claude-led. Not taken: a thicker tile-edge wall for a point walker (no
  furniture, no sliding round posts); a nav-mesh (a large rework); furniture as whole blocked tiles (too coarse
  for 2 m tiles); a 0.3 m body (arms poke through walls) or 0.5 m (doorways too tight).
