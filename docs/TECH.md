# Tech

## Stack (Confirmed, D-002)
TypeScript, Vite and Three.js. Installable as a PWA. Deployed to GitHub Pages by a GitHub Actions workflow on every
push to `main`. This is a deliberate change from the owner's other games (plain JS, no build step): a real 3D
isometric view makes rising water over terrain the centrepiece the pillars ask for, and types help a large sim.
Tests: **Vitest** for `sim`/`world`/`data`; a Playwright smoke test (headless Chromium is pre-installed in cloud
sessions) for the built game.

## Modules
Built so far: `sim` (state, the map grid, players, pathing), `world` (seeded noise, map recipe bake, prop scatter),
`render`, `input` (camera zoom/spin/tilt, tap-to-move, walking keys), `ui`, `pwa`; the rest arrive with their milestone.

| Module | Responsibility |
| --- | --- |
| sim | Pure game logic: water level, meters, power, survival, weather, day/night, events, creatures, stage checks, the tick. **No Three.js, no DOM.** |
| world | Map data loading, tile grid, height and flood queries |
| render | Three.js scene, camera (isometric overview ↔ close view, D-055), terrain chunks, water plane, instanced buildings, lights for night |
| input | Touch, mouse and keyboard: tap-to-move, build mode, pinch/wheel zoom, shortcuts |
| ui | HUD and menus as an HTML/CSS overlay |
| pwa | Service worker source and registration (offline play, install) |
| audio | Web Audio synthesis: effects, ambience, music |
| data | Scenario packs (map, stages, weather, events, creatures) plus blueprints, gear and resources as JSON |
| save | Autosave to localStorage with `SAVE_FORMAT` and upgrade steps |
| dev | Dev tools (`systems/devtools.md`): small always-on boot (log, frame times, ways in); the panel is its own lazy chunk; the asset gallery is a second page (`tools/gallery.html`) |
| telemetry | Anonymous play stats and the feedback button (no personal data; privacy page) |

## Rules
- `sim` is deterministic: a fixed-step tick, seeded RNG with a separate salt per draw. Bots and tests drive it headless.
- Co-op-ready (D-048): players are a list, every world change is a sim command with a player id, saves keep world
  and per-player state apart. Details: `systems/coop.md`.
- Every model and texture generated in code (D-054): smooth shading, code-made detail textures (normal maps),
  a few shared materials, instancing for repeats. A quality setting (low/high) scales shadows, detail and pixel ratio.
- No asset files except tool-generated `share.png` and app icons.
- Three.js is the only runtime dependency (D-002). Dev dependencies (Vite, TypeScript, Vitest) are fine.
- Debug handle `window.__wt`; dev tools in every build (skip stage, set meters, spawn, weather, time of day).
- `VERSION` constant shown on the title screen; must match the top `CHANGELOG.md` entry, `package.json`,
  `package-lock.json`, the `PROGRESS.md` counter and the newest `LOG.md` entry (test-checked). Bump with
  `npm run bump -- x.y.z`. `tests/repo-rules.test.ts` also checks INDEX, D-/Q- references, one dependency, no asset files.

## Map data
- Grid of tiles (128 × 128 to start). Each tile: height, biome, optional resource node.
- Flooded = water level above tile height; water depth = level − height. Plain data so a generator can produce it later.
- Hand-authored maps: a readable JSON recipe of shapes and rules, baked into the grid at load (D-058; format in
  `systems/map.md`). The grid is plain data in `sim/grid.ts` so pathing and flooding stay in `sim`.
- Built (PR 16): `src/data/maps/<id>.json` → `world/map-load.ts` → `sim/grid.ts`; `groundAt` is a Catmull-Rom fit
  through the corners (D-065), shared by the mesh, props and (later) feet. Shapes use metres from the map centre;
  spawn and zones use tiles. The water height is `state.water.level`.
- Built (PR 17): `sim/path.ts` (A*) and `sim/walk.ts` (players, `moveTo`/`walk`); sim never imports `data`, so the
  caller passes `movement.json`'s numbers in. Bots and tests send commands with `window.__wt.command()`.
- Built (PR 19): dev commands live in `sim/dev.ts` (`setWaterLevel`); they run on the title screen too and set
  `state.devUsed`. PR 21 adds `revealAll` and `setZoneOpen`.
- Built (PR 21): each player's seen map is a bit grid (`sim/reveal.ts`); `grid.closed` (per zone) is the one part
  of the grid that changes in play. Both join the save in M5 (`SAVE_FORMAT`).
- Built (PR 24): `world/nodes.ts` places nodes from the recipe's `nodes` rules; `sim/gather.ts` (`gatherAt`, the
  pack, regrowth) takes its numbers from `data/resources.json` via `World.gather`. `state.nodes` and each
  player's `pack` join the save in M5 too (no save yet, so no `SAVE_FORMAT` change now).

## Performance (Confirmed targets)
- 60 fps on a mid-range phone, safe fallback to 30.
- Terrain built in chunks; rebuild only chunks whose flooded state changes. The water is a plane moved in height.
- Measure on a throttled CPU before deciding; a real mid-range phone check in M7.

## Playtests
`vite build` output is published as a private Artifact (multi-file publish of `dist/`) so the owner can play a PR on
the phone before merging; same link every time.
- `npm run playtest`: builds, copies `dist/` to `playtest/` (gitignored), retitles `index.html` "Worldtender playtest",
  adds the `claude:search` meta, drops the manifest link, and prints the files to publish (relative to `playtest/`).
  The service worker never registers inside the Artifact's sandboxed frame.
- `npm run smoke`: builds, serves `dist/` on port 4178, and plays the start at 390×844 in headless Chromium
  (version, Start, canvas, tick, offline reload, sandboxed iframe). Playwright is pre-installed locally; CI installs
  it for this step only (D-053). Never add it to `package.json`.
  Smoke checks wait for a state (poll, `waitForFunction`), never a fixed time: CI's software WebGL runs the game
  slower than real time (PR 17's W check failed in CI after 700 ms).
- `npm run frametime`: median and p95 frame time at 390×844, CPU throttled 4× (CDP), both qualities, both zoom ends.
  Headless Chromium draws WebGL in software, so compare builds with it; it is not a phone's frame rate.
- PWA: `public/manifest.webmanifest`; icons from `node tools/make-icons.mjs` (run by hand, output committed);
  `dist/sw.js` is generated at build time from `src/pwa/sw-source.ts`, cache named by `VERSION`.
