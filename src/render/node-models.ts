// § node models (M3 step 1, D-072): the three resource nodes, each one merged geometry with one material, so the map's
// nodes draw as one InstancedMesh per kind (node-view.ts). Realistic and smooth (D-054); colours set apart from the
// seabed's own rocks so a node reads as "take me". Shapes take a seeded `rnd`; the scene uses one shape per kind.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE, type DetailTextures, fadeDetail } from './materials';
import { rockGeometry } from './props';

export type NodeKind = 'stone' | 'metal' | 'fibre';
export const NODE_KINDS: NodeKind[] = ['stone', 'metal', 'fibre'];

function merged(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  // Every part is indexed with position, normal and uv; each keeps its own smooth normals (moved with the part).
  const g = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  g.computeBoundingSphere();
  return g;
}

// § stone: a cluster of pale, layered boulders around one larger block (about 1.3 m across).
function stoneGeometry(rnd: () => number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const spots: [number, number, number, number][] = [[0, 0, 0.62, 0], [0.55, 0.2, 0.36, 1.2], [-0.45, 0.35, 0.32, 2.4], [0.1, -0.55, 0.3, 4.1]];
  for (const [x, z, r, spin] of spots) {
    const g = rockGeometry(r, 2, rnd);
    g.rotateY(spin);
    g.scale(1, 1.15, 1);
    g.translate(x, r * 0.42, z);
    parts.push(g);
  }
  return merged(parts);
}

// § metal scrap: a half-buried bent plate, a pipe stub and a beam, crossing like wreckage (about 1.6 m long).
function metalGeometry(rnd: () => number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const plate = new THREE.BoxGeometry(1.3, 0.05, 0.8, 8, 1, 2);
  const p = plate.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.pow(p.getX(i) / 0.65, 2) * 0.16); // bent up at the ends
  plate.computeVertexNormals();
  plate.rotateZ(0.32 + rnd() * 0.1);
  plate.rotateY(0.3);
  plate.translate(0, 0.28, 0);
  parts.push(plate);
  const pipe = new THREE.CylinderGeometry(0.14, 0.14, 1.1, 14, 1, false);
  pipe.rotateZ(Math.PI / 2 - 0.15);
  pipe.rotateY(-0.9 + rnd() * 0.2);
  pipe.translate(0.1, 0.16, 0.35);
  parts.push(pipe);
  const beam = new THREE.BoxGeometry(0.16, 0.16, 1.2);
  beam.rotateX(-0.35);
  beam.rotateY(0.6 + rnd() * 0.2);
  beam.translate(-0.35, 0.26, -0.2);
  parts.push(beam);
  const panel = new THREE.BoxGeometry(0.75, 0.95, 0.05, 2, 4, 1); // a leaning panel gives it height
  const q = panel.getAttribute('position');
  for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) + Math.sin((q.getY(i) + 0.475) * 2.6) * 0.09); // dented
  panel.computeVertexNormals();
  panel.rotateX(-0.42);
  panel.rotateY(-0.5 + rnd() * 0.2);
  panel.translate(-0.15, 0.4, -0.3);
  parts.push(panel);
  return merged(parts);
}

// § fibre: a clump of tall, dry, curving blades from one root (about 1.1 m tall).
function fibreGeometry(rnd: () => number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const BLADES = 26;
  for (let k = 0; k < BLADES; k++) {
    const h = 0.7 + rnd() * 0.5, w = 0.09 + rnd() * 0.05, lean = 0.2 + rnd() * 0.4;
    const g = new THREE.PlaneGeometry(w, h, 1, 5);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) + h / 2) / h; // 0 at the root, 1 at the tip
      p.setX(i, p.getX(i) * (1 - t * 0.85)); // tapers to a point
      p.setY(i, t * h);
      p.setZ(i, t * t * lean); // curves outward
    }
    g.computeVertexNormals();
    g.rotateY((k / BLADES) * Math.PI * 2 + rnd() * 0.4);
    const r = 0.04 + rnd() * 0.16;
    g.translate(Math.sin(k * 2.4) * r, 0, Math.cos(k * 2.4) * r);
    parts.push(g);
  }
  return merged(parts);
}

/** Overall size per kind, so each reads beside the 2 m explorer at the overview (Claude-led pick, D-072). */
export const NODE_SCALE: Record<NodeKind, number> = { stone: 1.8, metal: 2.1, fibre: 1.7 };

/** One node shape of a kind. */
export function nodeGeometry(kind: NodeKind, rnd: () => number): THREE.BufferGeometry {
  const g = kind === 'stone' ? stoneGeometry(rnd) : kind === 'metal' ? metalGeometry(rnd) : fibreGeometry(rnd);
  g.scale(NODE_SCALE[kind], NODE_SCALE[kind], NODE_SCALE[kind]);
  g.computeBoundingSphere();
  return g;
}

/** The material for a kind. Stone takes the rock grain at high quality; metal is a weathered, rusty steel. */
export function nodeMaterial(kind: NodeKind, tex: DetailTextures | null): THREE.MeshStandardMaterial {
  if (kind === 'metal') return new THREE.MeshStandardMaterial({ color: PALETTE.scrap, roughness: 0.6, metalness: 0.35 });
  if (kind === 'fibre') return new THREE.MeshStandardMaterial({ color: PALETTE.fibre, roughness: 0.9, side: THREE.DoubleSide });
  const m = new THREE.MeshStandardMaterial({ color: PALETTE.stone, roughness: 0.75 });
  if (tex) { m.normalMap = tex.rockN; m.normalScale.set(0.8, 0.8); fadeDetail(m); }
  return m;
}

/** One node as a mesh (the asset viewer's model). */
export function nodeModel(kind: NodeKind, rnd: () => number, tex: DetailTextures | null): THREE.Mesh {
  const m = new THREE.Mesh(nodeGeometry(kind, rnd), nodeMaterial(kind, tex));
  m.castShadow = m.receiveShadow = true;
  return m;
}
