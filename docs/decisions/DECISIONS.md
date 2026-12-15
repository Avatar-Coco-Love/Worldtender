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

## Design 15 (Claude, M1 wrap-up)
- D-058 to D-060 moved word for word to `archive/decisions-2026-12.md`.

## Owner answers to Design 15 (2026-12-13, all the recommended options)
- D-061 to D-064 moved word for word to `archive/decisions-2026-12.md`.

## Build 19 (Claude, M2 step 4: dev tools T3, the Map tab)
- D-068 moved word for word to `archive/decisions-2026-12.md`.

## Build 21 (Claude, M2 step 5: reveal and zones)
- D-069 moved word for word to `archive/decisions-2026-12.md`.

## Build 22 (Claude, M2 step 6: explorer mock-ups)
- D-070 moved word for word to `archive/decisions-2026-12.md`.

## Owner answer to Q-018 and Build 24 (2026-12-14)
- D-071 and D-072 moved word for word to `archive/decisions-2026-12.md`.

## Design 25 (Claude, M3 steps 2–4 spec in `systems/build-mode.md`)
- **D-073** (Claude-led, Proposed) Build mode layout: a 56 px Build button bottom left (key B); the camera eases to
  zoom 0.25; grid lines within 24 m; valid footprints soft teal, blocked ones amber and hatched with a one-line
  reason; a bottom tray of three 72 px cards (right column in landscape) showing have / need; a 45 % ghost with
  48 px ✓, ✗ and turn (key T) buttons; drag lifts after 10 px; arrow keys move a selected building. Not taken: a
  Build button in the right-hand zoom column (crowded, off the thumb); a full-screen blueprint menu (hides the site).
- **D-074** (Claude-led, Proposed) M3 cut check: nothing cut; every step serves "Touch first" or "Terrain rewards
  planning". The window part moves from step 3 to step 5 (it only matters once rooms have walls to look through
  from several floors). Not taken: keeping it in step 3 (a bigger slice); moving it to IDEAS (D-041 is Confirmed).

## Owner answers to Design 25 (2026-12-14, all the recommended options)
- **D-075** (Q-020) The starter blueprints are a shelter, a storage room and a power unit (working names; they set up
  steps 3–4). Not taken: shelter, storage room, workshop; shelter, power unit, beacon.
- **D-076** (Q-021) The pack pays on confirm, the explorer builds for 4 s, moving is free, a take-down refunds in
  full. Not taken: the same but it appears at once; moving costs a little material.
- **D-077** (Q-022) Rooms are 3×3 tiles (6 m) with an opening on each side. Not taken: 2×2 tiles (4 m); sizes that
  differ by room type.
- **D-078** (Q-019) Gathering keeps D-072's numbers (pace, 30-piece pack) for now. Not taken: twice as fast, half
  as much per spot; a slot per kind; a 50-piece pack. Q-023 and Q-024 stay open.

## Build 26 (Claude, M3 step 2: build mode, placing, moving)
- **D-079** (Claude-led, Proposed) Building is `sim/build.ts`; footprints mark `grid.blocked` so walking and A* go
  round. Any idle explorer within 2.4 m of an unfinished building works on it, so walking off pauses it and coming
  back resumes it (no task to restart). A site needs every tile in the map, open, dry, a corner spread ≤ 1.2 m, no
  building, node or player on it, 4 m from the spawn. A take-down refunds what was paid (free-built: nothing).
  The bar under the pack readout shows the work ("Building shelter"). Not taken: a build errand that ends when
  you walk off (you would have to tap the site again); a separate ring under the explorer (the readout bar
  already reads as progress); footprints that do not block (walking through walls).
