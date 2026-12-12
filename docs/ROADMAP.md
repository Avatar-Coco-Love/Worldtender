# Roadmap

Seven milestones (Confirmed, from the original spec), each ending with a playable build on GitHub Pages. Steps are
PR-sized and **Proposed**: a Design PR refines the next 3–5 before they're built. Each step leaves something playable.

## M1 Scaffold (0.1.x)
1. Vite + TypeScript + Three.js project, Vitest, `VERSION`, an empty isometric scene, Pages workflow, docs-size and
   version/changelog tests, `window.__wt`.
2. PWA basics (manifest, service worker, code-drawn icon), the playtest Artifact pipeline, a Playwright smoke test.

## M2 Map (0.2.x)
1. Test map format and loader in `world`; terrain chunks rendered from heights and biomes.
2. Character (low-poly, code-made) with tap/click-to-move and pathing; WASD; camera follow; pinch/wheel zoom.
3. Map reveal (fog of war) and zone boundaries.

## M3 Gather and build (0.3.x)
1. Resource nodes, auto-gather on tap, the pack, node regrowth.
2. Build mode overlay and placement on the grid; three starter blueprints; move by drag.
3. Power: auto-links to nearby nodes; storage and auto-deposit.

## M4 Survival (0.4.x)
1. Suit charge and beacons; HUD v1 (four meters).
2. Food and water production; habitat safe zone.
3. Health, waking at the last beacon, the dropped pack.
4. Day/night cycle with lights.
5. Workshop crafting v1 (suit battery, filter).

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

## M7 First full scenario (0.7.x → 1.0)
1. Stages 4–6: wade, boat, dive, pressure gear, storm surges, reefs and caves, the final machine and ending.
2. Telemetry and feedback button; privacy page.
3. Accessibility settings; photo mode.
4. Balance pass with seeded bots (incl. a novice bot) and real players.
5. PWA install polish and a performance pass on a real mid-range phone.
6. Contract perk for finishing; keep playing after the ending.

## After 1.0
Scenario select and Scenario 2 (from `scenarios/future.md`), store builds and money (Q-006), procedural maps.

## Debt
(none yet)
