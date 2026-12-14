// § barrier view: draws the natural barrier at the edge of each closed zone (D-063; placed by world/barrier.ts). A
// rockfall is one InstancedMesh per chunk and boulder shape, so the camera and the shadow pass skip far chunks (the
// test map's edge crosses 4 chunks: 12 meshes, about half in view). `refresh()` rebuilds it only when a zone opens
// or closes (a cheap compare of the grid's zone flags each frame).
import * as THREE from 'three';
import { chunkOf } from '../sim/grid';
import type { GameMap } from '../world/map-load';
import { BARRIER_SALT, ROCKFALL, placeBarrier } from '../world/barrier';
import { makeRng } from '../world/noise';
import type { DetailTextures } from './materials';
import { rockGeometry, rockMaterial } from './props';

export interface BarrierView {
  group: THREE.Group;
  /** Rebuild if a zone opened or closed since the last build; true when it did. */
  refresh(): boolean;
  /** Boulders drawn now (tests read it). */
  count(): number;
  dispose(): void;
}

export function makeBarrierView(map: GameMap, tex: DetailTextures | null, rockDetail: number): BarrierView {
  const group = new THREE.Group();
  group.name = 'barrier';
  const mat = rockMaterial(tex);
  const geos = Array.from({ length: ROCKFALL.variants }, (_, v) => rockGeometry(1, rockDetail, makeRng(map.recipe.seed, BARRIER_SALT * 10 + v)));
  const o = new THREE.Object3D(), zones = map.recipe.zones.length + 1;
  let built = new Uint8Array(0), count = 0;

  function build(): void {
    group.children.forEach((m) => (m as THREE.InstancedMesh).dispose());
    group.clear();
    built = map.grid.closed.slice(0, zones);
    const placed = placeBarrier(map);
    count = placed.length;
    const g = map.grid, chunk = (x: number, z: number): number =>
      chunkOf(g, Math.floor((x - g.x0) / g.tile), Math.floor((z - g.z0) / g.tile));
    const keys = [...new Set(placed.map((p) => chunk(p.x, p.z) * ROCKFALL.variants + p.variant))].sort((a, b) => a - b);
    for (const key of keys) {
      const v = key % ROCKFALL.variants;
      const mine = placed.filter((p) => p.variant === v && chunk(p.x, p.z) * ROCKFALL.variants + v === key);
      const im = new THREE.InstancedMesh(geos[v], mat, mine.length);
      mine.forEach((p, i) => {
        o.position.set(p.x, p.y, p.z);
        o.rotation.set((p.tilt - 0.5) * 0.5, p.spin, (p.tilt - 0.5) * 0.3); // fallen, so tipped a little
        o.scale.set(p.size * (0.9 + p.tilt * 0.3), p.size * 1.1, p.size * (1.2 - p.tilt * 0.3));
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
      });
      im.computeBoundingSphere();
      im.castShadow = true;
      im.receiveShadow = true;
      im.name = `barrier ${Math.floor(key / ROCKFALL.variants)}.${v}`;
      group.add(im);
    }
  }
  build();
  return {
    group,
    refresh() {
      const now = map.grid.closed;
      for (let k = 0; k < zones; k++) if (now[k] !== built[k]) { build(); return true; }
      return false;
    },
    count: () => count,
    dispose() {
      group.children.forEach((m) => (m as THREE.InstancedMesh).dispose());
      geos.forEach((g) => g.dispose());
      mat.dispose();
    },
  };
}
