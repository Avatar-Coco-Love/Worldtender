// § field view (M4 step 1b, systems/survival.md § Build 39, D-096): the suit-charge fields as faint teal rings on the
// ground, one per beacon and one per powered link (sim/survival.ts `fieldRings`): the field's outline, a rectangle
// grown by its radius, so rounded at the corners. A ribbon that follows the ground, shown in build mode and while the
// charge is low (main.ts decides). It also pulses every beacon's light slowly (one shared material; steady with
// reduced motion).
import * as THREE from 'three';
import { groundAt, type Grid } from '../sim/grid';
import type { FieldRing } from '../sim/survival';
import { BUILDING_LOOK, beaconLight } from './building-models';

/** Look numbers (Claude-led picks): ring colour, opacity (base rings a little fainter), ribbon width, height over
 * the ground and the spacing of points along it (metres). */
export const FIELD_LOOK = { color: 0x52e0d0, beaconAlpha: 0.42, baseAlpha: 0.3, width: 0.28, lift: 0.12, step: 0.8 };

export interface FieldView {
  group: THREE.Group;
  /** Draw these rings (rebuilt only when they change); `show` false hides them all. */
  sync(rings: FieldRing[], show: boolean): void;
  /** Per frame: the beacon lights' slow pulse. */
  frame(dt: number): void;
  /** Drawn counts (tests): rings shown and how many are beacons'. */
  info(): { rings: number; beacons: number; shown: boolean };
}

/** Points along the outline of rectangle (x0, z0)–(x1, z1) grown by r, with their outward normals. */
export function outline(f: FieldRing, step = FIELD_LOOK.step): { x: number; z: number; nx: number; nz: number }[] {
  const out: { x: number; z: number; nx: number; nz: number }[] = [];
  const corners = [[f.x1, f.z1, 0], [f.x0, f.z1, Math.PI / 2], [f.x0, f.z0, Math.PI], [f.x1, f.z0, 1.5 * Math.PI]] as const;
  const arcN = Math.max(4, Math.ceil((f.r * Math.PI) / 2 / step));
  corners.forEach(([cx, cz, a0], i) => {
    for (let k = 0; k <= arcN; k++) {
      const a = a0 + (k / arcN) * (Math.PI / 2), nx = Math.cos(a), nz = Math.sin(a);
      out.push({ x: cx + nx * f.r, z: cz + nz * f.r, nx, nz });
    }
    const [ex, ez] = corners[(i + 1) % 4], a1 = a0 + Math.PI / 2, nx = Math.cos(a1), nz = Math.sin(a1);
    const len = Math.hypot(ex - cx, ez - cz), n = Math.floor(len / step);
    for (let k = 1; k < n; k++) out.push({ x: cx + ((ex - cx) * k) / n + nx * f.r, z: cz + ((ez - cz) * k) / n + nz * f.r, nx, nz });
  });
  return out;
}

/** A closed ribbon along the outline, draped on the ground. */
function ribbon(g: Grid, f: FieldRing): THREE.BufferGeometry {
  const pts = outline(f), pos: number[] = [], idx: number[] = [], h = FIELD_LOOK.width / 2;
  for (const p of pts) {
    for (const s of [-h, h]) {
      const x = p.x + p.nx * s, z = p.z + p.nz * s;
      pos.push(x, groundAt(g, x, z) + FIELD_LOOK.lift, z);
    }
  }
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = 2 * i, b = 2 * ((i + 1) % n);
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  return geo;
}

export function makeFieldView(grid: Grid): FieldView {
  const group = new THREE.Group();
  group.name = 'fields';
  const mat = (opacity: number): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ color: FIELD_LOOK.color, transparent: true,
    opacity, depthWrite: false, side: THREE.DoubleSide });
  const beaconMat = mat(FIELD_LOOK.beaconAlpha), baseMat = mat(FIELD_LOOK.baseAlpha);
  let key = '', beacons = 0, t = 0;
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; // steady glow
  return {
    group,
    sync(rings, show) {
      group.visible = show;
      if (!show) return;
      const k = rings.map((r) => `${r.beacon ? 'b' : 'l'}${r.x0},${r.z0},${r.x1},${r.z1},${r.r}`).join(';');
      if (k === key) return;
      key = k;
      for (const c of [...group.children]) { group.remove(c); (c as THREE.Mesh).geometry.dispose(); }
      for (const r of rings) {
        const m = new THREE.Mesh(ribbon(grid, r), r.beacon ? beaconMat : baseMat);
        m.renderOrder = 2;
        m.name = r.beacon ? 'beacon field' : 'base field';
        group.add(m);
      }
      beacons = rings.filter((r) => r.beacon).length;
    },
    frame(dt) {
      t += still ? 0 : dt;
      const [lo, hi] = BUILDING_LOOK.beaconGlow, w = 0.5 + 0.5 * Math.sin((t * 2 * Math.PI) / BUILDING_LOOK.beaconPulse);
      beaconLight().emissiveIntensity = lo + (hi - lo) * w;
    },
    info: () => ({ rings: group.visible ? group.children.length : 0, beacons: group.visible ? beacons : 0, shown: group.visible }),
  };
}
