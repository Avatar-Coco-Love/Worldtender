// § cutaway (M3 step 3, D-040; look Claude-led): when the explorer stands inside a finished piece, every piece of its
// link fades its roof to 0 and its walls that face the camera to `wall` (15 %) over `seconds` (0.25 s); outside,
// the base looks whole. Reduced motion: instant. Works on the part groups of render/building-models.ts.
// M3 step 5a (systems/floors.md): only a ground piece counts as "inside"; the link's upper pieces then fade away
// whole (the floor above fades with the roof). Build mode's floor switch dims every piece on the other floor.
// Step 5b: "inside" is on the explorer's floor (`floor`): upstairs, the upper room's roof and facing walls fade and the
// rooms below stay whole.
import * as THREE from 'three';
import { footprint, levelOf, type Building, type BuildConfig } from '../sim/build';
import { linksOf, SIDES } from '../sim/modules';

export interface Cutaway {
  /** Ease every piece's roof and walls toward what the explorer on tile (tx, tz) should see. */
  update(dt: number, cfg: BuildConfig, buildings: Building[], tx: number, tz: number, forward: { x: number; z: number },
    shellOf: (id: number) => THREE.Object3D | null, show?: number | null, floor?: number): void;
  /** The lowest opacity of any part of piece `id` now (1 = whole). */
  least(id: number): number;
  /** The opacity of piece `id`'s floor now (an upper floor faded away takes its lamp and crates with it). */
  floor(id: number): number;
  /** A piece was redrawn or removed: start it whole again. */
  forget(id: number): void;
  /** Pieces faded at all right now (tests). */
  faded(): number;
}

const PARTS = ['roof', 'wall0', 'wall1', 'wall2', 'wall3', 'floor', 'detail'] as const;
/** Opacity of pieces on the floor build mode is not showing (Claude-led). */
const DIM = 0.28;
/** A wall faces the camera when its outward side points this much toward the viewer. */
const FACING = 0.25;

/** See-through copies of the shared materials, per 5 % step of opacity. */
const copies = new Map<string, THREE.Material>();
function setOpacity(part: THREE.Object3D, o: number): void {
  for (const c of part.children) {
    const m = c as THREE.Mesh;
    if (!m.isMesh) continue;
    const src = (m.userData.src ??= m.material) as THREE.Material;
    m.visible = o > 0.001;
    m.castShadow = o >= 0.999 && !src.transparent; // the window pane never casts
    if (o >= 0.999) { m.material = src; continue; }
    const step = Math.round(o * 20) / 20, key = `${src.uuid}|${step}`;
    let mat = copies.get(key);
    if (!mat) { mat = src.clone(); Object.assign(mat, { transparent: true, opacity: step * src.opacity, depthWrite: false }); copies.set(key, mat); }
    m.material = mat;
  }
}

export function makeCutaway(fade: { seconds: number; wall: number }): Cutaway {
  const now = new Map<number, number[]>(); // per piece: roof, wall0–wall3 opacity
  const reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  return {
    update(dt, cfg, buildings, tx, tz, forward, shellOf, show = null, floor = 0) {
      const inside = buildings.find((b) => {
        const bp = cfg.blueprints[b.type];
        if (!bp || b.built < 1 || levelOf(b) !== floor) return false;
        const f = footprint(bp, b.rot);
        return tx >= b.tx && tz >= b.tz && tx < b.tx + f.w && tz < b.tz + f.d;
      });
      const links = inside ? linksOf(cfg, buildings) : null, mine = inside ? links!.get(inside.id) : -1;
      const k = reduce?.matches ? 1 : Math.min(1, dt / Math.max(1e-3, fade.seconds));
      for (const b of buildings) {
        if (b.built < 1) continue;
        const shell = shellOf(b.id);
        if (!shell) continue;
        const cutHere = links?.get(b.id) === mine, above = levelOf(b) > floor, below = levelOf(b) < floor;
        const cur = now.get(b.id) ?? PARTS.map(() => 1);
        const want = PARTS.map((_, i) => {
          if (show !== null && levelOf(b) !== show) return DIM;
          if (!cutHere || below) return 1;
          if (i === 0 || above) return 0;
          if (i > 4) return 1;
          const [dx, dz] = SIDES[(i - 1 + b.rot) % 4]; // the wall's outward side on the map
          return dx * forward.x + dz * forward.z < -FACING ? fade.wall : 1;
        });
        let changed = !now.has(b.id);
        for (let i = 0; i < PARTS.length; i++) {
          const d = want[i] - cur[i]; // one full opacity per `seconds`
          if (Math.abs(d) < 1e-4) continue;
          cur[i] = Math.abs(d) <= k ? want[i] : cur[i] + Math.sign(d) * k;
          changed = true;
        }
        now.set(b.id, cur);
        if (changed) PARTS.forEach((p, i) => { const g = shell.getObjectByName(p); if (g) setOpacity(g, cur[i]); });
      }
    },
    forget: (id) => { now.delete(id); },
    least: (id) => Math.min(...(now.get(id) ?? [1])),
    floor: (id) => now.get(id)?.[PARTS.indexOf('floor')] ?? 1,
    faded: () => [...now.values()].filter((v) => v.some((o) => o < 0.999)).length,
  };
}
