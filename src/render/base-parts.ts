// § base parts (M3 step 4, systems/build-mode.md; look Claude-led): the code-drawn power cable that hangs between a
// powered link and a building it reaches, the crates that fill a storage room as it fills, and the ramp at a door
// that sits above the ground outside (the explorer walks up it instead of popping onto the floor).
import * as THREE from 'three';
import type { CrateDef } from '../sim/solids';

/** Look numbers (Claude-led picks). */
export const BASE_LOOK = {
  cable: 0x2b2f33, cableRadius: 0.035, sag: 0.08, crate: 0xc49a5a, crateBand: 0x6f5636,
  ramp: 0x8a8178, rampWidth: 1.3, rampMin: 0.25,
};

/** A cable from `a` to `b` (world metres) sagging by `sag` of its length in the middle. */
export function cableMesh(a: THREE.Vector3, b: THREE.Vector3, mat: THREE.Material): THREE.Mesh {
  const mid = a.clone().lerp(b, 0.5);
  mid.y -= a.distanceTo(b) * BASE_LOOK.sag;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, BASE_LOOK.cableRadius, 5, false), mat);
  m.castShadow = true;
  return m;
}

/** A crate per slot of `crates` (blueprint data, Build 52: the slots the body bumps into) on a storage room's floor at
 * height `y` (local coords): `count()` sets how many show; slots in `skip` never show (a ladder stands there). Shares
 * one box geometry and two materials. */
export function crateStack(y: number, crates: CrateDef, geo: THREE.BufferGeometry, body: THREE.Material, band: THREE.Material,
  skip: Set<number> = new Set()): { obj: THREE.Group; count(n: number): void } {
  const obj = new THREE.Group();
  obj.name = 'crates';
  const s = crates.size;
  for (let i = 0; i < crates.at.length; i++) {
    const c = new THREE.Group();
    c.add(new THREE.Mesh(geo, body));
    const b = new THREE.Mesh(geo, band);
    b.scale.set(1.02, 0.16, 1.02);
    b.position.y = 0.42;
    c.add(b);
    c.scale.setScalar(s);
    c.position.set(crates.at[i][0], y, crates.at[i][1]);
    c.rotation.y = ((i * 37) % 11 - 5) * 0.02; // a little askew
    c.castShadow = true;
    obj.add(c);
  }
  return { obj, count(n) { obj.children.forEach((c, i) => { c.visible = i < n && !skip.has(i); }); } };
}

/** A ramp (world coords) from `top` (the floor at the doorway) down to `bottom` (the ground a tile out). */
export function rampMesh(top: THREE.Vector3, bottom: THREE.Vector3, geo: THREE.BufferGeometry, mat: THREE.Material): THREE.Mesh {
  const d = top.clone().sub(bottom), h = Math.hypot(d.x, d.z);
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(BASE_LOOK.rampWidth, 0.14, d.length());
  m.position.copy(bottom.clone().lerp(top, 0.5)).add(new THREE.Vector3(0, -0.07, 0));
  m.rotation.set(-Math.atan2(d.y, h), Math.atan2(d.x, d.z), 0, 'YXZ');
  m.receiveShadow = true;
  return m;
}
