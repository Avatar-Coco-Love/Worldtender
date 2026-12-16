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
  as built) and D-054, D-055 (look and camera; the rules live in `TECH.md` and `controls-ui.md`), moved in Design 35.

## Answered 2026-12-16 (owner, relayed while asleep; Design 35)
- **D-090** Free build is a **title screen choice** ("Free build" next to the normal game) with **its own world**,
  kept apart from the real game; saves (M5.4) keep one per mode. Owner's call. Not taken: a settings toggle in the
  same world; both.
- **D-091** In free build **everything costs nothing and is built at once; survival meters are off**. Owner's call.
  Reuses the sim's `freeBuild`. Not taken: no cost but normal build time; costs kept with a full refilling pack.
- **D-092** A **"Random base" button** in free build builds a new seeded base near the explorer (shelter, power,
  corridors, storage, a room upstairs, doors, ladder, windows as they fit); tap again for another. Owner's call.
  Not taken: free build always opens with one; random bases in the main game too (story, Owner area, later).
- **D-093** The batch goes on to **start M4 Survival on Claude's recommended numbers**; the owner takes all
  recommendations for now (as at Audit 30): Shared picks go ahead on the recommended option, are logged, and
  can be changed with one line. Owner's call.

## Design 35 (Claude-led and Shared on the recommendation per D-093; all Proposed)
- **D-094** Free build details (`systems/free-build.md`): `GameState.mode` set by a `startFree` command before
  the first tick (one page, one world); same test map, whole map revealed, barriers kept; the dev cheat stays and
  cannot be turned off in a free world; a "Free build" badge; Random base: a seeded recipe from data built with
  the player's own rules, ring 8–16 m, earlier bases stay, key N; saves keyed `wt.save.story` / `wt.save.free`.
  Not taken: a second "free" map (none exists yet); a back-to-title button now (comes with saves); a random base
  replacing the last one (the owner said "another"); free build reusing the story world's buildings.
- **D-095** Q-008 survival numbers (Shared): meters 0–100, start full; suit −0.3/s outside a field, +4/s inside;
  water −0.14/s, food −0.08/s, refills 5/s at the habitat; health only from hazards; ≤ 25 warns and slows ×0.85
  (food, water), empty slows ×0.6, never kills except health. Not taken: a harsher set (suit ≈ 2 min, starving
  hurts health: punishes short phone sessions, against the "light pressure" Confirmed line); a softer set
  (suit ≈ 15 min: never felt on the test map).
- **D-096** M4 step 1 order and shape (Shared): two slices, **suit charge + base field + the four-meter strip**
  (38), then **the Beacon** (39); a base's field is 8 m round a powered link, a beacon's 10 m with its own cell;
  the strip is four small bars top left with icons and letters, the three later meters dimmed until their slice.
  Not taken: beacons first (nothing to show without the meter); food and water before beacons (the roadmap order
  and suit charge is Confirmed first); only the live meter on the HUD (the owner could not judge the layout);
  beacons needing power (no outposts far from base).

## Build 36 (Claude-led, Proposed; change any with one line)
- **D-097** Free build as built: `startFree` in `sim/mode.ts` (with `survivalOn`); `command` stays void, a refused
  `startFree` changes nothing. Title: Free build amber outlined, 200 px wide like Start; key F. Badge: amber pill
  (12 px), top left; the dev badge covers it in dev mode. Cards read "Free" only in a free world (the story's dev
  cheat still shows costs). Not taken: `command` returning a refusal flag (every caller); badge under the pack.
