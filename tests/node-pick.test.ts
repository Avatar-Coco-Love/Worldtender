// § node pick (B-032): a tap picks a node only when the node's middle is on screen. A node just in front of the
// camera but far to the side projected with a drawn size of thousands of pixels and took every tap, so a tap ahead
// sent the explorer off to gather it (found by the walk-tap smoke on CI, Build 41).
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createGrid } from '../src/sim/grid';
import { makeNodeView } from '../src/render/node-view';
import type { ResourceNode } from '../src/sim/gather';

const W = 390, H = 844;
const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, right: W, bottom: H, width: W, height: H }) } as unknown as HTMLElement;

function setup(at: (cam: THREE.PerspectiveCamera) => { x: number; z: number; y?: number }): { pick: (x: number, y: number) => number | null; cam: THREE.PerspectiveCamera } {
  const g = createGrid(64, 64, 2);
  const cam = new THREE.PerspectiveCamera(50, W / H, 1, 2000);
  cam.position.set(0, 18, 30);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  const p = at(cam);
  if (p.y !== undefined) g.heights.fill(p.y); // the ground lifted to put the node where it is wanted
  const node = { id: 0, type: 'fibre', x: p.x, z: p.z, amount: 5, max: 5, regrow: 0 } as unknown as ResourceNode;
  const v = makeNodeView(g, 1, () => [node], null);
  return { cam, pick: (x, y) => v.pick(cam, canvas, x, y, 30) };
}

describe('tapping resource nodes (B-032)', () => {
  it('a node at the camera near plane, or just in front of it far to the side, never takes a tap', () => {
    // On CI the camera stood 2–3 m from a fibre node off to its side, near plane 1 m: every tap picked it.
    let caught = 0;
    for (const side of [-12, -6, -3, 3, 6, 12]) for (const depth of [0.4, 0.8, 1.2, 2, 3]) {
      const { pick } = setup((cam) => {
        const fwd = cam.getWorldDirection(new THREE.Vector3()), right = new THREE.Vector3().crossVectors(fwd, cam.up).normalize();
        // the node's pick point (0.5 m up) `depth` metres ahead of the camera along its view, `side` metres across
        const p = cam.position.clone().addScaledVector(fwd, depth).addScaledVector(right, side);
        return { x: p.x, z: p.z, y: p.y - 0.5 };
      });
      for (const [x, y] of [[195, 422], [60, 450], [330, 400], [195, 700]]) if (pick(x, y) !== null) caught++;
    }
    expect(caught).toBe(0);
  });

  it('a node in view is still picked under the finger, and not far from it', () => {
    const { pick, cam } = setup(() => ({ x: 2, z: 4 }));
    const s = new THREE.Vector3(2, 0.5, 4).project(cam);
    const sx = ((s.x + 1) / 2) * W, sy = ((1 - s.y) / 2) * H;
    expect(pick(sx + 5, sy)).toBe(0);
    expect(pick(sx + 150, sy + 150)).toBeNull();
  });
});
