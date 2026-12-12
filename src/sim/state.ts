// § state: pure game state and the fixed-step tick. No Three.js, no DOM (checked by tests/sim-purity.test.ts).

export const TICK_SECONDS = 0.1;

export interface GameState {
  /** Ticks since the world started. */
  tick: number;
  /** Simulated seconds since the world started. */
  time: number;
  /** Whether the sim advances (false on the title screen). */
  running: boolean;
}

export function createState(): GameState {
  return { tick: 0, time: 0, running: false };
}

// § tick
export function step(state: GameState): void {
  if (!state.running) return;
  state.tick += 1;
  state.time = state.tick * TICK_SECONDS;
}
