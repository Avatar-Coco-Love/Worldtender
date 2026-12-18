# Log (one entry per PR; read the tail only)

PRs 0 to 52 moved word for word to `archive/log-2026-12.md`.

## PR 54 / 0.4.54 (2026-12-18): Build 54, camera slice 2: settings panel + auto-zoom indoors (D-119, D-127)
- What changed: `render/camera-settings.ts` (the stored `wt.camera` object moved here from `camera-presets.ts` and
  grew: follow speed, turn speed, invert sideways / up-down drag, zoom in indoors; `cleanCameraSettings` gives an
  older or broken save the defaults; `handFeel`). `camera-indoor.ts` (pure: waits, zoom in, give back, hands off).
  `camera-control.ts` runs both (`setSettings`, `indoor`); `camera-follow.ts` takes a speed; `camera-input.ts` a
  `feel()` for drags, keys and the fling. `ui/camera-panel.ts` (the sheet); the View card gets a full-width
  Settings button; key C. `main.ts` tells the camera `indoors` from the sim's `inBase`.
- Observed: tests 283 (+11 in `camera-settings.test.ts`; they need the new modules, so fail on the old code). New
  `smoke-camera-panel.mjs` (panel on screen at 390×844, 320×568, 568×320, 11 buttons ≥ 44 px, choices kept over a
  reload, key C, an older save, walking into a room zooms to 0.6 and walking out gives 0.25 back); smoke-follow's
  card now has 5 buttons. `browser.mjs` starts smokes with indoor zoom off too (as follow). Full smoke 359 of
  360; the one failure ("close view: no blue sky") predates this PR in this sandbox (LOG PR 53); CI decides.
- Checked: an older save (`{"follow":false}`); reduced motion (a cut); build mode (no indoor zoom); pause and a
  hidden page (the waits count frame time only). Shots: `pr54.png` (panel), an indoor view at zoom 0.6 (the room
  and explorer fill the lower middle, the cutaway shows the floor).
- Claude-led picks (D-127): the panel's rows, order and wording; Slow 0.5× / Normal / Fast 1.75×; invert for drags
  and the fling only; key C; indoor zoom 0.6, waits 0.3 s in / 0.4 s out, never zooms out, on by default; the
  sheet at the bottom centre like Walk options, scrolling inside itself on a phone on its side.

## PR 55 / 0.4.55 (2026-12-18): Design 55, base freedom step 1 spec and the feature map (D-128, D-129)
- What changed (docs and a tool, no gameplay code): `systems/base-freedom.md` (the empty Room, objects on a 0.5 m
  grid inside finished rooms, keep-clear lanes, themed rooms as Room + kit, generator and solar panels, refills from
  objects, Builds 56–59); `FEATURES.md` (35 kinds of genre system, our version, built / planned / new / skip);
  `npm run features` (`tools/feature-map.mjs`, pure `feature-map-page.mjs`) writes `feature-map-out/index.html`
  with Keep / Change / Skip per row and "Copy my picks". ROADMAP: base freedom 56–59 before Audit 60, health from
  hazards moves to 61 (D-128). QUESTIONS: Q-028 specced on (a); new Q-029 (power for water and food objects) and
  Q-030 (generator fuel), both specced on (a).
- Observed: tests +4 in `feature-map.test.ts` (they need the new doc and tool, so fail on the old code). The page at
  390 × 844: no side scroll, buttons 44 px, light scheme checked (one shot). Archived word for word: D-126, D-127
  (`archive/decisions-2026-12.md`), the owner batch section as it stood (`archive/roadmap-done.md`), LOG PR 52.
- Claude-led picks: code id `shelter` kept for the Room; themed rooms keep their roof looks; the tray groups
  **Rooms** and **Inside**; "Go inside a room" and reason lines; object numbers in the spec's table (balance
  Shared); the feature map rows, wording and statuses; page look (warm light / navy dark, 16 px, two columns from
  700 px), picks kept on the device (`wt.featureMap`).
- For the main conversation: publish `feature-map-out/index.html` (after `npm run features`) as a private Artifact
  and add its link to PROGRESS.

## PR 56 / 0.4.56 (2026-12-18): Build 56, the empty Room and the first objects (D-128, D-130)
- What changed: `data/objects.json` (water unit, food store, bed, lamp; cell 0.5 m, reach 1.5 m, 2 s, lanes 1.5 ×
  1 m, Random base's kit). `sim/objects.ts`: the room grid (10 × 10), `objectWhy` (overlap, lanes, ladder, a
  flood fill over 2 × 2 free cells), `placeObject` / `takeObject`, `stepObjects`, `objectNear`, `furnish`;
  objects live on their room (`Building.objects`). The shelter is the Room (`room: true`, draw 2, no `habitat`);
  water from a water unit or tap, food and the Ration from a food store; objects are solids; a room's take-down
  refunds its objects first; a ladder is refused on an object. Render: `object-models.ts`, `object-view.ts` (hung
  in the room's group; ghost and selection patches; lamp glows when powered). Input: `object-input.ts` (Inside
  cards, ghost, tap / drag / ⟳ / arrows, select, Take down), routed first by `build-input.ts`; tray group labels.
  Catalogue: an object card each (`objectFacts`, `missingObjects`, `?shot=obj:<kind>`). Low notes reworded.
- Observed: tests 297 (+10 in `objects.test.ts`, +1 catalogue; the new ones need `sim/objects.ts` and the Room
  test failed on the old code: proved by stashing the sim change). Updated: water-food (the Room refills nothing),
  tap-ration (Ration by a food store), power (the Room draws 2). New `smoke-objects.mjs` (dimmed card outside,
  pick → ghost fits → ✓ pays, finishes in 2 s, drawn; Low meters, W fills by it; tap selects, Take down refunds;
  320 × 568 card and buttons on screen); smoke-survival and smoke-tap furnish their Room. Full smoke 368 of 372:
  three were counts this PR changes (13 cards, Inside cards "Go inside a room" in free build, Power 5 / 10), fixed
  and rerun (smoke-free 15 of 15); the fourth, "close view: no blue sky", predates it in this sandbox. Shot `pr56.png`.
- Not built here: moving placed objects (57), the lamp's draw in the power budget (58), objects in storage and
  power rooms (57, 58). No save exists yet, so no `SAVE_FORMAT` step (spec, D-130).
- Claude-led picks: all in D-130 (state on the room, Room only, 2 × 2 walkable check, no work to finish, kit spots,
  UI gestures and wording, the four looks).
