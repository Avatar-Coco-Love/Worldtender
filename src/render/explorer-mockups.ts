// § explorer mock-ups (D-061, M2 step 6): three code-made candidate explorers shown in the asset gallery. The owner
// picked A (Q-018, D-071): `explorerModel` in props.ts builds it for the game; B and C stay in the gallery as history.
// Each stands at the origin facing +z, about as tall as today's explorer (2 m), smooth-shaded per D-054. Parts are
// merged per material, so one mock-up costs one draw call per material (at most 6).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE } from './materials';

/** Material recipe: colour, roughness, metalness. */
type Mat = [color: number, roughness: number, metalness: number];
type V3 = [number, number, number];

/** One part: a geometry placed by position, rotation (radians, XYZ) and scale. */
interface Part { mat: string; geo: THREE.BufferGeometry; at: V3; rot?: V3; scale?: V3 }

/** Smoothness of the round parts (segments); kept so each mock-up fits the character budget. */
const SEG = { radial: 16, cap: 5, sphereW: 22, sphereH: 14, torus: 20, small: 8 };

const capsule = (r: number, len: number): THREE.BufferGeometry => new THREE.CapsuleGeometry(r, len, SEG.cap, SEG.radial);
const sphere = (r: number): THREE.BufferGeometry => new THREE.SphereGeometry(r, SEG.sphereW, SEG.sphereH);
/** Small round bits (bolts, rivets): few segments, they are only a few pixels across. */
const bead = (r: number): THREE.BufferGeometry => new THREE.SphereGeometry(r, SEG.small, SEG.small - 2);
/** A band of sphere facing +z: `width` radians around, from `top` to `top + height` radians down from the crown. */
const visorShell = (r: number, width: number, top: number, height: number): THREE.BufferGeometry =>
  new THREE.SphereGeometry(r, SEG.sphereW, 10, Math.PI / 2 - width / 2, width, top, height);
const ring = (r: number, tube: number): THREE.BufferGeometry => new THREE.TorusGeometry(r, tube, 8, SEG.torus);
const cyl = (top: number, bottom: number, h: number): THREE.BufferGeometry =>
  new THREE.CylinderGeometry(top, bottom, h, SEG.radial);
const FLAT: V3 = [Math.PI / 2, 0, 0];

/** Both sides: the part at +x and its mirror at −x (rotation about z flips). */
function pair(p: Part): Part[] {
  const [x, y, z] = p.at, [rx, ry, rz] = p.rot ?? [0, 0, 0];
  return [p, { ...p, geo: p.geo.clone(), at: [-x, y, z], rot: [rx, -ry, -rz] }];
}

/** Merges the parts per material into one mesh each; every mesh casts and takes shadows. */
function assemble(mats: Record<string, Mat>, parts: Part[]): THREE.Group {
  const g = new THREE.Group();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [key, [color, roughness, metalness]] of Object.entries(mats)) {
    const geos = parts.filter((p) => p.mat === key).map((p) => {
      const geo = p.geo;
      geo.deleteAttribute('uv');
      q.setFromEuler(e.set(...(p.rot ?? [0, 0, 0])));
      return geo.applyMatrix4(m4.compose(new THREE.Vector3(...p.at), q, new THREE.Vector3(...(p.scale ?? [1, 1, 1]))));
    });
    if (!geos.length) continue;
    const mesh = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ color, roughness, metalness }));
    mesh.name = key;
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}

// § A: sturdy work suit. Broad and solid: padded orange suit, grey joints and shoulder guards, a rounded helmet
// with a wide wraparound visor, a square pack with two tanks.
export function explorerMockupA(): THREE.Group {
  const mats: Record<string, Mat> = {
    suit: [PALETTE.suit, 0.72, 0], joint: [PALETTE.dark, 0.85, 0], shell: [0xe9e5dc, 0.38, 0],
    visor: [0x10263a, 0.06, 0.65], metal: [PALETTE.metal, 0.4, 0.5],
  };
  const parts: Part[] = [
    ...pair({ mat: 'joint', geo: capsule(0.115, 0.17), at: [0.16, 0.115, 0.05], rot: FLAT, scale: [1.05, 1, 0.9] }),
    ...pair({ mat: 'suit', geo: capsule(0.125, 0.46), at: [0.16, 0.55, 0] }),
    ...pair({ mat: 'joint', geo: sphere(0.09), at: [0.16, 0.5, 0.09], scale: [1, 1, 0.6] }),
    { mat: 'joint', geo: cyl(0.29, 0.27, 0.14), at: [0, 0.9, 0], scale: [1, 1, 0.82] },
    { mat: 'suit', geo: capsule(0.3, 0.34), at: [0, 1.2, 0], scale: [1.12, 1, 0.84] },
    { mat: 'metal', geo: sphere(0.17), at: [0, 1.25, 0.21], rot: [-0.12, 0, 0], scale: [1.1, 0.62, 0.32] },
    ...pair({ mat: 'joint', geo: sphere(0.15), at: [0.35, 1.44, 0], scale: [1, 0.72, 1.05] }),
    ...pair({ mat: 'suit', geo: capsule(0.1, 0.28), at: [0.41, 1.2, 0], rot: [0, 0, 0.1] }),
    ...pair({ mat: 'suit', geo: capsule(0.092, 0.24), at: [0.44, 0.9, 0.02], rot: [-0.08, 0, 0.04] }),
    ...pair({ mat: 'joint', geo: sphere(0.088), at: [0.45, 0.7, 0.04] }),
    { mat: 'metal', geo: ring(0.18, 0.045), at: [0, 1.52, 0], rot: FLAT },
    { mat: 'shell', geo: sphere(0.27), at: [0, 1.73, 0], scale: [1.04, 0.96, 1] },
    { mat: 'visor', geo: visorShell(0.276, 2.3, 1.02, 0.72), at: [0, 1.73, 0.004], scale: [1.04, 0.96, 1] },
    { mat: 'metal', geo: new THREE.BoxGeometry(0.52, 0.6, 0.24), at: [0, 1.17, -0.34] },
    ...pair({ mat: 'suit', geo: capsule(0.075, 0.42), at: [0.13, 1.18, -0.5] }),
  ];
  return assemble(mats, parts);
}

// § B: slim light suit. Tall and lean: a fitted pale suit with teal bands, a small smooth helmet with a dark
// full-face visor, a narrow spine pack.
export function explorerMockupB(): THREE.Group {
  const mats: Record<string, Mat> = {
    suit: [0xe6e9e7, 0.55, 0], band: [0x2a8c86, 0.5, 0], joint: [0x56606a, 0.8, 0],
    visor: [0x0d2c31, 0.05, 0.7], metal: [PALETTE.metal, 0.35, 0.55],
  };
  const parts: Part[] = [
    ...pair({ mat: 'joint', geo: capsule(0.078, 0.17), at: [0.11, 0.078, 0.04], rot: FLAT }),
    ...pair({ mat: 'suit', geo: capsule(0.088, 0.72), at: [0.11, 0.6, 0] }),
    ...pair({ mat: 'band', geo: ring(0.09, 0.014), at: [0.11, 0.55, 0], rot: FLAT }),
    { mat: 'joint', geo: capsule(0.15, 0.08), at: [0, 1.0, 0], rot: [0, 0, Math.PI / 2], scale: [1, 0.95, 0.85] },
    { mat: 'suit', geo: capsule(0.2, 0.4), at: [0, 1.33, 0], scale: [1.08, 1, 0.78] },
    { mat: 'band', geo: capsule(0.022, 0.34), at: [0, 1.36, 0.152], rot: [-0.06, 0, 0] },
    ...pair({ mat: 'suit', geo: sphere(0.085), at: [0.245, 1.49, 0] }),
    ...pair({ mat: 'band', geo: ring(0.068, 0.013), at: [0.266, 1.36, 0], rot: FLAT }),
    ...pair({ mat: 'suit', geo: capsule(0.066, 0.58), at: [0.28, 1.18, 0], rot: [0, 0, 0.07] }),
    ...pair({ mat: 'band', geo: ring(0.068, 0.014), at: [0.3, 0.92, 0], rot: FLAT }),
    ...pair({ mat: 'joint', geo: sphere(0.062), at: [0.305, 0.83, 0.01] }),
    { mat: 'joint', geo: cyl(0.085, 0.1, 0.09), at: [0, 1.62, 0] },
    { mat: 'suit', geo: sphere(0.2), at: [0, 1.8, 0], scale: [1, 1.08, 1.04] },
    { mat: 'visor', geo: visorShell(0.204, 2.1, 0.55, 1.05), at: [0, 1.8, 0.003], scale: [1, 1.08, 1.04] },
    { mat: 'metal', geo: capsule(0.09, 0.36), at: [0, 1.34, -0.2], scale: [1.2, 1, 0.8] },
    { mat: 'band', geo: capsule(0.018, 0.26), at: [0, 1.34, -0.275] },
  ];
  return assemble(mats, parts);
}

// § C: diving-style suit. Heavy and round: a canvas-like suit, a domed bronze helmet with a round front window and
// side windows on a bolted collar, weighted boots, a round tank linked to the helmet by a hose.
export function explorerMockupC(): THREE.Group {
  const mats: Record<string, Mat> = {
    suit: [0x5a726c, 0.9, 0], bronze: [0xb27d40, 0.34, 0.85], rubber: [0x2f2b28, 0.75, 0],
    glass: [0x183844, 0.05, 0.6],
  };
  const bolts: Part[] = [];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    bolts.push({ mat: 'bronze', geo: bead(0.024), at: [Math.sin(a) * 0.34, 1.5, Math.cos(a) * 0.34] });
  }
  const port = (at: V3, rot: V3, r: number): Part[] => [
    { mat: 'bronze', geo: ring(r, 0.026), at, rot },
    { mat: 'glass', geo: new THREE.SphereGeometry(r, 16, 8), at, rot, scale: [1, 1, 0.35] },
  ];
  const parts: Part[] = [
    ...pair({ mat: 'bronze', geo: new THREE.BoxGeometry(0.24, 0.05, 0.36), at: [0.16, 0.025, 0.04] }),
    ...pair({ mat: 'rubber', geo: capsule(0.12, 0.16), at: [0.16, 0.15, 0.04], rot: FLAT, scale: [1, 0.85, 1] }),
    ...pair({ mat: 'suit', geo: capsule(0.14, 0.4), at: [0.16, 0.55, 0] }),
    ...pair({ mat: 'rubber', geo: ring(0.135, 0.028), at: [0.16, 0.5, 0], rot: FLAT }),
    { mat: 'rubber', geo: ring(0.3, 0.05), at: [0, 0.88, 0], rot: FLAT, scale: [1.02, 0.9, 1] },
    { mat: 'suit', geo: capsule(0.33, 0.24), at: [0, 1.16, 0], scale: [1.06, 1, 0.95] },
    { mat: 'bronze', geo: cyl(0.27, 0.37, 0.13), at: [0, 1.46, 0] },
    ...bolts,
    ...pair({ mat: 'suit', geo: capsule(0.11, 0.36), at: [0.43, 1.07, 0], rot: [0, 0, 0.12] }),
    ...pair({ mat: 'rubber', geo: ring(0.1, 0.03), at: [0.46, 0.86, 0], rot: FLAT }),
    ...pair({ mat: 'rubber', geo: sphere(0.095), at: [0.47, 0.76, 0.02] }),
    { mat: 'bronze', geo: sphere(0.3), at: [0, 1.74, 0] },
    ...port([0, 1.74, 0.29], [0, 0, 0], 0.12),
    ...port([0.29, 1.76, 0], [0, Math.PI / 2, 0], 0.075),
    ...port([-0.29, 1.76, 0], [0, Math.PI / 2, 0], 0.075),
    { mat: 'bronze', geo: cyl(0.04, 0.05, 0.08), at: [0, 2.05, -0.03] },
    { mat: 'bronze', geo: capsule(0.15, 0.3), at: [0, 1.14, -0.38] },
    { mat: 'rubber', geo: new THREE.TorusGeometry(0.22, 0.032, 8, 16, Math.PI / 2), at: [0, 1.48, -0.2],
      rot: [0, Math.PI / 2, 0] },
  ];
  return assemble(mats, parts);
}

/** The three candidates, as the gallery lists them; `note` is shown under the model. */
export const MOCKUPS = [
  { id: 'explorer-a', letter: 'A', note: 'Sturdy work suit: broad, padded, wide visor, pack with two tanks.', build: explorerMockupA },
  { id: 'explorer-b', letter: 'B', note: 'Slim light suit: tall and lean, pale with teal bands, small helmet.', build: explorerMockupB },
  { id: 'explorer-c', letter: 'C', note: 'Diving-style suit: heavy, round bronze helmet with windows, hose.', build: explorerMockupC },
] as const;

/** Spacing between the mock-ups when shown side by side (metres). */
export const LINEUP_GAP = 1.15;

/** All three in a row, left to right A, B, C as seen from the front. */
export function explorerLineup(): THREE.Group {
  const g = new THREE.Group();
  MOCKUPS.forEach((m, k) => { const o = m.build(); o.position.x = (k - 1) * LINEUP_GAP; g.add(o); });
  return g;
}
