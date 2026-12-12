# Scenario 1: The Dry Deep (D-043)

Old machines of a past civilization pumped this sea dry (D-012). You are contracted to bring it back. About
**5–8 hours** to finish (D-028); you can keep playing after the ending (D-032).

## Restoration meters (Confirmed)
| Meter | Raised by | Unlocks |
| --- | --- | --- |
| Water | Spring pumps and basin fillers | Higher water level, flooded zones, boats and diving gear |
| Current | Flow engines and channel gates | Moving water, power from turbines, new resource drift |
| Life | Seeders, reef frames, nurseries, habitats | Plants, reefs and fish, food, organic materials |

**Stage gates (Confirmed, D-029):** each stage needs set amounts of **all three** meters, so no machine family can
be skipped. Threshold numbers: Open (Shared reins; Claude proposes in a Design PR, Q-007).

## Stages (Confirmed; water percentages are starting values to tune)
| Stage | Water level | What changes | New unlocks |
| --- | --- | --- | --- |
| 1. Dry Seabed | 0% | Dust storms, bare ground, a crashed lander to loot | Base basics, spring taps, first pumps |
| 2. Springs | 10% | Puddles and ponds form in the lowest basins | Basin fillers, water storage, power cells |
| 3. Tidal Flats | 30% | Low ground floods in steps with advance warnings | Raised foundations, channel gates, first flow engines |
| 4. Shallows | 55% | Wading and boat travel, first plants appear | Seeders, boats, turbines |
| 5. Reefs | 80% | Reefs, fish and food chains, caves open underwater | Reef frames, nurseries, pressure gear |
| 6. Open Sea | 100% | The sea is whole again | Final machine and ending |

Proposed: the drone is found broken near the crashed lander in Stage 1; repairing it is the first build goal and
switches on hints (D-013). Proposed: a later upgrade lets Pip attach to your suit (D-051).

## Flooding rules (Confirmed)
- A tile is flooded when the water level is above its height. Stage changes only move the water level.
- Every flood step is announced in advance with an on-screen warning and a map marker showing the coming waterline.
- Buildings below the new waterline are moved off with a full refund; the cost is downtime (D-017).
- Raised foundations unlock in Stage 3 so building high is always an available answer.
- Storm surges (Stage 4+) raise the waterline for a while; surge gates and raised foundations counter them.
- **Confirmed** (D-047): within a stage the water rises in small announced steps as the Water meter grows, so the
  map changes often, not only at stage changes. (Step sizes and the stage-change rule: Design PR.)

## Zones (Confirmed names from the original spec; renaming is the owner's call)
Landing Basin (start), Salt Flats, Ridge Line (high ground), Drowned Canyon, Reef Shelf, Deep Trench (late game).
Deep zones from Stage 5 need upgraded pressure gear.
Breath (Proposed, `IDEAS.md` §15): the surface is breathable; a breath bar shows only underwater or in
sealed / bad-air caves (about 20–30 s without gear; tanks and suit upgrades extend it; running out = pushed to
the surface with a penalty, not death).

## Map (Confirmed, from the spec)
A **128 × 128** tile grid is the starting size to test; each tile stores height, biome and an optional resource node.

## Content lists: Open
Materials, machines, gear, calm and hostile species per stage, salvage sites and their logs, the final machine and
the ending. Mechanics and numbers are Shared; every name is the owner's (Claude offers options).
