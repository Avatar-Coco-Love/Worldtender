// § base parts (M3 step 4, systems/build-mode.md; look Claude-led): the code-drawn power cable that hangs between a
// powered link and a building it reaches, the crates that fill a storage room as it fills, and the ramp at a door
// that sits above the ground outside (the explorer walks up it instead of popping onto the floor).
import * as THREE from 'three';

/** Look numbers (Claude-led picks). */
export const BASE_LOOK = {
  cable: 0x2b2f33, cableRadius: 0.035, sag: 0.08, crate: 0xc49a5a, crateBand: 0x6f5636, crates: 6, crateSize: 0.72,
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

/** Up to `BASE_LOOK.crates` crates on a storage room's floor at height `y` (local coords, 6 m room): `count()` sets
 * how many show. Shares one box geometry and two materials. */
export function crateStack(y: number, geo: THREE.BufferGeometry, body: THREE.Material, band: THREE.Material):
  { obj: THREE.Group; count(n: number): void } {
  const obj = new THREE.Group();
  obj.name = 'crates';
  const s = BASE_LOOK.crateSize;
  for (let i = 0; i < BASE_LOOK.crates; i++) {
    const c = new THREE.Group(), col = i % 2, row = Math.floor(i / 2) % 3;
    c.add(new THREE.Mesh(geo, body));
    const b = new THREE.Mesh(geo, band);
    b.scale.set(1.02, 0.16, 1.02);
    b.position.y = 0.42;
    c.add(b);
    c.scale.setScalar(s);
    c.position.set(0.45 + col * (s + 0.12), y, -1.3 + row * (s + 0.25));
    c.rotation.y = ((i * 37) % 11 - 5) * 0.02; // a little askew
    c.castShadow = true;
    obj.add(c);
  }
  return { obj, count(n) { obj.children.forEach((c, i) => { c.visible = i < n; }); } };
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
