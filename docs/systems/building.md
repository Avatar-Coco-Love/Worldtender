# Base building, crafting and unlocks

M3 steps 2–4 (build mode, modules, power, storage) are specified in `build-mode.md`.

## Building (Confirmed, from the original spec)
- Place rooms and machines on grid tiles: tap **Build**, tap a tile, pick a blueprint, tap again to confirm.
  Drag a placed building to move it.
- Core rooms: **habitat** (safe zone, refills supplies), **power**, **storage**, **workshop**. Since D-125 rooms
  start empty and refills, power and storage come from objects placed inside (`base-freedom.md`, D-128).
- Machines connect to nearby power nodes automatically: no wiring screens.
- Buildings can be moved and upgraded. Where a scenario requires it (floods), relocation is free.
- **Beacons** extend the safe range (suit charge) and act as respawn points.
- Machines feed the scenario's restoration meters (Scenario 1: Water, Current, Life).

## Modular base (Confirmed, D-041)
- The base is **snap-together modules** on the grid: rooms, corridors, stairs/ladders and floors. Pieces join where
  their openings meet, so a base can grow big and **stack upward** (which also suits rising water: build high).
- **Doors and windows** are parts placed in a wall opening; some rooms come with a door built in.
- Linked pieces share power and air: a machine in any linked room is powered, and the whole link is a safe zone.
- **Cutaway** (D-040): stepping inside fades the roof and the walls between camera and player, and hides the floors
  above. Stairs/ladders change floors; a small floor switch (▲▼) peeks at other floors. Outside, the base looks whole.
- Piece list, sizes, snapping and power reach: specified in `build-mode.md` (Design 25; starter blueprints, paying
  and room size Confirmed, D-075 to D-077; power reach and auto-deposit Confirmed with the recommended options, D-082).
  A big linked base relocates per piece, with the full refund of D-017 (Proposed).

## Floods and relocation (Confirmed, D-017)
- Buildings below a new waterline are moved off, not destroyed: a **full refund** of materials.
- The real cost is **downtime**: those machines stop until rebuilt on higher ground.
- Raised foundations (Scenario 1, Stage 3) always give a way to build high.

## Damage and repair (Confirmed, D-019)
- Hostile creatures and events can knock machines **offline**, never destroy them.
- A tap-to-repair job brings them back (walk there, hold or tap; costs a little material). Defenses prevent it.
- Machine failure events (`weather-events.md`) use the same repair job.

## Unlocks (Confirmed: three sources, D-018)
- **Stage unlocks:** each stage grants its set of blueprints, zones, weather and events.
- **Salvage finds:** exploring salvage sites gives blueprints, rare materials and upgrades.
- **Tending life:** caring for calm creatures unlocks organic blueprints (habitats, nurseries, feeders).
- **Research station (Confirmed, D-046):** spend materials and time to unlock upgrade tiers (Mk II, Mk III) of
  blueprints you already know. Tier list and costs: Design PR before M4's crafting step.

## Crafting (Confirmed, D-020)
Personal gear is crafted at the **workshop**, separately from base buildings. Starting list (Proposed):
suit battery, storm filters, wading boots, boat, diving gear, pressure gear (deep zones), repeller pulse charges,
a better gathering tool. Names: Open until the owner picks them.

## Materials (Proposed)
Basics regrow slowly so a base never runs out: stone, metal scrap, salt, sand/glass, fibre. Rare materials come from
salvage, deep areas and tended creatures. Full list and names in a Design PR (Shared reins; names are Owner).

## Storage and pack
- A limited **pack** you carry; storage rooms at base. Proposed: deposit is automatic when you walk into base.
