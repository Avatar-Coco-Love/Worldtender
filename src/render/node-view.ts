// § node view (M3 step 1, D-072): every resource node on the map as one InstancedMesh per kind (3 draw calls, plus
// shadows). A node shrinks as it is used and sits low and small when empty; the one being worked on pulses gently.
// Matrices are rewritten only for nodes whose amount changed. `pick` turns a tap into a node id.
import * as THREE from 'three';
import { groundAt, type Grid } from '../sim/grid';
import type { ResourceNode } from '../sim/gather';
import { hash2, makeRng } from '../world/noise';
import type { DetailTextures } from './materials';
import { NODE_KINDS, nodeGeometry, nodeMaterial, type NodeKind } from './node-models';

/** Look numbers (Claude-led picks, D-072): scale when empty, how far an empty node sinks, the work pulse. */
export const NODE_LOOK = { emptyScale: 0.35, sink: 0.12, pulse: 0.06, pulseRate: 9, pickHeight: 0.5 };
const SHAPE_SALT = 401;

export interface NodeView {
  group: THREE.Group;
  /** Re-draw changed nodes; `working` is the node being gathered from (pulses), or null. */
  update(dt: number, working: number | null): void;
  /** The node nearest a screen point (CSS px) within `px`, or null. */
  pick(camera: THREE.Camera, canvas: HTMLElement, clientX: number, clientY: number, px: number): number | null;
  /** As `pick`, with the screen distance in px from the tap to the node's middle (forgiving taps, Build 49). */
  pickHit(camera: THREE.Camera, canvas: HTMLElement, clientX: number, clientY: number, px: number): { id: number; d: number } | null;
  /** Instances drawn per kind (tests). */
  counts(): Record<string, number>;
  dispose(): void;
}

export function makeNodeView(grid: Grid, seed: number, nodes: () => ResourceNode[], tex: DetailTextures | null): NodeView {
  const group = new THREE.Group();
  group.name = 'nodes';
  const list = nodes();
  const meshes = new Map<string, { im: THREE.InstancedMesh; ids: number[] }>();
  const slot = new Int32Array(list.length); // node id → its instance index in its kind's mesh
  for (const kind of NODE_KINDS) {
    const ids = list.filter((n) => n.type === kind).map((n) => n.id);
    if (!ids.length) continue;
    const im = new THREE.InstancedMesh(nodeGeometry(kind as NodeKind, makeRng(seed, SHAPE_SALT + NODE_KINDS.indexOf(kind))),
      nodeMaterial(kind as NodeKind, tex), ids.length);
    im.name = `nodes ${kind}`;
    im.castShadow = im.receiveShadow = true;
    ids.forEach((id, i) => { slot[id] = i; });
    meshes.set(kind, { im, ids });
    group.add(im);
  }
  const o = new THREE.Object3D();
  const drawn = new Float32Array(list.length).fill(-1); // the share (0–1) each node was last drawn at
  let pulsing = -1, time = 0;
  const place = (n: ResourceNode, wobble = 1): void => {
    const m = meshes.get(n.type);
    if (!m) return;
    const share = n.max > 0 ? n.amount / n.max : 0;
    const s = (NODE_LOOK.emptyScale + (1 - NODE_LOOK.emptyScale) * share) * wobble;
    o.position.set(n.x, groundAt(grid, n.x, n.z) - NODE_LOOK.sink * (1 - share), n.z);
    o.rotation.set(0, hash2(n.id, 7, seed) * Math.PI * 2, 0);
    o.scale.setScalar(s * (0.85 + hash2(n.id, 11, seed) * 0.3));
    o.updateMatrix();
    m.im.setMatrixAt(slot[n.id], o.matrix);
    m.im.instanceMatrix.needsUpdate = true;
    drawn[n.id] = share;
  };
  for (const n of list) place(n);
  for (const { im } of meshes.values()) im.computeBoundingSphere();

  const v = new THREE.Vector3();
  const pickHit: NodeView['pickHit'] = (camera, canvas, clientX, clientY, px) => {
    // A node counts as hit within `px` of its middle, or within its own drawn size when that is bigger (close up).
    const r = canvas.getBoundingClientRect();
    const screen = (x: number, y: number, z: number): { x: number; y: number; z: number } => {
      v.set(x, y, z).project(camera);
      return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height, z: v.z };
    };
    let best: number | null = null, bd = Infinity;
    for (const n of nodes()) {
      const y = groundAt(grid, n.x, n.z);
      const mid = screen(n.x, y + NODE_LOOK.pickHeight, n.z);
      if (mid.z > 1) continue; // behind the camera
      // B-032: only a node whose middle is on screen can be tapped. One just in front of the camera but far off to
      // the side projects with a drawn size of thousands of pixels and took every tap (the explorer walked off to it).
      if (mid.x < r.left - px || mid.x > r.right + px || mid.y < r.top - px || mid.y > r.bottom + px) continue;
      const top = screen(n.x, y + NODE_LOOK.pickHeight + 0.8, n.z);
      const d = Math.hypot(mid.x - clientX, mid.y - clientY);
      if (d <= Math.max(px, Math.hypot(top.x - mid.x, top.y - mid.y)) && d < bd) { bd = d; best = n.id; }
    }
    return best === null ? null : { id: best, d: bd };
  };
  return {
    group,
    update(dt, working) {
      time += dt;
      const all = nodes();
      if (pulsing >= 0 && pulsing !== working && all[pulsing]) place(all[pulsing]);
      pulsing = working ?? -1;
      for (const n of all) {
        if (n.id === working) place(n, 1 + Math.sin(time * NODE_LOOK.pulseRate) * NODE_LOOK.pulse);
        else if (drawn[n.id] !== (n.max > 0 ? n.amount / n.max : 0)) place(n);
      }
    },
    pick: (camera, canvas, clientX, clientY, px) => pickHit(camera, canvas, clientX, clientY, px)?.id ?? null,
    pickHit,
    counts: () => Object.fromEntries([...meshes].map(([k, m]) => [k, m.im.count])),
    dispose() {
      for (const { im } of meshes.values()) { im.geometry.dispose(); (im.material as THREE.Material).dispose(); im.dispose(); }
    },
  };
}
