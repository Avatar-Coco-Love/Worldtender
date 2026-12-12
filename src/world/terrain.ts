// § terrain: the scaffold seabed's height field. Dunes, a trench holding the last pool, rock ridges and the old
// shore rising at the rim. Pure and seeded; the real map format arrives in M2 (TECH.md "Map data").
import { fbm, smoothstep } from './noise';

export const TERRAIN = {
  seed: 7,
  /** Side of the square world in metres (1 unit = 1 m). */
  size: 190,
  /** Height of the last pool's surface. */
  waterLevel: -5.6,
  /** Where the explorer stands; the camera looks here. */
  explorer: { x: -7, z: -6 },
};

/** Ground height at (x, z). Deterministic: same point, same height. */
export function heightAt(x: number, z: number): number {
  const s = TERRAIN.seed;
  const r = Math.hypot(x, z);
  let h = fbm(x * 0.018, z * 0.018, s) * 7 - 3.5;
  const warp = fbm(x * 0.03 + 9, z * 0.03, s, 3) * 5;
  h += Math.pow(Math.sin(x * 0.16 + z * 0.05 + warp) * 0.5 + 0.5, 2) * 0.9; // dune crests
  h += (fbm(x * 0.07 + 5, z * 0.07, s, 3) - 0.5) * 0.6;
  const trench = z - (Math.sin(x * 0.045) * 12 + 12);
  h -= 7 * Math.exp(-(trench * trench) / 110);
  const ridge = 1 - Math.abs(fbm(x * 0.035 + 20, z * 0.035 - 7, s, 4) * 2 - 1);
  h += smoothstep(0.74, 0.93, ridge) * 7 * smoothstep(12, 30, Math.hypot(x + 6, z + 4));
  h += smoothstep(55, 85, r) * 16 + smoothstep(60, 90, r) * (fbm(x * 0.05, z * 0.05, s, 4) - 0.35) * 8;
  return h;
}
