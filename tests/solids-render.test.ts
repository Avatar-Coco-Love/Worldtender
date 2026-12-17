// § solids as drawn (Build 52, D-123): the view draws each room's furniture, crates, walls, the beacon and the tap
// inside the solids the body bumps into (data/blueprints.json), so the two never drift apart.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildingModel, defaultFills, moduleModel, BUILDING_LOOK, type Fill } from '../src/render/building-models';
import { crateStack } from '../src/render/base-parts';
import { wallRects, type CrateDef, type SolidDef } from '../src/sim/solids';
import blueprints from '../src/data/blueprints.json';

type Bp = { size: [number, number]; solids?: SolidDef[]; crates?: CrateDef; openings?: { side: string; at: number }[] };
const BPS = blueprints.blueprints as unknown as Record<string, Bp>;

/** Every vertex of `obj` (in its own frame), as [x, y, z]. */
function vertices(obj: THREE.Object3D): [number, number, number][] {
  obj.updateMatrixWorld(true);
  const inv = obj.matrixWorld.clone().invert(), out: [number, number, number][] = [], v = new THREE.Vector3();
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
      out.push([v.x, v.y, v.z]);
    }
  });
  return out;
}
const inSolid = (s: SolidDef, x: number, z: number, tol: number): boolean => s.r !== undefined
  ? Math.hypot(x - s.x, z - s.z) <= s.r + tol
  : Math.abs(x - s.x) <= s.w! / 2 + tol && Math.abs(z - s.z) <= s.d! / 2 + tol;

describe('the view draws inside the solids', () => {
  it('each room\'s furniture lies inside its solids', () => {
    for (const kind of ['storage', 'power']) {
      const bp = BPS[kind], detail = moduleModel(kind, bp.size, defaultFills(kind)).getObjectByName('detail')!;
      const out = vertices(detail).filter(([x, , z]) => !bp.solids!.some((s) => inSolid(s, x, z, 1e-3)));
      expect(bp.solids!.length).toBeGreaterThan(0);
      expect(out.length, `${kind}: ${out.length} vertices outside`).toBe(0);
    }
  });

  it('each storage crate lies inside its slot\'s solid, turned a little as drawn', () => {
    const c = BPS.storage.crates!, unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat = new THREE.MeshBasicMaterial();
    const stack = crateStack(0, c, unit, mat, mat);
    stack.count(c.at.length);
    stack.obj.children.forEach((crate, i) => {
      const b = new THREE.Box3().setFromObject(crate), h = c.size / 2 + c.pad, [x, z] = c.at[i];
      expect(b.min.x).toBeGreaterThanOrEqual(x - h - 1e-6);
      expect(b.max.x).toBeLessThanOrEqual(x + h + 1e-6);
      expect(b.min.z).toBeGreaterThanOrEqual(z - h - 1e-6);
      expect(b.max.z).toBeLessThanOrEqual(z + h + 1e-6);
    });
  });

  it('walls, doorways and windows at body height lie inside the wall solids (trim may stand out a little)', () => {
    for (const kind of ['shelter', 'storage', 'power', 'corridor']) {
      const bp = BPS[kind], fills = defaultFills(kind) as Fill[][];
      // a doorway and a window somewhere, to cover both
      for (const [i, o] of (bp.openings ?? []).entries()) fills[['s', 'e', 'n', 'w'].indexOf(o.side)][o.at] = i === 0 ? 'door' : i === 1 ? 'window' : 'open';
      const rects = wallRects(bp as never, fills, blueprints.walls, BUILDING_LOOK.tile);
      const model = moduleModel(kind, bp.size, fills), tol = 0.12; // sills, trims and the storage room's metal ribs
      for (let s = 0; s < 4; s++) {
        const out = vertices(model.getObjectByName(`wall${s}`)!).filter(([x, y, z]) => y > BUILDING_LOOK.floor + 0.15 && y < BUILDING_LOOK.floor + 1.8 &&
          !rects.some((r) => x >= r[0] - tol && x <= r[2] + tol && z >= r[1] - tol && z <= r[3] + tol));
        expect(out.length, `${kind} side ${s}: ${out.length} vertices outside`).toBe(0);
      }
    }
  });

  it('the beacon and the tap stand inside their solid', () => {
    for (const kind of ['beacon', 'tap']) {
      const s = BPS[kind].solids![0], b = new THREE.Box3().setFromObject(buildingModel(kind));
      expect(b.min.x).toBeGreaterThanOrEqual(s.x - s.w! / 2 - 1e-3);
      expect(b.max.x).toBeLessThanOrEqual(s.x + s.w! / 2 + 1e-3);
      expect(b.min.z).toBeGreaterThanOrEqual(s.z - s.d! / 2 - 1e-3);
      expect(b.max.z).toBeLessThanOrEqual(s.z + s.d! / 2 + 1e-3);
    }
  });
});
