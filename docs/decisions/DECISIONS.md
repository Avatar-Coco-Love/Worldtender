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
- **D-061** (Q-014) The explorer's look: Claude builds 3 code-made mock-ups in the asset gallery; the owner picks.
  Not taken: work suit, slim light suit, diving-style suit chosen blind.
- **D-062** (Q-015) Unwalked land stays visible; only the map fills in, finds show once found. Not taken: dust haze; dark.
- **D-063** (Q-016) Locked zones end at natural barriers a later stage opens. Not taken: fast suit drain; invisible edge.
- **D-064** (Q-017) Map 256 m (128 tiles of 2 m), walk 3 m/s. Not taken: 384 m; 512 m.

## Build 18 (Claude, M2 step 3: camera spin, tilt and reset)
- **D-067** (Claude-led, Proposed) Spin and tilt are view state in the camera rig (never sim, never saved); tilt is
  the overview's angle (30°–60°, default 35.5°) and fades into the close view's fixed low angle; Reset eases spin
  and tilt (not zoom) back the short way in 0.4 s. Gestures: whichever of spread 12 px, turn 6° or shared vertical
  travel 12 px is passed first, relative to its threshold, locks until a finger lifts; the deciding motion counts.
  Twist turns the ground with the fingers; right-drag grabs the ground (drag right turns it anticlockwise); drag up
  flattens. Not taken: easing spin toward a target (lags under the fingers); Reset also zooming out (zoom has
  its own buttons); switching gesture mid-touch (the jitter D-038 rules out).

## Build 19 (Claude, M2 step 4: dev tools T3, the Map tab)
- **D-068** (Claude-led, Proposed) Dev commands (`setWaterLevel`, `sim/dev.ts`) work on the title screen too, hold
  the level within the ground range ± 2 m, and set `state.devUsed`. The Map tab paints one pixel per tile on a 2D
  canvas (no second renderer); a tile's walk cost is the mean cost factor of its open straight steps; flooded
  tiles are tinted blue on every layer but Depth. "Look here" holds the camera on a tile until the explorer walks.
  Chunk borders are one line set (one draw call, only while the flag is on). Not taken: dev commands only while
  playing (the panel opens on the title too); walk cost from a full A* flood (slow, and the step cost already
  says how hard a tile is); a 3D mini-map render (a second renderer on a phone).

## Build 21 (Claude, M2 step 5: reveal and zones)
- **D-069** (Claude-led, Proposed) The seen map is a bit grid per player (`sim/reveal.ts`), filled in a 24 m radius
  each time the explorer reaches a new tile. A locked zone is a per-zone flag on the grid (`grid.closed`); its tiles
  are not standable, so taps and held keys stop at its edge. The test map's Salt Flats starts closed behind a
  rockfall: 3 boulders (1.5–3.1 m, the last on top) on each closed tile touching open ground; drawn as 3 instanced
  shapes, rebuilt only when a zone opens or closes. Dev: `revealAll` and `setZoneOpen` commands; Map tab Seen layer.
  Not taken: seen state in a byte per tile (8× the size to save); zone locks in `GameState` (every path query would
  need a new argument; saves store the open list either way, M5); one barrier mesh merged per zone (no shape reuse).
