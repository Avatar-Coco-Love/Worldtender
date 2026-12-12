// § noise: seeded value noise, fbm and a salted RNG. Pure (no Three.js, no DOM), so tests run it headless.

/** Integer hash of a lattice point to [0, 1]. Same inputs always give the same value. */
export function hash2(i: number, j: number, seed: number): number {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

const ease = (t: number): number => t * t * (3 - 2 * t);

/** Smooth value noise in [0, 1]. */
export function noise2(x: number, y: number, seed: number): number {
  const i = Math.floor(x), j = Math.floor(y), fx = ease(x - i), fy = ease(y - j);
  const a = hash2(i, j, seed), b = hash2(i + 1, j, seed), c = hash2(i, j + 1, seed), d = hash2(i + 1, j + 1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/** Fractal noise: `octaves` layers of value noise, each twice as fine and half as strong. About [0, 1]. */
export function fbm(x: number, y: number, seed: number, octaves = 5): number {
  let sum = 0, amp = 0.5, f = 1;
  for (let k = 0; k < octaves; k++) { sum += amp * noise2(x * f, y * f, seed); amp *= 0.5; f *= 2.03; }
  return sum;
}

export function smoothstep(a: number, b: number, x: number): number {
  return ease(Math.min(1, Math.max(0, (x - a) / (b - a))));
}

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** A seeded RNG in [0, 1). Each kind of draw gets its own `salt`, so adding one draw never shifts another. */
export function makeRng(seed: number, salt: number): () => number {
  let s = (Math.imul(seed, 2654435761) ^ Math.imul(salt + 1, 40503)) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
