# Log (one entry per PR; read the tail only)

PRs 0 to 20 moved word for word to `archive/log-2026-12.md`.

## PR 21 / 0.2.21 (2026-12-14): Build 21, M2 step 5: map reveal and zone boundaries
- What changed: `sim/reveal.ts`: a seen bit grid per player, filled within `revealRadius` (24 m, `movement.json`)
  each time the explorer reaches a new tile (D-062). Recipe zones take `locked` + `barrier`; `grid.closed` makes a
  closed zone's tiles unstandable, so A* and held keys stop at its edge (D-063). The test map's Salt Flats starts
  closed behind a rockfall (`world/barrier.ts` places, `render/barrier-view.ts` draws, per chunk and shape).
  Dev commands `revealAll`, `setZoneOpen`; Map tab: Seen layer, Reveal all, Open/Close zone, inspector Seen + "(closed)".
- Observed: the rockfall shows from the spawn at the overview (screenshot at 390×844 of the edge, part-way zoomed).
  Frametime (software GL, 4× throttle), overview/close, origin/main → 0.2.21 in the same session: low 67/50 →
  83/50–67 ms, high 450/283 → 483/283 ms (one barrier mesh for the whole edge was 100/67 low: split per chunk so
  far parts are culled). Tests: `reveal.test.ts` (10; 100 in all), 8 failed on the old code. Smoke +13 (101):
  revealed tiles after walking, a tap in the closed zone routes to its edge, the barrier goes and comes back, Seen
  layer lights up after Reveal all, Open/Close zone from the inspector. No B-xxx bugs.
- Claude-led picks: D-069; reveal radius 24 m (Proposed, tune freely); rockfall look (3 boulders a tile, 1.5–3.1 m,
  tipped, the last stacked; HQ shape detail 3, LQ 1); unseen tiles #14181e and closed zones darkened 60 % on the
  map (dev only); smoke picks tile 110, 60 inside the Salt Flats. D-066 moved word for word to the archive (cap).

## PR 22 / 0.2.22 (2026-12-14): Build 22, M2 step 6: explorer mock-ups (D-061)
- What changed: `render/explorer-mockups.ts`: three candidate explorers, merged per material: **A** sturdy work
  suit (orange, grey joints, wide visor, two tanks), **B** slim light suit (pale, teal bands, small helmet), **C**
  diving-style suit (bronze helmet with windows on a bolted collar, canvas suit, hose). Gallery and Assets tab: new
  group "Explorer mock-ups" with each one and "A, B, C side by side"; a plain note line per asset; a **Front**
  button. The game still walks today's explorer. Q-018 queued for the owner.
- Observed: 390×844 shot of the side by side in day light, all three about 2 m tall (A 1.98, B 2.02, C 2.09; today
  2.07). Per model under 9,500 triangles and 4–5 draw calls (budget 10,000 / 8). Tests: `explorer-mockups.test.ts`
  (5; 105 in all), 4 failed on the old code. Smoke +2 (103): side by side within budget with its note, Front stops
  the spin. No B-xxx bugs.
- Claude-led picks: D-070; colours, proportions and parts of each mock-up (owner may change any); Front view 0.38 rad
  off straight on, 0.16 rad up; lineup 1.15 m apart; D-067 and CHANGELOG 0.0.x moved word for word to the archive (caps).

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
