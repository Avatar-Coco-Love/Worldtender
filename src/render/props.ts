// § props: the seabed's models. The last pool's water; rock, pebble and dead-coral shapes (placed per chunk in
// chunk-props.ts); drifting dust; the explorer (stand-in until the player model, M3).
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, makeRng } from '../world/noise';
import { PALETTE, fadeDetail, makeDotTexture, type DetailTextures } from './materials';

/** Seed for the shapes' own noise (rock lumps, dust); placement uses the map's seed (world/scatter.ts). */
export const SHAPE_SEED = 7;
const SALT = { dust: 5 };

// § water: the last pool, a sky-reflecting surface with moving ripples (high) or a smooth gloss (low).
export function makeWater(tex: DetailTextures | null, sky: THREE.Texture | null, size: number, level = 0): THREE.Mesh {
  // Its own, stronger sky reflection: the scene's environment light is kept soft for the sand.
  const m = new THREE.MeshPhysicalMaterial({ color: PALETTE.water, transparent: true, opacity: 0.88, roughness: 0.06,
    metalness: 0, clearcoat: 0.6, envMap: sky, envMapIntensity: 1.3 });
  if (tex) {
    m.normalMap = tex.waterN.clone();
    m.normalMap.repeat.set(10, 10);
    m.normalScale.set(0.35, 0.35);
    fadeDetail(m);
  }
  const w = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m);
  w.rotation.x = -Math.PI / 2;
  w.position.y = level;
  w.receiveShadow = true;
  return w;
}

// § rocks: noise-displaced, squashed icospheres
export function rockGeometry(r: number, detail: number, rnd: () => number): THREE.BufferGeometry {
  // Weld the icosphere's corners first, so normals are shared and the rock shades smooth, not faceted.
  const ico = new THREE.IcosahedronGeometry(r, detail);
  ico.deleteAttribute('normal');
  ico.deleteAttribute('uv');
  const g = mergeVertices(ico), p = g.getAttribute('position'), v = new THREE.Vector3();
  ico.dispose();
  const o = rnd() * 100;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    v.multiplyScalar(1 + (fbm(n.x * 1.6 + o, n.y * 1.6 + n.z * 1.3, SHAPE_SEED, 4) - 0.5) * 0.75);
    v.y *= 0.7;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  addSphereUv(g);
  return g;
}

/** Spherical UVs so the rock-grain normal map has somewhere to sit (after welding, the old UVs are gone). */
function addSphereUv(g: THREE.BufferGeometry): void {
  const p = g.getAttribute('position'), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    uv[i * 2] = (Math.atan2(z, x) / (2 * Math.PI) + 0.5) * 2;
    uv[i * 2 + 1] = (Math.atan2(y, Math.hypot(x, z)) / Math.PI + 0.5) * 2;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

export function rockMaterial(tex: DetailTextures | null): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: PALETTE.rock, roughness: 0.85 });
  if (tex) { m.normalMap = tex.rockN; m.normalScale.set(1.1, 1.1); fadeDetail(m); }
  return m;
}

// § coral: dead branching coral, bleached
export const coralMaterial = (): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: PALETTE.coral, roughness: 0.8 });

/** One coral head as a single geometry (one draw call; D-065): a trunk that splits in three, three times. `rnd`
 * bends the branches. Built as a tree of transforms, then every branch is baked into one merged mesh. */
export function coralGeometry(rnd: () => number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const branch = (len: number, rad: number, depth: number, frame: THREE.Matrix4): void => {
    const g = new THREE.CylinderGeometry(rad * 0.6, rad, len, 8);
    g.translate(0, len / 2, 0);
    g.applyMatrix4(frame);
    parts.push(g);
    if (depth > 0) for (let k = 0; k < 3; k++) {
      const o = new THREE.Object3D();
      o.position.y = len * (0.55 + k * 0.18);
      o.rotation.set((rnd() - 0.5) * 1.4, rnd() * 6.28, (rnd() - 0.5) * 1.4);
      o.updateMatrix();
      branch(len * 0.62, rad * 0.62, depth - 1, frame.clone().multiply(o.matrix));
    }
  };
  branch(1.3, 0.14, 3, new THREE.Matrix4());
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  merged.computeBoundingSphere();
  return merged;
}

/** One coral head as a mesh (the asset viewer's model). */
export function coralModel(rnd: () => number, m: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(coralGeometry(rnd), m);
  mesh.castShadow = true;
  return mesh;
}

// § dust: motes drifting in the warm air (high quality only). `dot`: left out = make one, null = none (tests).
export function makeDust(count: number, span = 80, height = 12, dot?: THREE.Texture | null): THREE.Points {
  const rnd = makeRng(SHAPE_SEED, SALT.dust), a = new Float32Array(count * 3);
  for (let k = 0; k < count; k++) { a[k * 3] = (rnd() - 0.5) * span; a[k * 3 + 1] = rnd() * height; a[k * 3 + 2] = (rnd() - 0.5) * span; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const map = dot === undefined ? makeDotTexture() : dot;
  return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff1dc, size: 0.12, map, transparent: true,
    opacity: 0.5, depthWrite: false }));
}

// § explorer: suit, legs, helmet with visor, backpack. `explorerModel` stands at the origin facing +z.
export function explorerModel(): THREE.Group {
  const g = new THREE.Group();
  const std = (color: number, roughness: number, metalness = 0): THREE.MeshStandardMaterial =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.75, 6, 20), std(PALETTE.suit, 0.7));
  body.position.y = 0.95;
  const legs = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.4, 4, 20), std(PALETTE.dark, 0.8));
  legs.position.y = 0.45;
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 20), std(0xeeeeee, 0.4));
  helm.position.y = 1.68;
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 20, -0.9, 1.8, 0.9, 1.1), std(0x10263a, 0.08, 0.6));
  visor.position.set(0, 1.7, 0.08);
  visor.rotation.y = Math.PI / 2;
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.7, 0.3), std(PALETTE.metal, 0.4, 0.4));
  pack.position.set(0, 1.05, -0.36);
  g.add(body, legs, helm, visor, pack);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return g;
}
