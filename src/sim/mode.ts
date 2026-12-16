// § mode: which world this page runs (systems/free-build.md, D-090, D-094). The story world is the default; the
// title's Free build choice sends `startFree` before the first tick, so the two worlds never meet.
import { revealAll } from './reveal';
import type { Grid } from './grid';
import type { Player } from './walk';

export type GameMode = 'story' | 'free';

/** Turns this world into a free build world: only before it first runs. Not a dev command (no `devUsed`). */
export interface ModeCommand { type: 'startFree'; player: string }

export const MODE_COMMANDS: readonly string[] = ['startFree'];

/** What `startFree` changes. */
export interface ModeTarget { tick: number; running: boolean; mode: GameMode; freeBuild: boolean; players: Player[] }

/** Free build: everything free and finished at once, the whole map seen by every player. False (nothing changed)
 * once the world has run, or when it is already free. */
export function startFree(t: ModeTarget, g: Grid): boolean {
  if (t.tick !== 0 || t.running || t.mode === 'free') return false;
  t.mode = 'free';
  t.freeBuild = true;
  for (const p of t.players) revealAll(p, g);
  return true;
}

/** Survival meters run only in the story world (M4, systems/survival.md); free build keeps them off (D-091). */
export const survivalOn = (t: { mode: GameMode }): boolean => t.mode === 'story';
