# Roadmap

Seven milestones (Confirmed, from the original spec), each ending with a playable build on GitHub Pages. Steps are
PR-sized and **Proposed**: a Design PR refines the next 3–5 before they're built. Each step leaves something playable.

## M1 Scaffold (0.1.x)
1. Vite + TypeScript + Three.js project, Vitest, `VERSION`, an empty isometric scene, Pages workflow, docs-size and
   version/changelog tests, `window.__wt`, a bare title screen showing `VERSION`.
2. PWA basics (manifest, service worker, code-drawn icon), the playtest Artifact pipeline, a Playwright smoke test.
3. Look v1 (D-054, D-055): the scaffold scene in the realistic look (smooth terrain, sky, haze, shadows, detail
   normal maps, reflective water), the zoom from overview to close view, a low/high quality setting; frame time
   measured on a throttled CPU at both settings.
4. Dev tools T1: the panel shell, opening, flags, log, performance overlay (`systems/devtools.md`).
5. Dev tools T2: asset viewer v1 and the gallery page (the owner's art review tool).

## M2 Map (0.2.x): spec in `systems/map.md` (Design 15, D-059)
1. Map format (a readable recipe baked at load, D-058), grid in `sim`, terrain chunks with instanced props. Done (PR 16).
2. Walk: tap/click-to-move with pathing, WASD, camera follow, a findable explorer at overview (D-060). Done (PR 17).
3. Camera: 360° spin, small tilt, reset (D-038); gestures that never fight each other. Done (PR 18).
4. Dev tools T3: the Map tab (layers, tile inspector, water-level slider, chunk borders). Done (PR 19).
5. Map reveal and zone boundaries (D-062, D-063). Done (PR 21): rockfall barrier; dust wall and dry waterfall
   barriers wait for a map that needs them; the seen grid and open zones are saved with M5 step 4.
6. Explorer look: 3 code-made mock-ups in the asset gallery (D-061); the owner picks, then it goes in game. Done
   (mock-ups PR 22; the owner picked A, D-071; in game PR 23).

## M3 Gather and build (0.3.x)
1. Resource nodes, auto-gather on tap, the pack, node regrowth. Done (PR 24, D-072): working names; node amounts
   and packs join the save with M5 step 4; deposit to storage comes with step 4; names and looks wait on the owner.
2. Build mode overlay and placement on the grid; three starter blueprints; move by drag. Done (PR 26, D-075 to
   D-079); spec `systems/build-mode.md`. Saves of buildings wait for M5 step 4.
3. Modules snap together: corridor, door part, linked power; the cutaway when inside (D-040, D-041). Done (PR 27,
   D-080); B-020 fixed with it.
4. Power: auto-links to nearby nodes; storage and auto-deposit. Done (PR 28, D-081); B-021 and B-022 fixed with it.
5. Stacked floors: stairs/ladders and the floor switch; the window part (moved from step 3 in Design 25). Spec
   `systems/floors.md` (Audit 30, D-085): 5a stack and switch (PR 32, D-087), 5b ladder (PR 33, D-088), 5c window
   (PR 34, D-089). Done.
- Readability fixes from the Design 25 playtest (B-017 to B-019): done in Build 29 (D-083).

## M4 Survival (0.4.x)
1. Suit charge and beacons; HUD v1 (four meters).
2. Food and water production; habitat safe zone.
3. Health, waking at the last beacon, the dropped pack.
4. Day/night cycle with lights.
5. Workshop crafting v1 (suit battery, filter).
6. Sound v1: the synth engine and the first effects (gather, build, warning); sound board page.

## M5 Scenario 1 water (0.5.x)
1. Water level system and the three meters; stage checks with three-meter gates.
2. Flood warnings with the waterline marker; relocation with refund and downtime.
3. Stages 1–3 content; the drone found and repaired; radio voice lines.
4. Save and load with `SAVE_FORMAT`; settings.
5. **Learn step:** share Stages 1–3 with real players (D-006). Their feedback shapes M6–M7.

## M6 Weather, events and life (0.6.x)
1. Weather system (dust storm, rain, fog), weighted by progress.
2. Events framework with announcements; first calm and first hostile event.
3. One calm creature (tend, produce, follow to habitat) and one hostile creature (raids, offline machines, repair).
4. Defenses (repeller, light, barrier) and the defensive pulse.
5. Creature journal; habitats and breeding.
6. Ambience per zone and weather; adaptive music layers that grow with Life.

## M7 First full scenario (0.7.x → 1.0)
1. Stages 4–6: wade, boat, dive, pressure gear, storm surges, reefs and caves, the final machine and ending.
2. Telemetry and feedback button; privacy page.
3. Accessibility settings; photo mode.
4. Balance pass with seeded bots (incl. a novice bot) and real players.
5. PWA install polish and a performance pass on a real mid-range phone.
6. Contract perk for finishing; keep playing after the ending.

## Tools track
Dev tools T3–T8 land with the milestone that needs them (table in `systems/devtools.md`), as part of that
milestone's steps or as their own small PR.

## Ideas
`IDEAS.md` lists candidate features tagged v1? / later / maybe. One the owner pulls into v1 gets a step here.

## M8 Co-op (D-048 to D-050)
1. Design PR: shared resources, guests, lobby flow (`systems/coop.md` Open list).
2. The tiny join server and its setup steps for the owner; join codes on the title screen.
3. Two players over WebRTC, host-authoritative; then up to 4 and a phone performance pass.

## After 1.0
Scenario select and Scenario 2 (from `scenarios/future.md`), store builds and money (Q-006), procedural maps.

## Debt
- One 534 KB bundle (133 KB gzip): split three into its own chunk so it stays cached across deploys (Audit 10).
- The scene redraws every frame even when nothing moves: render on change once Look v1 adds animation (Audit 10).
  Look v1 animates the water every frame, so this stays until a still scene needs saving battery.
- Quality defaults to high everywhere: pick it from the first seconds' measured frame time when nothing is stored,
  once a real phone has been measured (M7) (PR 11).
- Steep faces have no rock grain of their own (full triplanar cost +20 % HQ frame time in software GL, PR 16).
  Try a cheaper side lookup after the real-phone check (M7).
- The sim has no pause flag for a hidden page; add one with saves (M5.4) (Audit 10).
- The Map tab repaints its overlay (chunk lines, explorer dot, pick) every frame while open; repaint on change (Audit 20).
- A route keeps going when the water rises over it (dev slider now, floods in M5): re-path on a level change (Audit 20).
- At the overview a hill can hide the explorer and its ring (the ring is depth-tested); fade the hill or draw the ring
  on top when the camera is lifted or tilted low (Audit 20).
- The Map tab's sticky layer row takes half the body at 320×568; a layer dropdown could replace it there (Audit 20).
- Paid items (PR 16's draw calls; B-017 to B-019, fixed in Build 29) moved word for word to
  `archive/roadmap-debt.md` (Audit 30).
- Audit 30: build mode works out the ghost (snap tries up to 18 sites) twice a frame (`frame` and `canPay`), and
  the HUD's base line asks for the nearby base every frame; cheap now, cache per frame if build mode shows in a
  frame-time check.
- Audit 30: costs and the base line use the nearest finished piece within reach (`baseNear`); standing between a
  link without storage and one with it, the nearer one wins and storage is not counted. Prefer a link with storage.
- Audit 30: opening build mode stops the explorer (a held-key stop), so a walk to an unfinished site ends there and
  the work pauses until it walks back. Stop only a held direction, not a tap route.
- Audit 30: a door that moves out on its own (`keepDoorOut`, D-081) is free; take-down refunds only what was paid,
  so nothing is gained, but moving pieces about can add doors. Fine until doors cost more than 2 metal.
