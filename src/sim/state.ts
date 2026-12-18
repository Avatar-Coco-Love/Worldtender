// § state: pure game state and the fixed-step tick. No Three.js, no DOM (checked by tests/sim-purity.test.ts).
import { DEV_COMMANDS, applyDev, type DevCommand } from './dev';
import { MODE_COMMANDS, startFree, type GameMode, type ModeCommand } from './mode';
import { syncSolids } from './solids';
import { BUILD_COMMANDS, applyBuild, stepBuild, syncBlocked, type Building, type BuildCommand, type BuildConfig } from './build';
import { stepStorage } from './storage';
import { applyObject, OBJECT_COMMANDS, stepObjects, type ObjectCommand } from './objects';
import { makeRation, stepSurvival, type RationCommand, type SurvivalConfig } from './survival';
import { randomBase, type PrefabRecipe, type RandomBaseCommand } from './prefab';
import { applyGather, stepGather, type GatherCommand, type GatherConfig, type ResourceNode } from './gather';
import { applyWalk, makePlayer, stepPlayers, type Player, type WalkCommand, type WalkWorld } from './walk';

export const TICK_SECONDS = 0.1;

export interface GameState {
  /** Ticks since the world started. */
  tick: number;
  /** Simulated seconds since the world started. */
  time: number;
  /** Whether the sim advances (false on the title screen). */
  running: boolean;
  /** The water's surface height in metres: one number that the water plane, flooding and (later) the rise read. */
  water: { level: number };
  /** Everyone walking the map (one now; a list for co-op, D-048). */
  players: Player[];
  /** Resource nodes on the map (M3 step 1): placed from the seed, their amounts change in play. */
  nodes: ResourceNode[];
  /** Placed buildings (M3 step 2, sim/build.ts) and the id the next one gets. */
  buildings: Building[];
  nextBuildingId: number;
  /** Which world this is: the story, or free build (set by `startFree` before the first tick, D-094). */
  mode: GameMode;
  /** Free build (the mode, or the dev cheat): placing costs nothing and is finished at once. */
  freeBuild: boolean;
  /** True once any dev command changed this world (telemetry and balance stats leave it out). */
  devUsed: boolean;
  /** Random base taps so far (Build 37, sim/prefab.ts): each tap's seed mixes it in. */
  prefabs: number;
}

/** What the sim needs besides the state: the grid, the walking numbers, (once nodes exist) the gathering ones and
 * (once building is on) the blueprints and the spawn point (kept clear). */
export interface World extends WalkWorld {
  gather?: GatherConfig; build?: BuildConfig; spawn?: { x: number; z: number };
  /** The Random base recipe (data/prefabs.json) and the map seed it mixes in (Build 37). */
  prefab?: PrefabRecipe; seed?: number;
  /** Survival numbers (data/survival.json, M4): the suit drains only in the story world (sim/survival.ts). */
  survival?: SurvivalConfig;
}

/** A new world; with `spawn`, one player "p1" stands there. `nodes`: from sim/gather.ts `makeNodes`. */
export function createState(waterLevel = 0, spawn?: { x: number; z: number }, nodes: ResourceNode[] = []): GameState {
  return { tick: 0, time: 0, running: false, water: { level: waterLevel }, players: spawn ? [makePlayer('p1', spawn.x, spawn.z)] : [],
    nodes, buildings: [], nextBuildingId: 1, mode: 'story', freeBuild: false, devUsed: false, prefabs: 0 };
}

/** Every sim command: walking, gathering, building and dev. Each carries the player id that issued it. */
export type Command = WalkCommand | GatherCommand | BuildCommand | DevCommand | ModeCommand | RandomBaseCommand | RationCommand
  | ObjectCommand;

const isDev = (cmd: Command): cmd is DevCommand => DEV_COMMANDS.includes(cmd.type);
const isMode = (cmd: Command): cmd is ModeCommand => MODE_COMMANDS.includes(cmd.type);
const isBuild = (cmd: Command): cmd is BuildCommand => BUILD_COMMANDS.includes(cmd.type);
const isObject = (cmd: Command): cmd is ObjectCommand => OBJECT_COMMANDS.includes(cmd.type);

/** Apply a command now (between ticks). Walking is ignored while the sim is not running; dev and mode commands are
 * not (`startFree` itself is refused once the world has run: sim/mode.ts). */
export function command(state: GameState, world: World, cmd: Command): void {
  if (isMode(cmd)) { startFree(state, world.grid); return; }
  if (isDev(cmd)) {
    if (applyDev(state, world.grid, cmd, world.gather, world.survival)) state.devUsed = true;
    if (world.build) syncBlocked(world.grid, world.build, state.buildings); // clearBuildings
    return;
  }
  if (!state.running) return;
  if (cmd.type === 'randomBase') { randomBase(state, world, cmd.player); return; } // free world only (sim/prefab.ts)
  if (cmd.type === 'makeRation') { makeRation(state, world, cmd.player); return; } // story world, by a food store (Build 56)
  if (isObject(cmd)) { if (world.build) applyObject(state, world.grid, world.build, cmd); return; } // sim/objects.ts
  if (isBuild(cmd)) {
    if (world.build) applyBuild(state, world.grid, world.move, world.build, world.spawn ?? null, cmd);
    return;
  }
  if (cmd.type === 'gatherAt') {
    if (world.gather) applyGather(state.players, state.nodes, world.grid, world.move, state.water.level, world.gather, cmd);
    return;
  }
  applyWalk(state.players, world, state.water.level, cmd);
}

// § tick: `world` is needed once anyone walks; without it only the clock advances.
export function step(state: GameState, world?: World): void {
  if (!state.running) return;
  state.tick += 1;
  state.time = state.tick * TICK_SECONDS;
  if (world) stepSurvival(state, world, TICK_SECONDS); // before walking: an empty suit slows this tick's steps
  if (world?.build) syncSolids(world.grid, world.build, state.buildings); // crates come and go as storage fills
  if (world) stepPlayers(state.players, world, state.water.level, TICK_SECONDS);
  if (world?.gather) stepGather(state.players, state.nodes, world.gather, TICK_SECONDS);
  if (world?.build) stepBuild(state, world.grid, world.build, TICK_SECONDS);
  if (world?.build) stepObjects(state, world.build, TICK_SECONDS); // placed objects finish (Build 56)
  if (world?.build) stepStorage(state, world.grid, world.build); // walking into a base with storage empties the pack
}
