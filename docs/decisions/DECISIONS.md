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
- D-073 and D-074 moved word for word to `archive/decisions-2026-12.md`.

## Owner answers to Design 25 (2026-12-14, all the recommended options)
- D-075 to D-078 moved word for word to `archive/decisions-2026-12.md`.

## Build 26 (Claude, M3 step 2: build mode, placing, moving)
- D-079 moved word for word to `archive/decisions-2026-12.md`.

## Build 27 (Claude, M3 step 3: modules, door, power, cutaway)
- **D-080** (Claude-led, Proposed) Pieces join where openings face across one tile edge (`sim/modules.ts`); a
  link is a connected group of finished pieces. Finished floors are walkable; `grid.walls` (a bit per tile side)
  walls every outer edge but joints and doors; unfinished pieces still block whole. Snap: the nearest spot within
  one tile, at the chosen turn or a quarter more. The door part: 2 metal, instant, added to the piece's refund.
  Cutaway: the link's roofs to 0, camera-facing walls to 15 % (fade 0.25 s). Not taken: door as a placed piece;
  walls as blocked tiles (rooms would shrink to 1×1 inside); cutaway of the one room only.

## Build 28 (Claude, M3 step 4: power reach, storage, auto-deposit)
- **D-081** (Claude-led, Proposed) Power and storage are `sim/power.ts` and `sim/storage.ts`. A link with a power
  unit (output 10) reaches every other link with a piece within 12 m (nearest source wins; no hopping on) and
  pieces take their draw in turn (own pieces by id, then reached links nearest first: shelter 3, storage 2,
  corridor 1); one over budget stays dark. A storage room holds 120; standing in any piece of its link puts the
  pack away each tick (first room first); costs come from the pack, then the storage of a base you are in or
  within 2.4 m of; a refund that will not fit goes to storage. A door swallowed by a joint moves out: if a link
  has a door only in joined openings, the new piece gets one in its free opening farthest from its joints. Not
  taken: power hopping link to link (one unit could light a whole map); a deposit only on the step in (rooms
  built later would not fill); a bought door to unseal (a trap for new players).
