# Map, movement and the camera: M2 spec

Written in Design 15 (PR 15). Everything is **Proposed** unless marked. Code and tools are Claude-led (D-058 to
D-060); map size is Confirmed (D-064); reveal and zone edges are Confirmed (D-062, D-063); the explorer's look is Confirmed: mock-up A (D-071).

## M2 order (D-059)
1. Map format, loader and terrain chunks (replaces the scaffold height field).
2. Walk: tap/click-to-move with pathing, WASD and arrows, camera follow.
3. Camera spin, tilt and reset (D-038).
4. Dev tools T3: the Map tab (below).
5. Map reveal and zone boundaries (D-062, D-063). The explorer's new look (D-061, after mock-ups) lands in
   whichever PR follows the owner's answer; until then the current explorer walks.
6. Explorer look: mock-ups A, B, C built in PR 22 (`render/explorer-mockups.ts`, D-070); the owner picked A (Q-018,
   D-071), in game since PR 23.

## Step 1: map format and terrain chunks (D-058; built in PR 16, picks in D-065)
- **Source:** `src/data/maps/<id>.json`, a readable recipe, never a baked blob: `id`, `format: 1`, `size` [128, 128]
  tiles, `tile` (metres per tile, 2, D-064), `seed`, `waterLevel`, `spawn` [x, z], `height` (a list of shape steps:
  `noise`, `dunes`, `trench`, `ridge`, `rim`, `basin`, `plateau`, each with its numbers), `biome` (rules in order:
  `slope above`, `below level`, `noise patch`), `zones` (id + polygon in tiles), `nodes` (placement rules, M3, D-072).
- **Bake at load:** `world/map-load.ts` turns the recipe into a grid in a few ms (measure: < 30 ms for 128×128 in
  Node). The same recipe always gives the same grid (seeded, salt per shape). A later generator writes recipes too.
- **The grid is plain data in `sim/grid.ts`** (typed arrays and pure queries), because pathing and flooding run in
  `sim`, and `sim` imports only `sim`. `world` bakes it; `render` draws it. Heights live on tile **corners**
  ((w+1)×(h+1)), so the ground is continuous; biome and zone per tile (Uint8). Queries: `tileOf(x, z)`,
  `groundAt(x, z)` (smooth fit of the corners, the same function the mesh uses, so feet touch the ground),
  `depthAt(level)`, `isFlooded(tile, level)`, `slopeAt`, `chunkOf`.
- **The test map** `test.json` rebuilds today's seabed from shapes (dunes, the trench with the pool, ridges, the
  rim), so the look stays; two zones (Landing Basin and Salt Flats) so step 5 has a border to test. It is a test
  map, not the real Scenario 1 map (that is world design: owner).
- **Chunks:** 32×32 tiles (16 chunks). HQ: 2 vertices per tile side; LQ: 1. One shared terrain material; the
  biome is a vertex colour blend. Steep faces blend to rock with a triplanar-style lookup (the screenshots show
  sand stretched down cliff walls). A chunk rebuilds only when its flooded state changes (TECH).
- **Props per chunk as instances:** rocks, pebbles and coral become `InstancedMesh` per chunk, placed from the grid
  (seeded). Target: **≤ 150 draw calls** at HQ overview (now 1,156; ROADMAP Debt), coral head ≤ 4.
- **Water:** one plane at `waterLevel`, as now; the level is sim state (`state.water.level`), so T3's slider and
  M5's rise move the same number.
- **Tests:** a recipe bakes the same twice and differently with another seed; corners match `groundAt`; flooded
  and depth on known tiles; chunk count and bounds; every prop sits on the ground; draw calls ≤ 150 (renderer
  info in smoke); `npm run frametime` no worse than 0.1.14 at both qualities.

## Step 2: walk (D-060; built in PR 17, picks in D-066)
- **Players are a list** (`state.players`, one entry now; co-op rule). Every move is a sim command with a player id:
  `moveTo {player, x, z}` and `walk {player, dx, dz}` (held direction; zero stops).
- **Pathing:** A* on the tile grid, 8 neighbours, no corner cutting. Cost = distance × (1 + slope penalty); a rise
  over `maxStep` between tiles blocks. A straight line that walks is the route; else A*, smoothed to the farthest
  point in sight. A tap within `tapSlack` past a ledge's edge ends below it rather than a long way round; an
  unreachable tap ends where walk + `stopShort` × distance is least (the near bank, D-106). Build sites always get
  the closest reachable spot. Search capped (4,000 nodes) so a far tap never stalls a frame.
- **Movement** runs in the fixed tick; render interpolates between ticks and turns the explorer smoothly to face
  where it walks; a small walk bob. Feet on `groundAt`.
- **Input:** a tap or click on the ground (raycast on chunk meshes; a short tap, not a drag or pinch) gives
  `moveTo`; a destination ring shows where. WASD/arrows walk relative to the camera's facing.
- **Camera follow:** the focus eases to the explorer at every zoom. At overview a soft ring under the explorer keeps
  it findable (in the screenshot it is a few pixels tall).
- **Numbers** in `src/data/movement.json` (D-064): walk 3 m/s (×2 `speedBoost` while in development, D-105), slope penalty starting at a 0.6 m rise per tile,
  `maxStep` 1.4 m per tile; water over 0.8 m deep blocks (D-066).
- **Tests:** A* finds the known shortest route, avoids a wall, never cuts a blocked corner, gives up within its cap;
  the same commands give the same positions (determinism); smoke: tap the ground and the explorer arrives, WASD
  moves it, Start → walk → page hidden → shown does not jump.

## Step 3: camera spin, tilt and reset (D-038; built in PR 18, picks in D-067)
- Phone: two-finger **twist** spins 360°, two-finger **drag up/down** tilts, pinch zooms. The first ~12 px or 6° of a
  two-finger gesture decide which one it is, then it locks (no jitter between them).
- PC: right-drag or Q/E spins, Shift + right-drag or R/F tilts, wheel zooms.
- Tilt range 30°–60° from the ground at overview (the Proposed range in `controls-ui.md`); the close view keeps
  its low angle. A **reset** button (44 px, in the +/− stack) and the Home key ease back in 0.4 s.
- WASD follows the spun camera. Spin and tilt are view only: never sim state, never saved in the world.
- The camera rises over hills so it never sits in the ground (Audit 20, B-014; `CAMERA.ground`).
- **Tests:** the gesture classifier on recorded touch tracks; angle clamps; smoke: twist, tilt, reset with touch.

## Step 4: dev tools T3, the Map tab (`devtools.md` tab 4; built in PR 19, picks in D-068)
- A flat 2D map of the grid on a canvas (cheap; no second 3D renderer). Layers: height, biome, zone, water depth,
  walk cost; "revealed" joins in step 5, power and beacon range with M3–M4.
- **Tile inspector:** tap a tile for x, z, height, biome, zone, flooded, depth, walk cost, chunk. "Look here" moves
  the camera (teleport is T4).
- **Water-level slider:** a dev sim command `setWaterLevel` moves `state.water.level`; the 3D water and the map
  follow, flooded tiles are shaded, and the count of flooded tiles shows. Buildings that would be relocated join
  with M3.
- **Chunk borders** drawn in 3D (a flag), with a short flash when a chunk rebuilds.
- **Tests:** the dev command has a sim test; smoke opens the Map tab, taps a tile, moves the slider; buttons ≥ 44 px.

## Step 5: reveal and zones (D-062: world visible, map fills in; D-063: natural barriers; built in PR 21, picks in D-069)
Revealed tiles are a per-player bit grid in sim (saved per player, co-op rule), revealed in a radius as you walk.
A locked zone ends at a natural barrier (dust wall, dry waterfall, fallen rock) that a later stage opens. The map layer and the "reveal all" cheat (T4) use the same grid.
- Built: `sim/reveal.ts`, `revealRadius` 24 m in `movement.json`; recipe zones take `locked` + `barrier`
  (`rockfall` only so far; dust wall and dry waterfall when a map needs them); `grid.closed` blocks walking;
  `world/barrier.ts` places, `render/barrier-view.ts` draws. Saving the seen grid and open zones comes with M5.
