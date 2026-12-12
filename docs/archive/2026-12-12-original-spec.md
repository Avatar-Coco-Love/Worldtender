# Worldtender: game spec

Dec 12, 2026 · @Cody Joshua Clements

## Concept and pillars

Worldtender is a phone-first survival, base-building and terraforming game. In each scenario you restore a different broken world, from your first shelter to a living ecosystem.

The first scenario, Tidewright, is a drained ocean world where you bring the sea back. Later scenarios reuse the same survival, building, exploration, weather and event systems, with a new map, restoration goal and set of hazards.

**Design pillars**

- **The world visibly changes.** Restoration shows on the map, not only in numbers.
- **Calm and danger both matter.** Peaceful moments, like tending a new habitat, balance hostile weather, events and creatures.
- **Terrain rewards planning.** Where you build matters in every scenario. In Scenario 1, rising water makes it urgent.
- **Touch first.** One-thumb movement, auto-gather near resources, tap-to-place building. No precision aiming.
- **Short sessions work.** A 10 to 15 minute session should always end with something built, gathered or unlocked.
- **Compact hand-shaped maps.** One map per scenario, fully optimized. Procedural worlds come after the first scenario ships.
- **Shared systems, scenario data.** Survival, building, exploration, weather and events are shared. Each scenario adds its own map, stages, weather, events and creatures as data.

## Core loop and survival

Every session runs the same loop: explore, gather, build, restore, unlock, with light survival pressure that never punishes a short session.

1. **Explore** from the base on foot. Suit charge limits how far you can go.
2. **Gather** by tapping a resource node. The character walks over and collects automatically.
3. **Build** machines and rooms by tapping a grid tile and choosing a blueprint.
4. **Restore** by powering machines that feed the scenario's restoration meters.
5. **Unlock** the next stage when the meters cross their thresholds, which brings new blueprints, map zones, weather and events.

**Survival pressure**

- **Suit charge.** Drains while you are away from base beacons and refills at beacons and charging pads. At zero the suit slows you and warns you.
- **Supplies.** Simple food and water meters, refilled by base production. Running low slows you and never ends a session abruptly. Values to tune in playtesting.
- **Health.** Hostile weather, events and creatures reduce it. At zero you wake at the last beacon with part of your pack left behind to recover.

## Base building and exploration

Players build a modular base on the tile grid, then push outward to find blueprints and rare materials.

**Base building**

- Place rooms and machines on tiles. Core rooms are habitat (a safe zone that refills supplies), power, storage and workshop.
- Machines connect to nearby power nodes automatically, with no wiring screens.
- Buildings can be moved, upgraded and, where a scenario requires it, relocated for free.
- Beacons extend the safe range and act as respawn points.

**Exploration**

- The map is revealed as you walk. Zones open as each stage unlocks them.
- Salvage sites hold blueprints and rare materials. Some are guarded or hidden behind a weather or terrain condition.
- Optional deeper areas, such as caves or sunken interiors, reward preparation with better loot.
- Resource nodes regrow slowly, so a base never runs out of basics.

## Weather and events

Weather and events keep the world moving between player actions. Each scenario defines its own set as data.

**Weather.** Weather changes on a timer weighted by restoration progress. Early weather is harsher, and new kinds appear as the world heals. Scenario 1 examples:

| Weather | From stage | Effect | Counter |
| --- | --- | --- | --- |
| Dust storm | 1 | Low visibility, faster suit charge drain | Shelters, filter upgrade |
| Rain squall | 2 | Refills water supplies, slows walking | None needed; a welcome break |
| Fog | 3 | Hides distant zones and markers | Beacon lights |
| Storm surge | 4 | Temporarily raises the waterline | Raised foundations, surge gates |

**Events.** Events are triggered by time or progress, and each is announced before it starts.

- Calm events: a supply drop, a creature migration, a new signal from a salvage site.
- Hostile events: a surge, a machine failure that needs repair, a swarm at a beacon.
- Every event can be handled within a single session, and ignoring one costs resources, never the save.

## Hostile and calm life

Every stage should include at least one calm element and one hostile one, so the game never feels only dangerous or only idle.

**Calm life**

- Gentle creatures appear as the Life meter rises. Tending them, by feeding or sheltering, rewards you with materials and unlocks.
- Scenic overlooks and safe nooks give a quiet place to rest and see the restoration you have done.

**Hostile life**

- Threats grow with progress. They guard resource-rich zones, raid beacons, or follow certain weather.
- Combat is touch-friendly and mostly indirect: repellers, lights, barriers and automatic defenses do the work. The player's own move is to flee or trigger one defensive pulse.
- Threats are non-gory and can always be avoided or countered with preparation.

**Balance rule.** Hostile pressure should push you to plan and build, not to grind. If playtests show players avoiding the game's hostile parts, tune them down before adding more.

## Scenario 1: Tidewright, the drained ocean

Scenario 1 has six stages, each raising the water across the map. Water percentages are starting values to tune in playtesting.

**Scenario 1 restoration meters**

| Meter | Raised by | Unlocks |
| --- | --- | --- |
| Water | Spring pumps and basin fillers | Higher water level, flooded zones, boats and diving gear |
| Current | Flow engines and channel gates | Moving water, power from turbines, new resource drift |
| Life | Seeders, reef frames, nurseries | Plants, reefs and fish, food, organic materials |

| Stage | Water level | What changes | New unlocks |
| --- | --- | --- | --- |
| 1. Dry Seabed | 0% | Dust storms, bare ground, a crashed lander to loot | Base basics, spring taps, first pumps |
| 2. Springs | 10% | Puddles and ponds form in the lowest basins | Basin fillers, water storage, power cells |
| 3. Tidal Flats | 30% | Low ground floods in steps with advance warnings | Raised foundations, channel gates, first flow engines |
| 4. Shallows | 55% | Wading and boat travel, first plants appear | Seeders, boats, turbines |
| 5. Reefs | 80% | Reefs, fish and food chains, caves open underwater | Reef frames, nurseries, pressure gear |
| 6. Open Sea | 100% | The sea is whole again | Final machine and ending |

**Flooding rules**

- Every flood step is announced in advance with an on-screen warning and a marker on the map showing the coming waterline.
- Buildings below the new waterline are moved, not destroyed: the player gets a refund and can rebuild on higher ground.
- Raised foundations unlock in Stage 3 so building high is always an available answer.

Deep zones from Stage 5 need upgraded pressure gear before you can enter. Dust storms are the main early hazard and fade as the water rises.

## Map and controls

Each scenario ships with one hand-shaped map stored as a grid of tiles, so terrain, water and building all reduce to simple lookups.

**Map data**

- A 128 by 128 tile grid is the starting size to test. Each tile stores height, biome, and an optional resource node.
- In Scenario 1, a tile is flooded when the water level is above its height, and stage changes only move the water level.
- Each scenario has its own hand-authored zones. Scenario 1 has Landing Basin (start), Salt Flats, Ridge Line (high ground), Drowned Canyon, Reef Shelf, and Deep Trench (late game).
- Because the map is plain data, a procedural generator can later produce the same grid format.

**Camera**

- Fixed isometric angle with an orthographic camera. Pinch zoom between two or three steps; no free rotation.
- Portrait first, since one-handed play on a phone matters. Landscape is supported.

**Touch controls**

- Tap the ground to walk there. An optional on-screen joystick covers fine movement.
- Tap a resource to walk over and gather it automatically.
- A Build button opens a grid overlay: tap a tile, pick a blueprint, tap again to confirm. Drag to move a placed building.
- One-tap shortcuts for the pack, the map, and the current stage goals.

**Performance targets**

- 60 frames per second on a mid-range phone, with a safe fallback to 30.
- Low-poly meshes, a few shared materials, instanced rendering for repeated pieces, and terrain built in chunks that update only when the water level changes.

## Tech stack and architecture

The game is a browser game built with TypeScript, Vite and Three.js. It is installable as a PWA and deployed to GitHub Pages by a GitHub Actions workflow on every push to the main branch.

**Modules**

| Module | Responsibility |
| --- | --- |
| sim | Pure game logic with no rendering: water level, meters, power, survival, weather, events, stage checks, and the game tick |
| world | Map data loading, tile grid, height and flood queries |
| render | Three.js scene, orthographic camera, terrain chunks, water plane, instanced buildings |
| input | Touch handling, tap-to-move, build mode, pinch zoom |
| ui | HUD and menus as an HTML and CSS overlay |
| data | Scenario packs (map, stages, weather, events, creatures) plus blueprints and resources as JSON files, so new content needs no code changes |
| save | Autosave to local storage with a version number for future migrations |

**Rules for Claude Code**

- Keep sim free of any Three.js imports so it can be tested with Vitest.
- Generate all models and textures in code with simple shapes and flat colors, so there is no external art pipeline.
- Put these rules and the module list in a CLAUDE.md file at the repo root.
- Work in small steps, with a playable build on GitHub Pages after each milestone.

## Milestones and originality

Build in seven milestones. Each one ends with a playable build on GitHub Pages that you can test on your phone.

1. **Scaffold.** Vite, TypeScript and Three.js project, CLAUDE.md, GitHub Pages deploy, and an empty isometric scene running on your phone.
2. **Map.** Load a test tile grid, render the terrain, and walk the character by tapping.
3. **Gather and build.** Resource nodes, a pack, and grid building with three starter blueprints.
4. **Survival.** Suit charge, supplies, health, beacons, and the HUD.
5. **Scenario 1 water.** The water level system, flood warnings, Stages 1 to 3, and save and load.
6. **Weather, events and life.** The weather system, a first calm and a first hostile event, and one calm and one hostile creature.
7. **First full scenario.** Stages 4 to 6, balance pass, PWA install, and a performance pass on a real mid-range phone.

**Keeping it original**

- The loop of gathering, building and restoring a world is a common genre structure and is fine to use.
- Use original names for every item, machine, zone, character and story beat. Do not reuse names, text, art, sounds or the interface layout from Planet Crafter.
- Keep each scenario's premise distinct. Scenario 1 is a drained ocean with rising tides, not an airless planet with heat, oxygen and pressure meters.
- Make all art and sound yourself or from assets with licenses that allow commercial use.
