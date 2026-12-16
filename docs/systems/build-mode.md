# Build mode, modules and power (M3 steps 2–4)

Spec from Design 25. Rules behind it: `building.md` (Confirmed lines there win). Each step is one playable PR.
Marks: **Confirmed** (owner's call), **Proposed** (may change), **Open** (a Q-xxx waits). Names are working names
until the owner names them (Q-009). Q-019 to Q-022 answered (D-075 to D-078); Q-023 and Q-024 answered with the
recommended options (D-082). Built: step 2 in Build 26 (D-079), step 3 in Build 27 (D-080), step 4 in Build 28 (D-081).

## Step 2: build mode, placing, moving (Build 26, 0.3.26)
**Plays as:** tap Build, see the grid, place one of three buildings from what is in the pack, drag it elsewhere.
- **Flow (Confirmed, controls-ui.md):** tap **Build**, tap a tile, pick a blueprint, tap again to confirm. Drag a
  placed building to move it.
- **Grid (Confirmed, D-077):** the map's 2 m tiles (D-064). Starter buildings are **3×3 tiles (6 m)**, each with one
  opening per side (used in step 3).
- **Starter blueprints (Confirmed, D-075):** shelter, storage room, power unit (working names; their jobs arrive with
  step 4 and M4). Costs in `data/blueprints.json` (Proposed, balance Shared): shelter 8 stone + 4 fibre, storage
  6 stone + 4 scrap, power unit 6 scrap + 2 stone. All three together cost one full pack (30).
- **Paying and building (Confirmed, D-076):** the cost leaves the **pack** on confirm; the explorer walks to the
  site and builds for **4 s** (same errand shape as `gatherAt`: walking away pauses it; the half-built piece
  stays and resumes on return). No pack room or not enough: the card says what is missing and stays greyed.
- **Valid tiles (Proposed, numbers Claude may tune):** every footprint tile dry at today's water, in an open zone,
  height spread across the footprint ≤ 4.8 m (≤ 1.2 m a foundation fills down; more, support legs: `slopes.md`,
  Build 46, D-114), no building or
  resource node on it, 4 m clear of the spawn. Building below a future waterline is allowed: floods relocate (D-017).
- **Moving (Confirmed, D-076):** free and instant, only in build mode. Take down: a full refund to the pack; refused
  with "Pack full" if it won't fit (step 4 sends the rest to storage).
- **Walking:** a building's footprint blocks walking in step 2 (paths go round). Inside comes with step 3.
- **Sim (Claude):** `sim/build.ts` with commands `placeAt`, `moveBuilding`, `takeDown`; `state.buildings`
  {id, type, tx, tz, rot, built 0–1}. Pure, seeded, no Three.js. Blueprints and costs are data.
- **Dev:** free build (no cost, instant), clear buildings; gallery shows the three models. Smoke: the tap flow
  places one, a drag moves it, a bad tile refuses. Saves wait for M5 step 4 (no `SAVE_FORMAT` change yet).

### Step 2 layout and look (Claude-led, D-073; change any with one line)
- **Build button:** bottom left, 56 px round, a code-drawn hammer-and-plate glyph plus the word "Build"; key **B**.
  Left keeps it under the thumb and away from the zoom column on the right.
- **Entering:** the camera eases to zoom 0.25 (above the overview's 0, so the grid reads) and keeps its spin.
  The pack readout stays; a "Build mode" label replaces its third line.
- **Grid overlay:** thin light lines on the 2 m tiles within 24 m of the explorer, fading at the edge. A
  candidate footprint is tinted soft teal when valid and amber with diagonal hatching when not (never colour
  alone, D-025), with a one-line reason ("Too steep", "Under water", "Something is in the way").
- **Blueprint tray:** a bottom sheet with three 72 px cards (model thumbnail drawn by the asset viewer's
  renderer, working name, cost as "have / need" per material). In landscape the tray is a right-side column.
- **Ghost:** the picked blueprint at 45 % opacity on the tile, with round **✓** and **✗** buttons (48 px) above
  it and a **turn** button (90°, key **T**). Tapping the same tile again also confirms. Enter confirms, Esc cancels.
- **Building:** scaffold lines rise with `built`; the pack readout's bar shows the work (D-079, not a ring).
- **Drag:** touch-down on a building in build mode, move 10 px and it lifts (ghost follows the finger, snapped
  to tiles); release on a valid tile drops it, otherwise it slides back. Keyboard: tap/click to select, arrow
  keys move a tile, Enter drops. One-finger drag outside build mode does nothing new (camera stays two-finger).

## Step 3: modules snap, door part, linked power, cutaway (Build 27)
**Plays as:** build two rooms and a corridor that join into one base, put in a door, walk inside and see in.
- **Pieces (rooms Confirmed, D-077; the rest Proposed):** rooms 3×3 tiles; a straight corridor 1×3 tiles (openings at both ends); a door
  part (fits any opening). Corner and T corridors only if a playtest misses them. Window part joins step 5.
- **Snap (Confirmed idea D-041; rules Proposed):** a ghost whose opening comes within one tile of a free opening
  of the same width and facing jumps to line up; the joint glows. Joined openings become open passages.
  An unjoined opening is a plain wall until a door part goes in it; the shelter comes with one door built in.
- **Link (Confirmed, D-082):** pieces joined through openings form one **link** (a connected group in the sim).
  A power unit in a link powers every piece in it; each piece shows a small lamp (lit / dark, plus a shape cue).
  The whole link is one safe zone when M4 adds it (D-041).
- **Walking:** inside floors are walkable; walls block; passage only through doors and joints (`sim` grid gets a
  per-edge wall mask so pathing stays pure).
- **Cutaway (Confirmed, D-040; look Claude-led):** when the explorer stands inside a link, its roofs fade to 0 and
  walls whose face lies between camera and explorer fade to 15 % over 0.25 s; outside, the base looks whole.
  Reduced motion: instant.
- **Relocating a big link in a flood (Proposed, unchanged from building.md):** per piece, full refund (D-017).

## Step 4: power reach, storage, auto-deposit (Build 28)
**Plays as:** a separate building lights up from the base's power; walk into storage and the pack empties.
- **Power reach (Confirmed, D-082):** a powered link reaches any building within **12 m** of one of its pieces; a
  thin code-drawn cable appears on its own (no wiring screens, Confirmed). Power units give a steady output for
  now (day/night comes in M4); output and draw per piece in `data/blueprints.json`, shown as "Power 6 / 10".
- **Storage (Proposed, balance Shared):** a storage room holds 120 units in all; more rooms add up across a link.
- **Auto-deposit (Confirmed, D-082):** walking into a storage room (or any room of its
  link) moves the whole pack into storage, with a short "Stored 23" line. Build costs then come from the pack
  first, then the link's storage when the explorer is inside or next to it.
- **Words "power node":** building.md's "power nodes" are the base's powered pieces, not resource nodes.
- **As built (D-081, Proposed):** output 10 per power unit; draw shelter 3, storage 2, corridor 1, taken in turn
  (one over budget stays dark); no hopping from a reached link; the pack goes in on every tick inside, first room
  first; a refund that will not fit goes to storage; a door swallowed by a joint moves to the new piece; doors above
  the ground get a ramp. The pack readout adds "Power 6 / 10 · Storage 23 / 120" near a base.

## Not in M3
Stacked floors, the ladder, the floor switch and the window part are step 5 (`floors.md`); machines feeding meters (M5); upgrades (D-046, M4 on);
flood forecast shading in build mode (IDEAS 2, v1?); copy-a-building and power ghost preview (IDEAS 4, v1?).
