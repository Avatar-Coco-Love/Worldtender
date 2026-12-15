# Log (one entry per PR; read the tail only)

PRs 0 to 20 moved word for word to `archive/log-2026-12.md`.

## PR 23 / 0.2.23 (2026-12-14): Build 23, owner answers from the inbox: explorer A goes into the game
- What changed: inbox notes (explorer pick; breath and rockets) brought in from their side branches, acted on, and
  deleted. Q-018 answered: A, the sturdy work suit (D-071); Q-018 moved word for word to the answered archive.
  `explorerModel` (`render/props.ts`) now builds mock-up A; the old stand-in is gone from the code (git history).
  B and C stay in the gallery; its group is now "Explorer mock-ups (A picked, D-071)". The breath and rocket ideas
  were already filed (`IDEAS.md` §15, `s1-drained-ocean.md`, `future.md`) and `package-lock.json` already matched
  VERSION (checked by `version.test.ts`): nothing to redo.
- Observed: 390×844 shot (scale 1) of A walking close up, then standing. The explorer went from 2,452 to 9,284
  triangles (budget 10,000), 5 draw calls either way (budget 8). Frametime (software GL, 4× throttle), overview/
  close, origin/main → 0.2.23 in the same session: low 117/83 → 133/83 ms, high 650/417 → 750/417 ms (7 frames at
  high overview: noise; this machine ran slower today than in PR 21). Tests: `explorer-mockups.test.ts` new case
  "the game walks mock-up A" (failed on the old code: 2,452 triangles != 9,284); 105 in all. Smoke 103, unchanged
  (the walk, freeze/resume and gallery checks pass with A). No B-xxx bugs.
- Claude-led picks: A goes in as built (merged per material): today's walk only turns and bobs the whole body, so
  no separate limbs are needed yet; limbs get split when a walk cycle is designed. Old stand-in removed rather than
  kept in the gallery. PR 19's log entry and D-068 moved word for word to the archive (caps).

## PR 24 / 0.3.24 (2026-12-14): Build 24, M3 step 1: resource nodes, gather on tap, the pack, regrowth
- What changed: `world/nodes.ts` places nodes per chunk from the test map's new `nodes` rules (98 on the test map:
  43 stone, 25 metal scrap, 30 fibre; one of each within 25 m of the spawn). `sim/gather.ts`: `gatherAt` walks to
  1.7 m short of a node, faces it and takes one unit per `gatherSeconds` into the player's pack (30 units in all)
  until the node is empty or the pack full; nodes regrow a unit per `regrowSeconds`. Numbers in
  `data/resources.json`. `render/node-models.ts` + `node-view.ts`: one instanced mesh per kind (3 draw calls +
  shadows), shrinking as a node empties. `ui/pack-hud.ts`: top-centre readout with a gather bar. Taps on a node
  (30 px or its drawn size) gather; other taps walk. Dev: `fillPack`, `emptyPack`, `regrowAll`; Map tab dots; the
  three node models in the asset gallery (props, within budget). Q-019 queued (pace and pack size).
- Observed: 390×844 shots (scale 1): the three kinds read apart at mid zoom; at first they were too small beside
  the 2 m explorer (scaled 1.7–2.1×, metal given a leaning panel for height). Frametime (software GL, 4× throttle),
  overview/close, origin/main → 0.3.24 in the same session: low 133/100 → 133/100 ms, high 683/450 → 633/383 ms
  (8–12 frames at high: noise). Tests: `gather.test.ts` (12; 117 in all) failed on the old code (no `sim/gather`);
  bots over 12 seeds: the steady bot fills the pack within 4 sim minutes on every seed, the novice never breaks
  capacity or node bounds. Smoke 110 (+7): all nodes drawn in 3 kinds, a tap on a node gathers, readout, walking
  ends it, cheats. No save exists yet, so no `SAVE_FORMAT` change. No B-xxx bugs.
- Claude-led picks: D-072 (all numbers Proposed, Q-019); colours stone `#a7a9a3`, scrap `#a0603c`, fibre
  `#b7a463`; empty node at 35 % size, 0.12 m lower; work pulse 6 % at 9 rad/s; HUD wording ("Pack n / 30",
  "Gathering …", "Pack full", "Nothing left here", "Can't reach that"); Map tab dot colours. PR 20's log entry and
  D-069 moved word for word to the archive (caps).

## PR 25 / 0.3.25 (2026-12-14): Design 25, M3 step 1 playtest and the spec for steps 2–4
- What changed: `systems/build-mode.md` (new, in INDEX) specifies step 2 (build mode, grid placing, three starter
  blueprints, drag to move), step 3 (snapping rooms and corridor, door part, links, cutaway) and step 4 (power
  reach, storage, auto-deposit), each a playable slice with Proposed defaults. Q-019 rewritten with options;
  Q-020 to Q-024 queued (blueprints, paying and build time, room size, power reach, auto-deposit). ROADMAP M3
  notes and three Debt lines. No gameplay code.
- Observed (Playwright, 390×844 and 844×390, scale 1): the overview is about 9 px per metre, so the 2 m explorer
  is ~17 px and nodes 10–20 px. Tapping the nearest node (15 m off) gathers at once in both orientations; the pack
  readout (123×62 px) clears the nodes. Bugs: B-017 (the explorer hides the node it gathers at the overview,
  11 px apart), B-018 (nodes read as scenery at the overview: stone like salt and pebbles, fibre like tufts,
  scrap near the suit's orange), B-019 (an emptied node looks like a pebble). Up close all three read well.
- Claude-led picks: D-073 (build mode layout), D-074 (nothing cut; the window part moves to step 5); valid-tile
  numbers (1.2 m height spread, 4 m from spawn) and the step 2 costs (Proposed). PRs 21–22's log entries and
  D-070 moved word for word to the archive (caps).

## PR 26 / 0.3.26 (2026-12-15): Build 26, M3 step 2: build mode, placing, moving
- Inbox: the owner answered Q-019 to Q-022 with the recommended options: D-075 to D-078, questions moved word for
  word to `archive/questions-answered.md`, build-mode.md lines marked Confirmed. Q-023, Q-024 stay open.
- What changed: `sim/build.ts` (`placeAt`, `moveBuilding`, `takeDown`; `state.buildings`; footprints fill
  `grid.blocked`, which `standable` reads, so A* goes round). `data/blueprints.json`: three 3×3 blueprints and the
  numbers. `render/building-models.ts`, `building-view.ts` (foundations, scaffold, ghost, tinted footprint, grid
  lines), `thumbs.ts` (card pictures from the game's renderer). `ui/build-ui.ts` + `input/build-input.ts`: the
  flow of D-073. Dev: `setFreeBuild`, `clearBuildings` (Map tab); a Buildings group in the asset gallery.
- Observed: 390×844 and 844×390 shots (scale 1): the tray first covered the view controls (lifted them 190 px)
  and in landscape the ghost buttons sat on the pack readout (held below it). Tests 125 (+8 in `build.test.ts`,
  6 of them failed on the old code); smoke 129 (+19, `smoke-build.mjs`: button, grid, tap–pick–✓ places, pack
  pays 12, built in 4 s, a spot on the shelter refuses, a drag moves it, Take down refunds 30, B leaves).
  Frametime (software GL, 4× throttle) overview/close: low 133/100 ms, high 650/433 ms (as PR 24). No save yet, so
  no `SAVE_FORMAT` change. **B-020:** scenery props (dead coral, tufts) are render-only and poke through a building
  placed on them (fix with step 3: hide props under footprints).
- Claude-led picks: D-079 (auto-resume, blocking, site rules, refund what was paid); models: shelter a panelled
  cabin under a vault, storage a ribbed box with a shutter, power unit a platform with a generator, two panels and
  a lamp mast; colours hull `#d9d4c8`, `#b9ae98`, panels `#27405a`, trim the suit orange, foundation `#8a8178`,
  scaffold `#e0c48a`; unfinished at 30 %, ghost 45 %; footprint teal `#52d6c4` or amber `#e9a23b` with stripes;
  grid alpha 0.32 fading to 24 m; tray full width at the bottom (a 170 px right column in landscape); picking a
  card first puts the ghost 8 m ahead; zoom goes back on leaving; walk keys off in build mode, arrows move the
  ghost a tile with the camera; wording ("Tap a spot, or drag a building", "Pick what to build", "Tap again or ✓
  to build", "Drop it on a free spot", "Off the map", "Not open yet", "Too close to the landing spot", "Not enough
  in the pack", "Built", "Can't build there", "Take down"); buildings budget 6,000 triangles, 6 draw calls.
