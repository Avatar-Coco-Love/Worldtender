// § state: pure game state and the fixed-step tick. No Three.js, no DOM (checked by tests/sim-purity.test.ts).
import { DEV_COMMANDS, applyDev, type DevCommand } from './dev';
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
  /** True once any dev command changed this world (telemetry and balance stats leave it out). */
  devUsed: boolean;
}

/** A new world; with `spawn`, one player "p1" stands there. */
export function createState(waterLevel = 0, spawn?: { x: number; z: number }): GameState {
  return { tick: 0, time: 0, running: false, water: { level: waterLevel }, players: spawn ? [makePlayer('p1', spawn.x, spawn.z)] : [], devUsed: false };
}

/** Every sim command: walking and dev. Each carries the player id that issued it. */
export type Command = WalkCommand | DevCommand;

const isDev = (cmd: Command): cmd is DevCommand => DEV_COMMANDS.includes(cmd.type);

/** Apply a command now (between ticks). Walking is ignored while the sim is not running; dev commands are not. */
export function command(state: GameState, world: WalkWorld, cmd: Command): void {
  if (isDev(cmd)) { if (applyDev(state, world.grid, cmd)) state.devUsed = true; return; }
  if (!state.running) return;
  applyWalk(state.players, world, state.water.level, cmd);
}

// § tick: `world` is needed once anyone walks; without it only the clock advances.
export function step(state: GameState, world?: WalkWorld): void {
  if (!state.running) return;
  state.tick += 1;
  state.time = state.tick * TICK_SECONDS;
  if (world) stepPlayers(state.players, world, state.water.level, TICK_SECONDS);
}
