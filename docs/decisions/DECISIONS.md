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
- **D-004** Isometric-style fixed camera (not true top-down), low-poly, flat colours.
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

## Answered 2026-12-12 (owner, open-questions round)
- **D-042** (Q-002) Twist directions: **creatures remember you** (wildlife you helped return reacts to you), **water
  is a danger too** (rising water can flood your own base, so placement matters), **a mystery to uncover** (salvage
  logs slowly reveal why the sea was drained). "Worlds connect" is parked until Scenario 2. Details: Design PRs.
- **D-043** (Q-003) Scenario 1 is **The Dry Deep**. Not taken: Second Tide, Brinewake, Empty Basin.
- **D-044** (Q-004) The radio voice is **one person, Wren**. Not taken: the contracting company, a guild, the world
  itself; names Marlow, Ines.
- **D-045** (Q-004) The drone is **Pip**. Not taken: Skiff, Moth, no name yet.
- **D-046** (Q-005) Research station **in**: spend materials and time on upgrade tiers of known blueprints. Not
  taken: study samples for new blueprints; out; decide later.
- **D-047** (Q-010) Water rises in **small announced steps** within a stage. Not taken: only at stage changes;
  smooth and continuous.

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

## Build 7 (Claude, M1 Scaffold step 1)
- **D-052** Tests print through a small custom Vitest reporter (`tests/reporter.ts`): one line per failure and a
  count. Repo checks (docs size, code lines, sim purity, version) are plain Vitest tests over files. Type-only dev
  dependencies `@types/three` and `@types/node` join Vite, TypeScript and Vitest (no runtime effect). Not taken:
  Vitest's built-in "dot" reporter (prints full diffs and stacks); a separate Node check script outside Vitest;
  ESLint `no-restricted-imports` for sim purity (another dev dependency).

## Build 8 (Claude, M1 Scaffold step 2)
- **D-053** The service worker is generated by a ~20-line Vite plugin from `src/pwa/sw-source.ts` (precache list
  and version baked in). The smoke test uses Playwright without making it a dependency: pre-installed locally, and
  CI runs `npm install --no-save playwright@1.63.0` plus `playwright install --with-deps chromium`. Not taken:
  `vite-plugin-pwa`/Workbox (new dev dependencies, far more than needed); a hand-written `public/sw.js` (cannot
  know hashed file names or the version); Playwright as a dev dependency; no smoke in CI.
