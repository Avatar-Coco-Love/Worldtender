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

## Archived since Build 49 (word for word in `archive/decisions-2026-12.md`)
- D-118 to D-121 (taps and the camera; D-119 Confirmed, owner: follow, presets, a settings panel, auto-zoom indoors,
  in two slices; rules in `controls-ui.md`); D-122 (Confirmed, owner: walking fix first, base freedom in steps, the
  catalogue; steps in `ROADMAP.md`); D-123 (solid walls and furniture as built; `sim/solids.ts`); D-124 (Build 53,
  the base catalogue page, `npm run catalogue`); D-127 (Build 54, the camera panel and indoor zoom as built; rules in
  `controls-ui.md`) and D-126 (Confirmed, owner: our own version of every kind of system the genre has; the map
  is `FEATURES.md`), moved in Design 55.

## Owner's answers 2026-12-17 (2): what a base holds
- **D-125** (Confirmed, owner) (a) "There should be nothing in the rooms unless the player puts it there; an empty
  space to start with." A **blank** room: the player chooses its use by placing objects. **Themed** rooms (a
  storage room, a power room) come with functional, usable objects for their purpose already placed (real objects,
  the same ones a player can place), not decoration. Rooms can be expanded by linking new pieces into one bigger
  space (like The Planet Crafter: the genre mechanic only, our own pieces). Not taken: one plain room only; room
  types that work with nothing inside. (b) Power: solar panels (on roofs or open ground; day/night later) plus a
  generator placed inside a room. Not taken: panels only; generator only. (c) Water and food refill from objects
  placed in any room (a water unit, a food store or bed area), not from the room itself. Not taken: any closed room
  refills. (d) Random base places a **working kit** of real objects: storage, power (panels and/or generator), water
  and food, a beacon outside, a tap, plus lights; everything works ("it needs to place real usable objects within
  the base"). Not taken: packed; bare minimum. Open for Design 55: the Shelter's fate (Q-028).

## Design 55: base freedom step 1 and the feature map
- **D-128** (Proposed; mechanics Shared, built on the recommended options while the owner is away; change any with
  one line) Base freedom step 1, spec `systems/base-freedom.md`: the Shelter becomes the empty **Room** (Q-028 a);
  **objects** (water unit, food store, bed, lamp, locker, generator) are placed inside finished rooms on a 0.5 m
  grid with quarter turns, keep doorway lanes and the ladder clear, are solid, and work within 1.5 m; themed rooms
  are a Room plus a kit of ordinary objects (storage: 3 lockers; power: generator and lamp), costing the sum; a
  solar panel is a building on open ground that joins a link within 12 m; water and food objects need no power
  (Q-029 a) and the generator no fuel (Q-030 a). Order: Builds 56 to 59 (slices in the spec), Audit 60, then
  health from hazards (planned right after Design 55; its home refill moves to the bed, so it would be redone).
  Not taken: free placement (fiddly by thumb); fixed slots per room (too little freedom); objects that snap to
  walls only; the Shelter kept as a living room (Q-028 b); health first.
- **D-129** (Claude-led) The feature map for D-126: the table lives in `docs/FEATURES.md` (35 kinds, status
  built / planned / new / skip, all Proposed); `npm run features` (`tools/feature-map.mjs`, pure part
  `feature-map-page.mjs`, tested) writes one self-contained page with Keep / Change / Skip per row, kept on the
  device, and "Copy my picks"; published as a private Artifact. Not taken: a hand-made Artifact only (drifts from
  the docs); a doc with no page (hard to tick on a phone).
