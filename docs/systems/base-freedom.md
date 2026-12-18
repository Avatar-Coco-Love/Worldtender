# Base freedom, step 1: empty rooms and placed objects (Design 55)

Owner's calls: base freedom in steps (D-122), rooms start empty, themed rooms come with real objects, refills come
from objects, solar panels plus a generator, Random base places a working kit (D-125). The rules below are
**Proposed** (D-128; mechanics Shared, built on the recommended options while the owner is away; change any with
one line). Names are working names (Owner, Q-009). Step 2 (room shapes, linking into bigger spaces) and step 3
(small pieces) get their own Design PR.

## Rules (Proposed, D-128)
- **The Room.** The Shelter becomes the plain **Room** (Q-028 option a): empty, a roof and walls, its door built in.
  It no longer refills anything (`habitat` goes away). Cost unchanged (stone 8, fibre 4); draw 2. Code id stays
  `shelter` (Claude-led: less churn; no game saves exist yet, so no `SAVE_FORMAT` step).
- **Objects** are a new kind of thing: furniture and machines placed **inside a finished room**, on the floor the
  explorer stands on. Data in `src/data/objects.json` (content, not code). Each has a footprint in cells, a cost, a
  look and what it does. Corridors take no objects in step 1.
- **Grid:** a room's floor is a 10 × 10 grid of 0.5 m cells (5 m of the 5.4 m inside the walls), room-local, so
  moving or turning a room carries its objects along. Quarter turns. Free placement was not taken (fiddly with a
  thumb); fixed slots were not taken (too little freedom, against D-122).
- **Keep clear:** a lane 1.5 m wide and 1 m deep inside every opening (joined, door or plain), and a room's ladder
  tile. No two objects overlap. Every lane, the ladder and one free cell beside each object must still connect
  through free cells (a flood fill on the grid), so the explorer can always walk round and use everything.
- **Solid:** each object is a solid rectangle for the body (`sim/solids.ts`, as Build 52's furniture).
- **Using an object:** standing within `reach` 1.5 m of its footprint edge, same floor. No menu.
- **Themed rooms** are a Room built with a kit of ordinary objects already placed (`kit` in the blueprint):
  cost = the Room plus its objects, built as one. Afterwards the objects are ordinary: move or take them down.
  Storage room = Room + 3 lockers (120, as today). Power room (today's power unit) = Room + generator + lamp.
  Each keeps its own roof look so a base still reads from outside (Claude-led).
- **Power:** a generator object makes 10 power for its link; a **solar panel** is a 1 × 1 building that stands
  alone on open ground (like the beacon), makes 4, and joins the nearest link within `powerReach` (12 m) with a
  cable; a link of panels alone is powered too. Output is steady until day/night (M4 step 4: panels by day only).
  Panels on roofs come with step 2. No fuel in step 1 (Q-030 option a).
- **Water and food** come from objects (no power needed in step 1, Q-029 option a), the tap and rations. The base
  field (suit charge) still needs a powered link (D-096). A Room alone is shelter, not supplies.
- **Taking down** a room refunds its objects first, then the room, as today (refused if the refund will not fit).

## Objects in step 1 (Proposed numbers; balance Shared)
| id | Working name | Cells | Cost | Does | Draw |
| --- | --- | --- | --- | --- | --- |
| waterUnit | Water unit | 2 × 1 | metal 3, stone 1 | refills water 5/s within reach | 0 |
| foodStore | Food store | 2 × 1 | stone 2, fibre 2 | refills food 5/s within reach; **Ration** is made here | 0 |
| bed | Bed | 2 × 4 | fibre 4, stone 1 | health refills at `refillHome` (1/s) within reach (once health is live) | 0 |
| lamp | Lamp | 1 × 1 | metal 1, stone 1 | lights the room when its link is powered (matters at night, M4 step 4) | 1 |
| locker | Storage locker | 2 × 1 | metal 3 | keeps 40 units; any room with lockers takes the auto-deposit | 0 |
| generator | Generator | 3 × 3 | metal 6, stone 2 | makes 10 power for its link | – |
| solarPanel | Solar panel (a building) | 1 × 1 tile | metal 4, stone 2 | makes 4 power, joins a link within 12 m | – |

## Placing (Claude-led UI, change any with one line)
- The build tray gets two groups, **Rooms** and **Inside**. Inside cards are dimmed with "Go inside a room"
  until the explorer stands in a finished room. Picking one puts a ghost on the nearest valid spot in front of the
  explorer; drag to move it (snaps to 0.5 m), twist or the turn button turns it, ✓ places it. Red ghost and a
  reason line ("Keep the doorway clear", "No room here") when a spot breaks a rule. Same gestures as pieces (D-109).
- Paid from the pack, then the link's storage; finished after `objectSeconds` (2 s); free and instant in a free world.
- In build mode a tap on an object selects it: **Take down** (full refund of what was paid); **Move** from Build 57.
- State: `t.objects` (id, kind, host room id, cell x/z, turn, built, paid). Commands `placeObject`, `takeObject`,
  later `moveObject`. All in `sim`: pure, no randomness.

## Slices (each playable)
**Build 56: the empty Room and the first objects** (built in PR 56, D-130). Shelter → Room (empty, no refills). `objects.json`; water unit,
food store, bed, lamp; place and take down with the rules above; refills from the water unit and the food store;
the Ration button shows by a food store; the low note says "Water low: find a water unit or tap". Random base
furnishes its Room (water unit, food store, bed, lamp) so a free base still shows the idea. Catalogue: a card per
object. Tests (fail on the old code first): a Room alone refills nothing; a water unit refills within 1.5 m, not
past it, not unfinished; overlap, a blocked doorway lane and a cut-off corner are refused; moving a room carries
its objects; take-down refunds; free world places for free. Smoke: inside a Room place a water unit, Low meters,
stand by it, W fills; one shot at 390 × 844 and a check at 320 × 568.

**Build 57: move objects, lockers, the storage room themed.** Move and turn a placed object (select, drag, ✓).
Storage locker; capacity comes from lockers (any room with them takes the auto-deposit; `holds` moves from the
room to the locker). The storage room becomes Room + 3 lockers; its crates show on the lockers. Tests: capacity
adds up across a link, a locker holding goods is refused take-down if they will not fit elsewhere.

**Build 58: power from objects.** Generator object; the power unit becomes the power room (Room + generator +
lamp; id `power` kept); solar panel building with its cable; lamps lit only when powered. "Power 6 / 10" counts
objects. Tests: generator powers its link, a panel joins the nearest link in reach, a panels-only link is powered,
over budget a lamp goes dark (same order rule as D-081).

**Build 59: Random base places a working kit (D-125 d).** Recipe in `prefabs.json`: Room with water unit, food
store, bed, lamp; 1–2 storage rooms; power room and/or 1–2 panels outside; lamps in every room; a beacon 4–10 m
outside; a tap outside. Tests over 50 seeds: every base powered within budget, every room lit, has water, food,
a bed, a locker, a beacon and a tap, all legal by the player's rules. Catalogue base pictures rebuilt.

Then Audit 60, then M4 step 3 slice 1 (health from hazards; the bed is "home" for its refill).

## Open
- Q-028 (Shelter becomes the Room), Q-029 (do water and food objects need power?), Q-030 (does the generator burn
  fuel?): built on option a until the owner says otherwise.
- Names of the Room and every object (Owner, Q-009).
- Step 2: room shapes, rooms linking into one bigger space, panels on roofs, objects in corridors.
