// § slopes (Build 46, systems/slopes.md, D-110 to D-113): what a ground piece needs to stand on uneven ground. The
// spread (highest minus lowest tile corner under the footprint) picks a band: ≤ `fill` the foundation fills down;
// ≤ `fill` + `legMax` a slab `fill` deep plus a leg under every edge corner whose gap is deeper; more is too steep.
// Legs cost `legCost` per metre (rounded up, at least `minExtra`), paid with the piece. Pure: imports only sim.
import { cornerHeight, type Grid } from './grid';

export interface SlopeConfig {
  /** Most spread (m) a plain foundation fills down; also the slab's depth under the floor when legs are needed. */
  fill: number;
  /** Most leg length (m) below the slab: past `fill` + `legMax` a site is too steep. */
  legMax: number;
  /** Units per metre of leg, per resource id. */
  legCost: Record<string, number>;
  /** Least extra per resource when there is any leg. */
  minExtra: number;
}

/** One support leg: tile corner (cx, cz) and its length (m) from the slab's bottom to the ground. */
export interface Leg { cx: number; cz: number; len: number }

export interface Support {
  /** Floor height (the highest corner), the lowest corner and their difference. */
  floor: number;
  min: number;
  spread: number;
  /** Depth of the foundation fill (or slab) under the floor: min(spread, `fill`). */
  fill: number;
  legs: Leg[];
  legMetres: number;
  /** What the legs cost on top of the piece (empty when there are none). */
  extra: Record<string, number>;
  /** Spread past `fill` + `legMax`: refused. */
  steep: boolean;
}

/** The support a footprint of w × d tiles with its lowest corner on tile (tx, tz) needs on grid `g`. */
export function supportFor(g: Grid, cfg: SlopeConfig, tx: number, tz: number, w: number, d: number): Support {
  let min = Infinity, max = -Infinity;
  for (let z = tz; z <= tz + d; z++) for (let x = tx; x <= tx + w; x++) {
    const h = cornerHeight(g, x, z);
    if (h < min) min = h;
    if (h > max) max = h;
  }
  const spread = max - min, fill = Math.min(spread, cfg.fill), legs: Leg[] = [];
  let legMetres = 0;
  for (let z = tz; z <= tz + d; z++) for (let x = tx; x <= tx + w; x++) {
    if (x !== tx && x !== tx + w && z !== tz && z !== tz + d) continue; // edge corners only
    const len = max - cornerHeight(g, x, z) - cfg.fill;
    if (len > 1e-6) { legs.push({ cx: x, cz: z, len }); legMetres += len; }
  }
  const extra: Record<string, number> = {};
  if (legs.length) for (const [r, per] of Object.entries(cfg.legCost)) extra[r] = Math.max(cfg.minExtra, Math.ceil(legMetres * per - 1e-9));
  return { floor: max, min, spread, fill, legs, legMetres, extra, steep: spread > cfg.fill + cfg.legMax + 1e-9 };
}

/** `a` plus `b`, per resource. */
export function addCost(a: Record<string, number>, b: Record<string, number>): Record<string, number> {
  const out = { ...a };
  for (const [k, n] of Object.entries(b)) out[k] = (out[k] ?? 0) + n;
  return out;
}
