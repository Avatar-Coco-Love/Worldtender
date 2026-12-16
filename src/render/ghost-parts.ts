// § ghost parts (split from render/building-view.ts in Build 46, word for word): the see-through copy of a model, the
// scaffold lines of an unfinished piece and the hatch stripes of a ghost that does not fit.
import * as THREE from 'three';

/** A copy of a model with see-through materials (shared per opacity). */
const seeThrough = new Map<string, THREE.Material>();
export function faded(model: THREE.Group, opacity: number): THREE.Group {
  const out = model.clone();
  out.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const src = m.material as THREE.MeshStandardMaterial, key = `${src.uuid}|${opacity}`;
    let mat = seeThrough.get(key);
    if (!mat) { mat = src.clone(); Object.assign(mat, { transparent: true, opacity: opacity * src.opacity, depthWrite: false }); seeThrough.set(key, mat); }
    m.material = mat;
    m.castShadow = false;
  });
  return out;
}

/** Scaffold: corner poles, rings and braces in a unit-high box (scaled to the work done). */
export function scaffoldGeometry(w: number, d: number): THREE.BufferGeometry {
  const x = w / 2, z = d / 2, v: number[] = [];
  const seg = (a: number[], b: number[]): void => { v.push(...a, ...b); };
  const c = [[-x, -z], [x, -z], [x, z], [-x, z]];
  for (const [px, pz] of c) seg([px, 0, pz], [px, 1, pz]);
  for (const y of [0.25, 0.5, 0.75, 1]) for (let i = 0; i < 4; i++) seg([c[i][0], y, c[i][1]], [c[(i + 1) % 4][0], y, c[(i + 1) % 4][1]]);
  for (let i = 0; i < 4; i++) seg([c[i][0], 0, c[i][1]], [c[(i + 1) % 4][0], 1, c[(i + 1) % 4][1]]);
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
}

/** Diagonal stripes, drawn in code, for a footprint that does not fit. */
export function hatchTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = '#fff';
  g.lineWidth = 12;
  for (let k = -64; k <= 128; k += 32) { g.beginPath(); g.moveTo(k, 64); g.lineTo(k + 64, 0); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
