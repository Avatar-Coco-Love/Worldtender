// § power (M3 step 4, systems/build-mode.md; Q-023 option a, Proposed): a link (pieces joined through openings) that
// holds a finished power unit is a **source**. It powers its own pieces, then reaches any other finished building whose
// footprint lies within `powerReach` metres of one of its pieces; a reached building brings its whole link along, and
// a cable is drawn to it (no wiring screens). Power does not hop on from a reached link. Each source gives the
// `output` of its power units; pieces take their `draw` in turn (own pieces by id, then reached links nearest first)
// and a piece that would go over stays dark. Numbers come from data/blueprints.json.
import { layoutKey, linksOf, memoByLayout } from './modules';
import { footprint, standsAlone, type BuildConfig, type Building } from './build';

/** A cable from a source link's piece to a reached building: the nearest points of the two footprints, in tiles. */
export interface Cable { from: number; to: number; ax: number; az: number; bx: number; bz: number }

export interface PowerInfo {
  /** Finished buildings with power. */
  powered: Set<number>;
  /** Per building id: its source's output and what that source's pieces draw now (for "Power 6 / 10"). */
  budget: Map<number, { used: number; output: number }>;
  cables: Cable[];
}

/** A footprint as a tile rectangle [x0, z0, x1, z1) (corners in tile units). */
export function rectOf(cfg: BuildConfig, b: Building): [number, number, number, number] {
  const f = footprint(cfg.blueprints[b.type], b.rot);
  return [b.tx, b.tz, b.tx + f.w, b.tz + f.d];
}

/** Gap in tiles between two rectangles (0 when they touch or overlap) and the nearest point on each. */
export function rectGap(a: number[], b: number[]): { gap: number; ax: number; az: number; bx: number; bz: number } {
  const near = (lo1: number, hi1: number, lo2: number, hi2: number): [number, number] => {
    if (hi1 <= lo2) return [hi1, lo2];
    if (hi2 <= lo1) return [lo1, hi2];
    const m = (Math.max(lo1, lo2) + Math.min(hi1, hi2)) / 2; // overlapping span: meet in its middle
    return [m, m];
  };
  const [ax, bx] = near(a[0], a[2], b[0], b[2]), [az, bz] = near(a[1], a[3], b[1], b[3]);
  return { gap: Math.hypot(bx - ax, bz - az), ax, az, bx, bz };
}

const powerMemo = memoByLayout<PowerInfo>();

/** Who has power, each source's budget and the cables, for finished buildings. `tile`: metres per tile. Read-only:
 * the same answer comes back while the finished layout is unchanged (it is asked every frame). */
export function powerOf(cfg: BuildConfig, buildings: Building[], tile: number): PowerInfo {
  return powerMemo(cfg, `${tile}${layoutKey(buildings, true)}`, () => findPower(cfg, buildings, tile));
}

function findPower(cfg: BuildConfig, buildings: Building[], tile: number): PowerInfo {
  // a beacon has its own cell (M4 step 1b), a tap needs none (Build 48): never reached, so no cable runs to them
  const done = buildings.filter((b) => b.built >= 1 && cfg.blueprints[b.type] && !standsAlone(cfg.blueprints[b.type]));
  const link = linksOf(cfg, done), groups = new Map<number, Building[]>();
  for (const b of done) {
    const n = link.get(b.id)!;
    if (!groups.has(n)) groups.set(n, []);
    groups.get(n)!.push(b);
  }
  const output = (g: Building[]): number => g.reduce((a, b) => a + (cfg.blueprints[b.type].output ?? 0), 0);
  const sources = [...groups.entries()].filter(([, g]) => g.some((b) => cfg.blueprints[b.type].makesPower));
  const reach = (cfg.powerReach ?? 0) / tile;
  // § claim: every other link goes to its nearest source within reach (ties: the lower link number).
  const claim = new Map<number, { src: number; gap: number; cable: Cable }>();
  for (const [n, g] of groups) {
    if (sources.some(([s]) => s === n)) continue;
    for (const [s, sg] of sources) for (const a of sg) for (const b of g) {
      const r = rectGap(rectOf(cfg, a), rectOf(cfg, b));
      const was = claim.get(n);
      if (r.gap <= reach + 1e-9 && (!was || r.gap < was.gap - 1e-9))
        claim.set(n, { src: s, gap: r.gap, cable: { from: a.id, to: b.id, ax: r.ax, az: r.az, bx: r.bx, bz: r.bz } });
    }
  }
  const out: PowerInfo = { powered: new Set(), budget: new Map(), cables: [] };
  for (const [s, sg] of sources) {
    const budget = { used: 0, output: output(sg) };
    const reached = [...claim.entries()].filter(([, c]) => c.src === s).sort((a, b) => a[1].gap - b[1].gap || a[0] - b[0]);
    const turns: { pieces: Building[]; cable: Cable | null }[] = [{ pieces: sg, cable: null },
      ...reached.map(([n, c]) => ({ pieces: groups.get(n)!, cable: c.cable }))];
    for (const t of turns) {
      let any = false;
      for (const b of [...t.pieces].sort((x, y) => x.id - y.id)) {
        out.budget.set(b.id, budget);
        const draw = cfg.blueprints[b.type].draw ?? 0;
        if (budget.used + draw > budget.output) continue;
        budget.used += draw;
        out.powered.add(b.id);
        any = true;
      }
      if (any && t.cable) out.cables.push(t.cable);
    }
  }
  return out;
}
