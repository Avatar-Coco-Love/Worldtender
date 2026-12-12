# Weather, day/night and events

Each scenario defines its own weather and events as data. Shared code runs them.

## Weather (Confirmed, from the original spec)
Changes on a timer weighted by restoration progress. Early weather is harsher; new kinds appear as the world heals.
Scenario 1:

| Weather | From stage | Effect | Counter |
| --- | --- | --- | --- |
| Dust storm | 1 | Low visibility, faster suit drain | Shelters, filter upgrade |
| Rain squall | 2 | Refills water, slows walking | None needed; a welcome break |
| Fog | 3 | Hides distant zones and markers | Beacon lights |
| Storm surge | 4 | Temporarily raises the waterline | Raised foundations, surge gates |

Dust storms are the main early hazard and fade as the water rises.

## Day and night (Confirmed, D-015)
- A short cycle, about **10 minutes** of play (Proposed: ~7 day, ~3 night; data).
- Night is darker; beacon and building lights matter; some calm and hostile creatures only come out at night.
- Light gameplay only: night is never a punishment for a short session.
- Proposed: a small clock on the HUD; sleeping in the habitat skips the night.

## Events (Confirmed)
Triggered by time or progress; **each is announced before it starts** (drone or radio line + map marker).
- **Calm:** a supply drop, a creature migration, a new signal from a salvage site.
- **Hostile:** a surge, a machine failure that needs repair, a swarm at a beacon.
- Every event can be handled within a single session. Ignoring one costs resources (or downtime), never the save.

## Story moments (Proposed)
The radio voice (Wren, D-044) speaks at stage changes and key discoveries; the drone (Pip, D-045) handles hints and warnings. Both are short
lines, data-driven, skippable.

## Open
- Event frequency and timing per stage (Shared: Design PR).
- Whether weather can stack with night (e.g. foggy night).
