# Log (one entry per PR; read the tail only)

PRs 0 to 28 moved word for word to `archive/log-2026-12.md`.

## PR 29 / 0.3.29 (2026-12-15): Build 29, readability fixes B-017 to B-019
- What changed: `gatherAt` takes the camera's ground facing (`view`); `sim/gather.ts` `standBeside` routes to the
  nearer side spot 1.7 m from the node, square to the view, else the old stop-short route (bots send no view).
  New `render/node-marks.ts`: one InstancedMesh of slope-tilted discs with a small shader (overview glow while a
  node holds anything, fading with zoom; a regrow ring filling clockwise under nodes that are not full);
  `__wt.nodeMarks`. Owner took every recommendation (2026-12-15): Q-023, Q-024 → D-082 (both already built).
  D-080, D-081 and changelog 0.2.17–0.2.19 moved word for word to the archive (caps).
- Bugs fixed: **B-017** the explorer hid the node it gathered at the overview (now beside it, 16 of 16 test taps
  on the test map); **B-018** nodes read as scenery at the overview (the glow); **B-019** an emptied node looked
  like a pebble (the ring).
- Observed: tests 137 (+1 in `gather.test.ts`, failed on the old sim: 0 of 16 beside; +3 in
  `node-marks.test.ts`); smoke checks one disc per node. Phone shot at 390×844: the explorer stands to the side of
  the scrap heap, the glows show under nearby nodes, faint but clear on sand. A side spot is skipped when the walk
  there is more than 5.1 m longer than the plain route (a node by a cliff).
- Claude-led picks: D-083 (side spot by the camera's view; detour cap 3 × stand-off; disc 1.3 m, lift 4 cm; glow
  `#fff1cf` at 70 %, fading over zoom 0.2–0.55; ring 62–72 % of the radius, `#a8f0b0` filled, white 30 % unfilled,
  95 %; one colour for all kinds); changelog wording.

## PR 30 / 0.3.30 (2026-12-15): Audit 30, M3 so far
- What changed: joints and power are found once per layout (`layoutKey`, `memoByLayout` in `sim/modules.ts`;
  `jointsOf` and `powerOf` return the last answer while the layout is unchanged). Build mode: a cancelled drag puts
  the piece back; a refused take-down keeps the piece selected with "Pack full". New `systems/floors.md` (M3 step 5
  spec, slices 5a–5c, D-085). Docs: build-mode.md no longer lists step 5 as "Not in M3"; paid Debt items, D-082,
  D-083 and LOG PRs 27–28 moved word for word to the archive.
- Bugs fixed: **B-023** a touch the system cancels mid-drag (`pointercancel`: a call, a system swipe) moved the
  piece to wherever the finger was; **B-024** a refused take-down (refund will not fit) deselected the piece with
  no word, and the next piece selected showed a stale "Pack full"; **B-025** joints and power were found 4–5 times a
  frame, each O(n²) in pieces (1.12 ms a frame at 100 pieces on a desktop CPU; 0.14 ms now).
- Observed: tests 139 (+2 in `layout-memo.test.ts`; the first failed on the old sim: a fresh answer each call).
  Smoke 149 (+2 in `smoke-build.mjs`: cancelled drag, refused take-down); both failed on the old build
  input (shelter left at 64,57, wanted 64,54; no "Pack full"). Swept by hand (no subagent tool in this run): sim
  build, modules, power, storage, gather; build input and UI; main loop; build-mode.md against the data. Four
  smaller finds went to Debt. The pack readout and tray fit at 320 px (five cards are 52 px each).
- Stale branches: `claude/eager-cray-q9ybt4` (inbox note: the owner picked explorer A, Q-018) and
  `claude/zen-carson-210ux4` (inbox note: breath underwater, rocket travel, lock-file version) are both processed
  (D-071; `IDEAS.md` §15, `s1-drained-ocean.md`, `future.md`; the lock file fixed in Audit 10). Both can be deleted.
- Claude-led picks: D-084 (memo by layout, read-only results; cancel puts back; refusal keeps the selection) and,
  as the owner takes the recommendations for now, D-085 (step 5: two levels, support on one link, ladder part,
  automatic floor view plus a build-mode switch, window part; slices). Wording: "Needs a finished room under it",
  "Something stands on it", "Ground" / "Upper".
