// § forgiving taps (Build 49, D-118): pure picking, no DOM and no Three.js, so Vitest runs it headless.
// A tap within a screen radius of a target (the ladder, a doorway, a resource node) goes to that target rather than
// the ground under the finger; among targets the nearest wins. And a tap on a base's wall or roof goes inside it
// (B-040: the tap ray used to pass through buildings to the terrain behind them).

/** Tuning (data/touch.json): the snap radius in CSS pixels for a finger and for a mouse, and the most it may cover
 * on the ground, in metres (`maxMetres`, Audit 50, B-042; resource nodes too). */
export interface SnapConfig { touchPx: number; mousePx: number; maxMetres?: number }

/** The snap radius for a pointer, in CSS pixels. CSS pixels already scale with the screen's pixel ratio (a 44 px
 * circle is about the same size under a finger on any phone), so the pointer kind sets it: a mouse is precise and
 * gets the smaller radius. `pxPerMetre` (how many CSS px one metre spans where the tap lands) caps it at `maxMetres`
 * of ground: zoomed out a metre is ~9 px, and 44 px reached ~5 m, so every tap inside a shelter climbed its ladder or
 * went out of its door (B-042). Left out: no cap. */
export function snapRadius(cfg: SnapConfig, pointerType: string, pxPerMetre = Infinity): number {
  const r = pointerType === 'mouse' ? cfg.mousePx : cfg.touchPx;
  return cfg.maxMetres === undefined || !(pxPerMetre > 0) ? r : Math.min(r, pxPerMetre * cfg.maxMetres);
}

/** A target on screen: its points (a tall ladder has several along its height) and what a tap on it does. */
export interface ScreenTarget<T> { points: { x: number; y: number }[]; what: T }

/** The nearest target with a point within `radius` px of (x, y), or null (the tap then walks to the ground). */
export function nearestTarget<T>(x: number, y: number, targets: ScreenTarget<T>[], radius: number): { what: T; d: number } | null {
  let best: { what: T; d: number } | null = null;
  for (const t of targets) for (const p of t.points) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d <= radius && (!best || d < best.d)) best = { what: t.what, d };
  }
  return best;
}

export interface Vec3 { x: number; y: number; z: number }
/** A building as a box: its footprint (x0..x1, z0..z1) from its foundation `y0` up to its roof `y1`, and the height
 * of the floor inside (`floor`). */
export interface Box { x0: number; z0: number; x1: number; z1: number; y0: number; y1: number; floor: number }

/** Where along ray `o + t·d` (t ≥ 0) it first enters `box`, or null when it misses (slab method). */
export function rayBoxEntry(o: Vec3, d: Vec3, box: Box): number | null {
  let lo = 0, hi = Infinity;
  for (const [p, v, a, b] of [[o.x, d.x, box.x0, box.x1], [o.y, d.y, box.y0, box.y1], [o.z, d.z, box.z0, box.z1]]) {
    if (Math.abs(v) < 1e-12) { if (p < a || p > b) return null; continue; }
    let t0 = (a - p) / v, t1 = (b - p) / v;
    if (t0 > t1) [t0, t1] = [t1, t0];
    lo = Math.max(lo, t0); hi = Math.min(hi, t1);
    if (lo > hi) return null;
  }
  return lo;
}

/** A tap ray that meets a building before the terrain (`groundT`: where it meets the terrain, Infinity if not) lands
 * inside that building: where the ray crosses its floor when that is inside the footprint (a tap on the floor seen
 * through a faded roof, or on the roof itself), else the wall or roof point it hit, kept `inset` metres inside the
 * footprint. Null: no building in front of the terrain. Returns the building's index in `boxes` too. */
export function tapInside(o: Vec3, d: Vec3, boxes: Box[], groundT: number, inset: number): { x: number; z: number; index: number } | null {
  let best = -1, bt = groundT;
  boxes.forEach((b, i) => { const t = rayBoxEntry(o, d, b); if (t !== null && t < bt) { bt = t; best = i; } });
  if (best < 0) return null;
  const b = boxes[best], inside = (x: number, z: number): boolean => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
  if (Math.abs(d.y) > 1e-9) {
    const tf = (b.floor - o.y) / d.y, fx = o.x + d.x * tf, fz = o.z + d.z * tf;
    if (tf >= 0 && inside(fx, fz)) return { x: clamp(fx, b.x0 + inset, b.x1 - inset), z: clamp(fz, b.z0 + inset, b.z1 - inset), index: best };
  }
  const hx = o.x + d.x * bt, hz = o.z + d.z * bt;
  return { x: clamp(hx, b.x0 + inset, b.x1 - inset), z: clamp(hz, b.z0 + inset, b.z1 - inset), index: best };
}

const clamp = (v: number, lo: number, hi: number): number => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
