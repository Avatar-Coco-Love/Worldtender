# Survival

Light pressure that never punishes a short session. All four meters show on the HUD, kept **separate** (D-016).
All numbers are Open until tuned in playtests; tuning lives in data/config.

## Suit charge (Confirmed)
- Drains while you are away from base beacons; refills at beacons and charging pads.
- Drains faster in dust storms (Scenario 1) and other harsh weather.
- At zero the suit slows you and warns you (drone line + HUD pulse). It never kills you outright.
- Upgrades: a bigger suit battery, filters (slower drain in storms). Crafted at the workshop.

## Food and water (Confirmed: separate meters, D-016)
- Two simple meters, refilled by base production: water from spring taps, pumps and stored water; food from
  growing and, later, tended creatures and fish.
- Rain squalls refill water.
- Running low slows you; it never ends a session abruptly.
- The habitat room is a safe zone that refills supplies.
- Proposed: eating and drinking are automatic when you're at the habitat or carrying rations; no menu juggling.

## Health (Confirmed)
- Hostile weather, events and creatures reduce it.
- At zero you **wake at the last beacon**, with part of your pack left where you fell, marked on the map to recover.
- Proposed: recovering the dropped pack is a small, safe errand (it never despawns).

## Time
- The world is **fully paused** while the app is closed (D-014). No meter drains, nothing happens while away.
- Proposed: on return, a one-line re-anchor from the drone ("Water's rising at the Salt Flats; your pump is offline").

## Open
- Starting values, drain and refill rates for all four meters (Shared reins: Claude proposes ranges in a Design PR).
- How the 4 survival meters fit on a portrait HUD with the day/night clock (`controls-ui.md`).
