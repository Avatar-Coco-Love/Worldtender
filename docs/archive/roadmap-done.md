# Roadmap: finished milestones, word for word (grep only)

Moved from `ROADMAP.md` in Design 35.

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

## Owner batch 41–46 (D-102 to D-105): before M4 step 2
The owner's ask: better pathfinding and movement, faster walking for now, full camera turning, drag-and-snap
placing, building on uneven ground. M4 step 2 (water and food) is Next up again after 46.
41. Build: pathfinding (a tap ahead never turns the explorer round, B-031) + 2× walk speed and a dev speed slider.
42. Build: camera: one-finger drag on the right half turns and tilts, full 360° spin, wider tilt, close view too.
43. Build: left-half joystick walk + a walk-options setting (tap to walk and others, Claude's pick).
44. Build: placing: drag the ghost, magnet snap to another piece's opening, two-finger twist turns it 90°.
45. Design: spec for building on slopes (level + foundation fill, automatic support legs, the "needs support,
    +cost" sign) and playtest screenshots of 41–44.
46. Build: slopes slice 1 (`systems/slopes.md`, D-110 to D-113): bands, support legs, the support sign and cost
    (done in PR 46). Slices 2 (level a little) and 3 (braces, steps between floors, a novice bot) come after M4 step 2.

## Moved in Audit 50 (from ROADMAP.md)
## M3 Gather and build (0.3.x): done
Steps 1–5 (PRs 24, 26–29, 32–34) moved word for word to `archive/roadmap-done.md` (Design 35). Specs:
`systems/build-mode.md`, `systems/floors.md`. Two owner extras close 0.3.x, spec `systems/free-build.md` (D-090 to D-092):
6. Free build mode: a title screen choice, its own world, no costs, instant building, no meters (Build 36, done).
7. The Random base button in free build: a new seeded base near the explorer per tap (Build 37, done).

## Owner batch 41–46: done (PR 46)
Moved word for word to `archive/roadmap-done.md`. Slopes slices 2 (level a little) and 3 (finish) come
after M4 step 2 (`systems/slopes.md` § Slices).

## Moved in Build 52 (from ROADMAP.md)
## Owner batch 49–52: touch and camera (owner's answers 2026-12-17, D-118, D-119)
49. Forgiving taps and the action button (Build 49, done). 50. Audit: touch targets and camera (done; findings
for 51 in `systems/controls-ui.md` § Camera).
51. Camera slice 1: follow behind me + view presets (done, D-121). 52. Camera slice 2: the camera settings panel
(follow on/off, speeds, invert; edits `wt.camera`) + auto-zoom indoors (spec: `systems/controls-ui.md` § Camera).
Then M4 step 3 slice 1 (health from hazards).

## Moved in Build 52 (from ROADMAP.md, M4 Survival steps 1–2)
1. Suit charge and beacons; HUD v1 (four meters), in two slices:
   1a. Suit charge, the base field and the HUD meter strip (Build 38, done in PR 38).
   1b. The Beacon building and its field; low-charge warnings (Build 39, done in PR 39). Audit 40 done.
2. Food and water production; habitat safe zone, in two slices:
   2a. Water and food meters go live (drain, low/empty slow-downs); the habitat (shelter) refills them as the safe
       zone (Build 47, done in PR 47; spec § Build 47 in `systems/survival.md`).
   2b. The tap and the ration (Build 48, done in PR 48; spec § Build 48, D-117).

## Moved in Design 55 (the owner batch section as it stood after Build 54)
## Owner batches 49–56: touch, camera, walking in a base, base freedom (D-118, D-119, D-122)
49–51 done (moved to `archive/roadmap-done.md` in Build 52). 52. Solid walls and furniture: the explorer has a
body (Build 52, done, D-123). 53. The base catalogue page (Build 53, done, D-124;
`npm run catalogue`). 54. Camera slice 2: settings panel + indoor zoom (Build 54, done, D-127).
55. Design: base freedom step 1 spec + the feature map page (D-126). Then M4 step 3 slice 1 (health from hazards).
**Base freedom (D-122b, D-125), in steps, each playable:** 1. rooms start empty; place real objects inside (storage,
generator, water unit, food store, bed, lights…); themed rooms come with theirs; water and food refill from objects,
power from solar panels and a generator; Random base places a working kit; the Shelter's fate is Q-028. 2. more room
shapes (big hall, round room, tall room, stairs, glass panels), rooms link into bigger spaces; 3. optional small
pieces (single walls, floors, roofs), later.
