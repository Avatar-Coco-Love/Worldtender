// § state: pure game state and the fixed-step tick. No Three.js, no DOM (checked by tests/sim-purity.test.ts).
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
}

/** A new world; with `spawn`, one player "p1" stands there. */
export function createState(waterLevel = 0, spawn?: { x: number; z: number }): GameState {
  return { tick: 0, time: 0, running: false, water: { level: waterLevel }, players: spawn ? [makePlayer('p1', spawn.x, spawn.z)] : [] };
}

/** Every sim command (walking only, so far). Each carries the player id that issued it. */
export type Command = WalkCommand;

/** Apply a command now (between ticks). Ignored while the sim is not running. */
export function command(state: GameState, world: WalkWorld, cmd: Command): void {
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
