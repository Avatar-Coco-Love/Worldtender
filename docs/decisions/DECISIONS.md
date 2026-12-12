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
- **D-004** Isometric-style fixed camera (not true top-down), low-poly, flat colours. *Look superseded by D-054;
  camera by D-038 and D-055.*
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

## Scope and scenarios
- **D-027** Free, no ads for now; money and store builds decided later (Q-006). Not taken: paid store build;
  supporter extra; paid only.
- **D-028** Scenario 1 takes about 5–8 hours. Not taken: 2–4 h; 10–20 h.
- **D-029** Every stage needs thresholds on all three restoration meters. Not taken: water only; combined score.
- **D-030** Contract perks carry over between scenarios. Not taken: nothing; gear and blueprints.
- **D-031** Scenarios unlock in order. Not taken: any order; first then any.
- **D-032** Keep playing after a scenario's ending. Not taken: world archived (view only).
- **D-033** Future scenario ideas: frozen world, scorched forest, poisoned marsh, shattered sky.

## Tools
- **D-034** (Claude-led, Proposed; owner may change) Dev tools are a lazy-loaded in-game panel with 12 tabs, plus
  standalone gallery and sound pages that can be published as Artifacts for art review. Every dev action is a sim
  command. Not taken: a minimal cheat menu only; a separate dev-only app outside the game build.

## Archived
- D-035 to D-041 (answered in PR 1 and the camera and base conversation) moved word for word to
  `archive/decisions-2026-12.md`.
- D-052 and D-053 (Builds 7 and 8: test reporter, service worker and smoke) moved there word for word in PR 14.

## Answered 2026-12-12 (owner, co-op)
- **D-048** Co-op is planned from M1 and ships in M8, after solo. Supersedes D-025's "far-future" line. Not taken:
  in the first release; build it early (M2-M3).
- **D-049** Join codes through one tiny free server the owner sets up (may also serve Q-012). Not taken: a free
  public matchmaker; copy-paste codes with no server.
- **D-050** Up to 4 players per world. Not taken: 2; up to 8.

## Answered 2026-12-12 (owner, Pip)
- **D-051** Pip has two modes once the tech for it exists: **following** (scout: flies ahead, finds salvage, scans,
  warns of floods and storms, reaches spots you can't) and **attached** to your suit (lamp, scanner cone, a small
  oxygen or power buffer, faster gathering). You trade seeing far for being stronger close up. Owner's idea. Not
  taken: carry vs. hand tool; safe vs. exposed (can be knocked offline).

## Answered 2026-12-12 (owner, look mock-ups)
- **D-054** Look: **realistic and smooth** (mock-up A on the looks page). Smooth-shaded terrain with fine detail
  (sand ripples, rock grain) from code-made textures, soft shadows, reflective water, haze, drifting dust, a sky
  gradient. Still all made in code. A quality setting keeps phones at frame rate. Supersedes D-004's "low-poly,
  flat colours". Not taken: B smooth without detail; C soft painted; D faceted low-poly (the M1 scaffold).
- **D-055** Camera: zooming moves smoothly between the isometric overview (zoomed out) and a low close view behind
  the character (zoomed in), with perspective and visible horizon there. Refines D-038/D-039 (spin, tilt, reset,
  no first person all stay). Not taken: isometric only; close view only.

## Build 14 (Claude, M1 step 5, dev tools T2)
- **D-056** (Claude-led, Proposed) Asset viewer v1: a catalog of code-made models (`src/render/asset-catalog.ts`)
  with per-category triangle and draw-call budgets and seven light presets as JSON in `src/data/`. The viewer has
  its own renderer (in the dev panel's Assets tab and on `tools/gallery.html`, a second Vite page); thumbnails come
  from a short-lived second renderer. Hand-rolled orbit (drag, pinch, wheel, arrow keys). Later T2 parts (compare,
  colourblind and greyscale, animation scrubber, footprint, scale figure, place in world) wait for models that need
  them. Not taken: drawing in the game's own renderer (disturbs its camera and shadow maps); three's OrbitControls
  addon (no pinch-to-zoom tuning, a 1 kB win at most); thumbnail image files (no asset files rule); the whole T2
  list in one PR.

## Owner rule 2026-12-12 (asked in conversation)
- **D-057** On "continue", the main conversation briefs a fresh background subagent for **every** PR, even a batch
  of one, and checks each result itself (keeps the main context small, and makes several PRs per conversation
  easier). Owner's call. Supersedes the "over 1 PR" condition in `CLAUDE.md`. Not taken: subagents only when a
  batch has more than one PR (the old rule); the main conversation builds each PR itself, using subagents only for
  wide reading.
