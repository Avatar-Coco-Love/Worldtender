# Dev tools

Claude leads (Reins: tools). Everything here is **Proposed** unless marked; the owner can change any line.
Confirmed already: dev tools ship in **every build**, including the live site (original spec, `SCOPE.md`).

## Why so many
Every model, texture and sound is made in code, so there is no art folder to browse. The dev tools are where we
*see* the game's parts: the owner reviews art and sound here, playtests skip ahead here, and bugs get reproduced here.

## Opening and safety
- Open: add `?dev` to the URL, tap the version number 5 times on the title screen, or press the backtick key.
- Phone: a bottom sheet with tabs (thumb reach). PC: a dock on the right. A small **DEV** badge shows while on.
- Lives in `src/dev/`, loaded only when opened (its own Vite chunk), so normal play starts just as fast.
- Every dev action is a **sim command**, the same commands bots use, so each one is testable and works headless.
  `sim` never imports dev code.
- A save touched by a dev action is marked "dev used"; telemetry and balance stats leave it out.
- A dev action never breaks a save: it goes through the same rules as play (refunds, relocation, upgrades).

## The tabs
1. **Play (cheats).** Sliders for the four survival meters and the three restoration meters; set or skip stage;
   set water level; give materials and gear; unlock all blueprints; reveal the map; teleport (tap the map);
   no-drain mode; time-of-day slider; game speed 0×–8×; pause and step one tick; knock a machine offline or repair
   all; fall to zero health (tests waking at a beacon and the dropped pack).
2. **Asset viewer.** Every code-made model as a thumbnail grid, by category: terrain tiles, buildings (each upgrade
   tier), machines (on / off / offline / flooded), creatures, character, drone, gear, props, effects, UI icons.
   Pick one for a turntable view with:
   - the real game camera or a free orbit; zoom; side-by-side compare of two assets;
   - lighting presets: day, dusk, night, dust storm, fog, rain, underwater;
   - wireframe, triangle and draw-call count, a **budget bar** that turns red over budget;
   - grid footprint and bounding box, the character beside it for scale;
   - its palette swatches, plus colourblind (three types) and greyscale previews;
   - an animation scrubber, and a seed slider for models with random variants;
   - "place in world" to drop it next to the player.
   Also a **palette page**: every shared material and colour with contrast checks against the UI and water.
   A standalone **gallery page** (`/tools/gallery.html`, same code) loads fast and can be published as its own
   Artifact, so the owner can review the look on the phone and comment per asset (look is Owner reins).
3. **Sound board.** Every synthesized sound with play, its parameters, a waveform; a variant seed; the music
   layers as a mixer (which layers play at which Life level); ambience per zone and weather; a level meter so
   sounds stay even; mute by category. Also a standalone page, like the gallery.
4. **Map.** Layer views: height, biome, zones, resource nodes, revealed area, water depth, walk cost, power links,
   beacon and safe range. A **water-level slider** previews flooding at every stage and lists the buildings that
   would be relocated. Chunk borders, with a flash when a chunk rebuilds. Tap a tile to inspect it.
5. **Data.** Browse every JSON pack (blueprints, materials, stages, weather, events, creatures, lines) with
   validation errors listed. Edit a number live for this session and "copy change" to paste into a PR or the inbox.
   A **text-fit check**: every line at the narrowest phone (320 px) and the largest text size.
6. **Sim.** Tick count and timing; meter graphs over time; the event queue with countdowns; the weather timeline;
   every creature and its behaviour state; the power network; an **economy view** (each material made and used per
   minute); stage-gate progress with a time estimate; the seeded-random draw log by salt.
7. **Saves.** Slots; quick snapshots and restore; diff two snapshots; export and import (file and text code);
   **fixtures**: a save from each old version, loaded in one tap to test upgrades; save size; wipe.
8. **Replay and bots.** Record seed + inputs and replay them exactly (bug repro). Run bots (novice, steady,
   explorer) in the browser: watch one at speed, or run many seeds headless with one line per result and a
   comparison with the last run.
9. **Performance.** Frame-time graph, sim ms vs render ms, draw calls, triangles, geometries, memory where the
   browser shows it, long-frame log; quality switches (pixel ratio, shadows, render scale) to test the 30 fps fallback.
10. **Layout.** Phone frames (320×568, 360×740, 390×844, 412×915, landscape, tablet, desktop); a touch-target overlay
    (red under 44 px); safe-area insets; text size; reduced motion; colourblind filters over the whole game; a
    **UI gallery** with every banner, dialog, toast and HUD state (low meters, night, storm) and a screenshot button.
11. **Log.** Warnings and errors with the game state at that moment; a timeline of what happened; **copy bug report**
    (version, seed, device, last 50 log lines, replay) in the format `docs/inbox/` expects.
12. **Flags.** Feature flags hide half-built features from normal play; experiments switch here.

## Build order (the tools track; each lands with the milestone that needs it)
| Step | With | What |
| --- | --- | --- |
| T1 | M1 | Panel shell, opening, DEV badge, flags, log and errors, performance overlay (built, PR 12) |
| T2 | M1–M2 | Asset viewer v1 (grid, turntable, lights, budgets, palette) and the gallery page (v1 built, PR 14) |
| T3 | M2 | Map layers, tile inspector, water-level slider (spec: `map.md` step 4; built, PR 19); walk speed (PR 41) |
| T4 | M3 | Give, unlock, reveal, teleport; data browser with validation |
| T5 | M4 | Meter sliders, time, speed, step; saves tab with snapshots and export |
| T6 | M5 | Stage and water skip; save fixtures; replay recording |
| T7 | M6 | Weather, events and creature spawns; sim inspector; sound board |
| T8 | M7 | Bots in the browser, layout lab, copy bug report |

## Built (T1, PR 12)
`src/dev/boot.ts` (always loaded: log capture, frame times, ways in, `wt.dev` keeps dev mode across reloads, `?dev=0`
leaves it) and `panel.ts` + `tab-*.ts` (own chunk). Flags are data (`src/data/flags.json`), stored in `wt.flags`.
T1 tabs change no game state, so no sim commands yet; "dev used" save marks arrive with saves (M5).
`window.__wt.dev`: `open()`, `close()`, `leave()`, `flags`, `log`, `perf`, `loaded`.

## Built (T2 v1, PR 14)
`src/render/asset-catalog.ts` lists every model (seabed tile, pool water, explorer, rock, pebble, coral, dust) with
stats; budgets in `src/data/asset-budgets.json`, light presets in `src/data/light-presets.json`. `src/dev/viewer*.ts`
draws it in the **Assets** tab and on `tools/gallery.html` (`window.__wtGallery`: `select`, `setLight`, `state`).
`npm run gallery` writes `gallery-out/` to publish as its own Artifact. PR 22: explorer mock-ups group (with a
side-by-side), a plain note line per asset, a Front button. Still to come in T2 (as models arrive):
compare two, colourblind and greyscale previews, animation scrubber, footprint, scale figure, place in world.

## Built (T3, PR 19)
`src/dev/tab-map.ts` (UI) and `map-draw.ts` (pure painting and the inspector's lines); the first dev sim command,
`setWaterLevel` (`src/sim/dev.ts`); the `chunkBorders` flag (`src/render/chunk-borders.ts`). Tabs read the game
through `ctx.game` and change it only with `send`. `view.lookAt`, `view.focus()`, `view.chunkInfo()`. To come:
revealed area (M2 step 5), nodes (M3), power and beacon range (M3–M4), buildings to relocate (M3).

## Tests
Each dev command has a sim test. The Playwright smoke test opens every tab once and fails on any console error.
