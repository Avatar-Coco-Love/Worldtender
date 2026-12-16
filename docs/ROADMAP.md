# Roadmap

Seven milestones (Confirmed, from the original spec), each ending with a playable build on GitHub Pages. Steps are
PR-sized and **Proposed**: a Design PR refines the next 3–5 before they're built. Each step leaves something playable.

## M1 Scaffold (0.1.x) and M2 Map (0.2.x): done
Their steps moved word for word to `archive/roadmap-done.md` (Design 35). M2 spec: `systems/map.md`.

## M3 Gather and build (0.3.x): done
Steps 1–5 (PRs 24, 26–29, 32–34) moved word for word to `archive/roadmap-done.md` (Design 35). Specs:
`systems/build-mode.md`, `systems/floors.md`. Two owner extras close 0.3.x, spec `systems/free-build.md` (D-090 to D-092):
6. Free build mode: a title screen choice, its own world, no costs, instant building, no meters (Build 36, done).
7. The Random base button in free build: a new seeded base near the explorer per tap (Build 37, done).

## Owner batch 41–46 (D-102 to D-105): before M4 step 2
The owner's ask: better pathfinding and movement, faster walking for now, full camera turning, drag-and-snap
placing, building on uneven ground. M4 step 2 (water and food) is Next up again after 46.
41. Build: pathfinding (a tap ahead never turns the explorer round, B-031) + 2× walk speed and a dev speed slider.
42. Build: camera: one-finger drag on the right half turns and tilts, full 360° spin, wider tilt, close view too.
43. Build: left-half joystick walk + a walk-options setting (tap to walk and others, Claude's pick).
44. Build: placing: drag the ghost, magnet snap to another piece's opening, two-finger twist turns it 90°.
45. Design: spec for building on slopes (level + foundation fill, automatic support legs, the "needs support,
    +cost" sign) and playtest screenshots of 41–44.
46. Build: slopes slice 1 (`systems/slopes.md`, D-110 to D-113): bands, support legs, the support sign and cost.
    Slices 2 (level a little) and 3 (braces, steps between floors, a novice bot) come after M4 step 2.

## M4 Survival (0.4.x): spec `systems/survival.md` (Design 35, D-093 to D-096)
1. Suit charge and beacons; HUD v1 (four meters), in two slices:
   1a. Suit charge, the base field and the HUD meter strip (Build 38, done in PR 38).
   1b. The Beacon building and its field; low-charge warnings (Build 39, done in PR 39). Audit 40 done.
2. Food and water production; habitat safe zone.
3. Health, waking at the last beacon, the dropped pack.
4. Day/night cycle with lights.
5. Workshop crafting v1 (suit battery, filter).
6. Sound v1: the synth engine and the first effects (gather, build, warning); sound board page.

## M5 Scenario 1 water (0.5.x)
1. Water level system and the three meters; stage checks with three-meter gates.
2. Flood warnings with the waterline marker; relocation with refund and downtime.
3. Stages 1–3 content; the drone found and repaired; radio voice lines.
4. Save and load with `SAVE_FORMAT`; settings. One save per mode: story and free build never mix (`systems/free-build.md`).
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
- Paid items (PR 16's draw calls; B-017 to B-019, fixed in Build 29; Audit 40's build mode stop) moved word for
  word to `archive/roadmap-debt.md`.
- Audit 30: build mode works out the ghost (snap tries up to 18 sites) twice a frame (`frame` and `canPay`), and
  the HUD's base line asks for the nearby base every frame; cheap now, cache per frame if build mode shows in a
  frame-time check.
- Audit 30: costs and the base line use the nearest finished piece within reach (`baseNear`); standing between a
  link without storage and one with it, the nearer one wins and storage is not counted. Prefer a link with storage.
- Audit 30: a door that moves out on its own (`keepDoorOut`, D-081) is free; take-down refunds only what was paid,
  so nothing is gained, but moving pieces about can add doors. Fine until doors cost more than 2 metal.
- Audit 40: a powered link's ring is its bounding box grown by 8 m (D-100), but the field is 8 m round each piece:
  in the empty corner of an L-shaped base the ring says "inside" while the suit drains. Draw the union's outline,
  or shrink the box, before players lean on rings (M4 step 2 or the real-phone check).
- Audit 40: `Player.lastBeacon` keeps the id of a beacon that was taken down. M4 step 3 (waking there) must check
  it still stands, or take-down clears it.
- Audit 40: while the low note shows, `meters.ts` reads two bounding boxes a frame to dodge the pack strip; cheap
  now, cache them on resize and pack changes if a frame-time check shows it. The field is worked out twice a tick in
  a field and once a frame for the rings: 0.05 ms at 64 pieces (measured), fine.
- Audit 40: rings show in build mode in a free world too, where no meter runs: a hint of what a beacon does, or
  noise? Ask with the free build feedback.
- Design 45 playtest, for Audit 50: B-034 (shadows as black pits from overhead), B-035 (ring an oval on slopes),
  B-036 (`buildMode.check` free, the tapped ghost "in the way").
