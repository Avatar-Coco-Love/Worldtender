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

## Archived since Design 15
- Moved word for word to `archive/decisions-2026-12.md`, under their PR headings: D-058 to D-064 (Design 15 and
  its answers), D-068 to D-070 (Builds 19, 21, 22), D-071 to D-084 (Q-018, Builds 24 to 29, Design 25 and its
  answers, the owner taking the recommendations, Audit 30), D-085 (step 5 stacked floors; the rules live in
  `systems/floors.md`), D-086 (Hotfix 31) D-087 (Build 32, step 5a as built; moved in PR 33) and D-088 (Build 33, step 5b as built; moved in PR 34).

## Build 34 (Claude, M3 step 5c: the window, `systems/floors.md`)
- **D-089** (Claude-led looks and code; mechanics Shared, the recommended option per the owner's "I will take all
  of your recommendations for now", Proposed) (1) A window is stored on its piece in blueprint terms
  (`Building.windows`: a side and the tile along it, like an opening), so it moves and turns with the piece; paid
  into `paid`, refunded with a take-down. (2) It goes in any finished piece on either floor, corridors too, in a
  **plain wall side**: not an opening (free, joined or with a door), no window yet, not facing another piece on the
  same floor. A move that turns one toward a piece leaves it (it looks at a wall; nothing breaks). (3) Aim: tap a
  tile; the wall sides of that tile, from inside or from the tile outside, are the choices: valid first, then
  those facing the camera; ⟳ / T steps through them. (4) Still a wall for walking; looks only until M4 daylight.
  (5) Look: a 1.3 × 1.0 m pane (sill 0.95 m, head 1.95 m) in an orange frame with a sill that sticks out, pale
  blue-grey at 30 %, no shadow; its ghost is the door ghost cut to pane size. (6) The tray's cards scroll sideways,
  each ≥ 60 px wide. Not taken: windows stored as map edges (would need moving with the piece); a window filling a
  whole wall (3 tiles for 2 stone, and loses the opening rule); ground-floor only (upstairs is where the views
  are); two rows of cards (a taller tray hides the base); smaller card text (under 11 px is hard to read).
