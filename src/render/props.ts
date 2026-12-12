// § props: the seabed's contents for the scaffold scene. Smooth terrain coloured by height, slope and noise; the
// last pool; rocks, pebbles and dead coral; drifting dust; the explorer (stand-in until the player model, M3).
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, makeRng, smoothstep } from '../world/noise';
import { TERRAIN, heightAt } from '../world/terrain';
import { PALETTE, fadeDetail, makeDotTexture, type DetailTextures } from './materials';
import type { QualityPreset } from './quality';
import { CAMERA } from './camera-rig';

/** One salt per kind of draw (CLAUDE.md: seeded randomness, separate salt per draw). */
const SALT = { rocks: 1, rockShape: 2, coral: 3, pebbles: 4, dust: 5 };
const UV_REPEAT = 28;
const col = (k: keyof typeof PALETTE): THREE.Color => new THREE.Color(PALETTE[k]);

// § terrain mesh
/** A square of seabed `size` m across centred on (cx, cz), coloured by height, slope and noise. The asset viewer
 * shows a small patch; the scene uses the whole map. Heights stay relative to the world (y = heightAt). */
export function terrainGeometry(size: number, segments: number, cx = 0, cz = 0): THREE.BufferGeometry {
  const { waterLevel: W, seed } = TERRAIN;
  const g = new THREE.PlaneGeometry(size, size, segments, segments);
  g.rotateX(-Math.PI / 2);
  g.translate(cx, 0, cz);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
  g.computeVertexNormals();
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * UV_REPEAT, uv.getY(i) * UV_REPEAT);
  const nrm = g.getAttribute('normal');
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color(), t = new THREE.Color();
  const [sand, sand2, salt, algae, wet, rock, rock2, band] =
    (['sand', 'sand2', 'salt', 'algae', 'wet', 'rock', 'rock2', 'band'] as const).map(col);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), ny = nrm.getY(i);
    c.copy(sand).lerp(sand2, fbm(x * 0.08, z * 0.08, seed, 3));
    c.lerp(salt, smoothstep(0.62, 0.7, fbm(x * 0.05 + 40, z * 0.05, seed, 4)) * smoothstep(0.9, 0.97, ny) * 0.85);
    c.lerp(algae, smoothstep(W + 2.5, W + 0.8, y) * 0.5);
    c.lerp(wet, smoothstep(W + 0.9, W + 0.1, y));
    t.copy(rock).lerp(rock2, fbm(x * 0.2, z * 0.2, seed, 2));
    if (y > 6) t.lerp(band, (Math.sin(y * 1.7) * 0.5 + 0.5) * 0.6);
    c.lerp(t, smoothstep(0.86, 0.7, ny));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

export function terrainMaterial(tex: DetailTextures | null): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  if (tex) { m.normalMap = tex.sandN; m.normalScale.set(0.35, 0.35); m.map = tex.tint; fadeDetail(m); }
  return m;
}

export function makeTerrain(q: QualityPreset, tex: DetailTextures | null): THREE.Mesh {
  const mesh = new THREE.Mesh(terrainGeometry(TERRAIN.size, q.terrainSegments), terrainMaterial(tex));
  mesh.receiveShadow = true;
  mesh.castShadow = q.softShadows; // coarse low-quality shadow maps streak where hills shadow themselves
  return mesh;
}

// § water: the last pool, a sky-reflecting surface with moving ripples (high) or a smooth gloss (low).
export function makeWater(tex: DetailTextures | null, sky: THREE.Texture | null, size = TERRAIN.size): THREE.Mesh {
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
  w.position.y = TERRAIN.waterLevel;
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
    v.multiplyScalar(1 + (fbm(n.x * 1.6 + o, n.y * 1.6 + n.z * 1.3, TERRAIN.seed, 4) - 0.5) * 0.75);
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

const nearExplorer = (x: number, z: number, r: number): boolean =>
  Math.hypot(x - TERRAIN.explorer.x, z - TERRAIN.explorer.z) < r;

export function rockMaterial(tex: DetailTextures | null): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: PALETTE.rock, roughness: 0.85 });
  if (tex) { m.normalMap = tex.rockN; m.normalScale.set(1.1, 1.1); fadeDetail(m); }
  return m;
}

export function makeRocks(q: QualityPreset, tex: DetailTextures | null): THREE.Group {
  const grp = new THREE.Group();
  const m = rockMaterial(tex);
  const place = makeRng(TERRAIN.seed, SALT.rocks), shape = makeRng(TERRAIN.seed, SALT.rockShape);
  for (let k = 0; k < 46; k++) {
    const x = (place() - 0.5) * 110, z = (place() - 0.5) * 110, r = 0.6 + place() ** 2 * 3.2, spin = place() * 6;
    const y = heightAt(x, z);
    if (nearExplorer(x, z, 4) || y < TERRAIN.waterLevel + 0.2) continue;
    const rock = new THREE.Mesh(rockGeometry(r, q.detail ? 4 : 2, shape), m);
    rock.position.set(x, y - r * 0.08, z);
    rock.rotation.y = spin;
    rock.castShadow = rock.receiveShadow = true;
    grp.add(rock);
  }
  if (q.pebbles > 0) {
    const rnd = makeRng(TERRAIN.seed, SALT.pebbles);
    const im = new THREE.InstancedMesh(rockGeometry(0.18, 1, rnd), m, q.pebbles), o = new THREE.Object3D();
    for (let k = 0; k < q.pebbles; k++) {
      const x = (rnd() - 0.5) * 120, z = (rnd() - 0.5) * 120;
      o.position.set(x, heightAt(x, z), z);
      o.rotation.set(rnd() * 3, rnd() * 3, 0);
      o.scale.setScalar(0.4 + rnd() * 1.4);
      o.updateMatrix();
      im.setMatrixAt(k, o.matrix);
    }
    im.castShadow = im.receiveShadow = true;
    grp.add(im);
  }
  return grp;
}

// § coral: dead branching coral, bleached
export const coralMaterial = (): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: PALETTE.coral, roughness: 0.8 });

/** One coral head: a trunk that splits in three, three times. `rnd` bends the branches. */
export function coralModel(rnd: () => number, m: THREE.Material): THREE.Group {
  const c = new THREE.Group();
  const branch = (len: number, rad: number, depth: number, parent: THREE.Object3D): void => {
    const g = new THREE.CylinderGeometry(rad * 0.6, rad, len, 8);
    g.translate(0, len / 2, 0);
    const b = new THREE.Mesh(g, m);
    b.castShadow = true;
    parent.add(b);
    if (depth > 0) for (let k = 0; k < 3; k++) {
      const o = new THREE.Object3D();
      o.position.y = len * (0.55 + k * 0.18);
      o.rotation.set((rnd() - 0.5) * 1.4, rnd() * 6.28, (rnd() - 0.5) * 1.4);
      b.add(o);
      branch(len * 0.62, rad * 0.62, depth - 1, o);
    }
  };
  branch(1.3, 0.14, 3, c);
  return c;
}

export function makeCoral(): THREE.Group {
  const grp = new THREE.Group(), m = coralMaterial();
  const rnd = makeRng(TERRAIN.seed, SALT.coral);
  for (let k = 0; k < 22; k++) {
    const x = (rnd() - 0.5) * 80, z = (rnd() - 0.5) * 80, s = 0.8 + rnd() * 1.3, y = heightAt(x, z);
    if (y < TERRAIN.waterLevel + 0.3 || nearExplorer(x, z, 3)) continue;
    const c = coralModel(rnd, m);
    c.position.set(x, y - 0.05, z);
    c.scale.setScalar(s);
    grp.add(c);
  }
  return grp;
}

// § dust: motes drifting in the warm air (high quality only). `dot`: left out = make one, null = none (tests).
export function makeDust(count: number, span = 80, height = 12, dot?: THREE.Texture | null): THREE.Points {
  const rnd = makeRng(TERRAIN.seed, SALT.dust), a = new Float32Array(count * 3);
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

export function makeExplorer(): THREE.Group {
  const g = explorerModel();
  const { x, z } = TERRAIN.explorer;
  g.position.set(x, heightAt(x, z), z);
  g.rotation.y = CAMERA.azimuth + Math.PI; // back to the camera: the close view is from behind (D-055)
  return g;
}
