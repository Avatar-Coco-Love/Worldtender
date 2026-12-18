# Free build (M3 extras, Builds 36 and 37)

A place to build anything, at once, for free: to try layouts, test the building rules and enjoy the base for its
own sake. Owner's calls (2026-12-16): a **title screen choice** with **its own world** (D-090); **no costs, instant
building, survival meters off** (D-091); a **Random base** button (D-092). Details below are Proposed (D-094),
Claude-led unless marked Shared. The dev cheat (`setFreeBuild`, Map tab "Free build") stays as it is.

## § Build 36 (0.3.36): free build mode
**Title screen** (`src/ui/title.ts`): `showTitle(parent, version, onStart)` becomes
`onStart(mode: 'story' | 'free')`. Two buttons, stacked, the same width (≥ 200 px), each ≥ 52 px high:
- **Start** (the amber one, as today; Enter and the first focus stay on it) → `'story'`.
- **Free build** below it: outlined in amber, transparent fill, same text size; no extra lines (keep the title
  clean). Key: F on the title.

**The world** (`src/sim/state.ts`):
- `GameState.mode: 'story' | 'free'` (new; `createState` sets `'story'`). A sim command
  `{ type: 'startFree', player }` is accepted **only before the world first runs** (`tick === 0` and
  `!running`): it sets `mode = 'free'`, `freeBuild = true` and reveals the whole map for every player (reuse
  `revealAll` from `sim/reveal.ts`). Any later `startFree` is refused (returns false). Not a dev command: it does
  not set `devUsed`.
- So the two worlds never meet: the page builds one world; the choice on the title decides which it is before the
  first tick, and a reload returns to the title with a fresh world. There is no "back to title" button yet
  (comes with saves, M5.4).
- Same map (`test`), spawn, nodes and zone barriers as the story world. Gathering still works (harmless; the
  pack is useful once costs return in the story world).
- `freeBuild` already makes placing, doors, ladders and windows cost nothing and finish at once
  (`sim/build.ts`); moving and take-down work as today (take-down refunds what was paid: nothing).
- Survival (M4 onwards): every survival step checks `survivalOn(t) = t.mode === 'story'`; in free build meters
  never drain and the meter strip is hidden (spec in `survival.md`).
- Turning the dev cheat off in a free world is refused (`setFreeBuild` with `on: false` when `mode === 'free'`).

**HUD and build mode** (`src/main.ts`, `src/ui/`):
- A small badge **"Free build"** at the top left (pill, 12 px text, ≥ 44 px tap area not needed: it is a label),
  clear of the safe area and the pack strip.
- The build tray's cost line reads **"Free"** instead of the costs (the cards stay the same); "Building ..."
  never shows because nothing waits.
- `window.__wt.state.mode` is readable for tests; dev "Free build" button shows "Free build: on" and is disabled
  in a free world.

**Tests (fail on the old code first):** `startFree` sets mode, freeBuild and the seen grid, only at tick 0;
refused after a step; a free world places a shelter with `built: 1` and an empty `paid` while the pack is empty;
the story world still needs the stone; `setFreeBuild off` refused in free. **Smoke** (`tools/smoke-free.mjs`):
tap Free build, open build mode, place a shelter, a corridor and an upper room on an empty pack, all finished at
once; the badge shows; one shot at 390 × 844. Check: hidden page then shown, 320 × 568 title layout.

## § Build 37 (0.3.37): the Random base button (built, D-098)
- **Button** "Random base" (≥ 44 px), left column above Build, shown only in a free world and outside build mode.
  Key: N. Each tap sends `{ type: 'randomBase', player }`; refused unless `mode === 'free'`.
- **Sim** (`src/sim/prefab.ts`, pure): `randomBase(t, world, player)` builds pieces with the same rules a player
  has (`siteProblem`, `snapSite`, `doorTarget`, `ladderTarget`, the window rule), all finished (`built: 1`,
  `paid: {}`). Seed: `hash(map seed, salt 'prefab', t.prefabs)`; `t.prefabs` (new, starts 0) counts taps, so
  each tap gives a new base and the same world gives the same sequence.
- **Recipe** (`src/data/prefabs.json`, Proposed, numbers in data):
  1 shelter (its door comes with it) · 1 power unit · 1–3 corridors · 1–2 storage rooms · 1 room upstairs on a
  shelter or storage room, with a ladder in the room under it · 1–3 windows · a door on 0–1 more outer opening.
  Order: shelter at the centre; then grow by corridors from random free openings, a room at each corridor's far
  end (power unit first); then upstairs, ladder, windows, doors. A piece that does not fit is skipped.
- **Where:** centres on a ring 8–16 m from the explorer: every ring tile, tried in seeded order (up to 160; was
  24 random ones, too few at the sloped spawn, D-098); the first centre with the whole recipe wins, else the
  biggest base of ≥ 4 pieces (the shelter must fit). All pieces must end in one link (`linksOf`).
  Earlier bases stay: a tap adds another (take pieces down to clear; dev "Clear buildings" clears all).
- **None fits:** nothing is built; the note reads "No room here: try open ground".
- **Shown:** the note "Random base: 7 pieces" for 3 s (game time, B-029). The camera does not move.
- **Tests:** same seed → same base; 50 seeds on the test map: every base legal by the rules above, one link,
  has shelter, power, corridor, storage, an upper room with a ladder; refused in story; a crowded spot gives the
  note. Smoke: free world, tap Random base twice, two separate bases, one shot at 390 × 844.

Build 56 furnishes the Random base's Room; Build 59 makes the recipe a working kit (`base-freedom.md`, D-128).

## § Saves (M5.4, spec now so the two never mix)
- One save **per mode**: keys `wt.save.story` and `wt.save.free` (try/catch, as every `localStorage` use). Each
  save carries `mode`; the loader refuses a save whose `mode` differs from the key.
- The title shows **Continue** / **Start** for the story and **Free build** opens the free save if one exists
  (a small "New" beside it starts over, with a confirm).
- Nothing from a free world ever reaches the story world: no shared pack, storage, buildings or unlocks.
  Telemetry and balance stats leave free worlds out (as `devUsed` worlds).

## Open (Owner or Shared, ask once 36–37 are played)
- Unlocks: free build offers every blueprint; once M4+ adds blueprints that unlock later, does free build show
  them all (recommended) or only those unlocked in the story?
- A flat empty map for free build instead of the test map (later, once there is a Scenario 1 map).
