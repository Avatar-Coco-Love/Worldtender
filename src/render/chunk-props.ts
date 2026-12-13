// § chunk props: rocks, coral and pebbles as one InstancedMesh per chunk and shape variant (D-058), placed by
// world/scatter.ts. A few shape variants keep the seabed varied; per-chunk meshes let the camera skip far chunks.
import * as THREE from 'three';
import { chunkCount } from '../sim/grid';
import type { GameMap } from '../world/map-load';
import { makeRng } from '../world/noise';
import { scatterChunk, type Placed, type PropKind } from '../world/scatter';
import type { DetailTextures } from './materials';
import { coralGeometry, coralMaterial, rockGeometry, rockMaterial } from './props';

/** Shape variants per kind, and salts for their shapes (separate from placement's). */
export const VARIANTS: Record<PropKind, number> = { rocks: 3, coral: 3, pebbles: 1 };
const SHAPE_SALT: Record<PropKind, number> = { rocks: 201, coral: 202, pebbles: 203 };

export interface PropOptions { tex: DetailTextures | null; rockDetail: number; pebblesPerChunk: number }

function shapes(map: GameMap, kind: PropKind, rockDetail: number): THREE.BufferGeometry[] {
  return Array.from({ length: VARIANTS[kind] }, (_, v) => {
    const rnd = makeRng(map.recipe.seed, SHAPE_SALT[kind] * 100 + v);
    if (kind === 'coral') return coralGeometry(rnd);
    return kind === 'rocks' ? rockGeometry(1, rockDetail, rnd) : rockGeometry(0.18, 1, rnd);
  });
}

/** How each kind turns: rocks and coral spin about the vertical; pebbles tumble. Rocks stretch a little. */
function matrixFor(kind: PropKind, p: Placed, o: THREE.Object3D): THREE.Matrix4 {
  o.position.set(p.x, p.y, p.z);
  if (kind === 'pebbles') o.rotation.set(p.tilt * 3, p.spin, 0);
  else o.rotation.set(0, p.spin, kind === 'coral' ? (p.tilt - 0.5) * 0.2 : 0);
  if (kind === 'rocks') o.scale.set(p.size * (0.85 + p.tilt * 0.3), p.size, p.size * (1.15 - p.tilt * 0.3));
  else o.scale.setScalar(p.size);
  o.updateMatrix();
  return o.matrix;
}

export interface ChunkProps { group: THREE.Group; dispose(): void }

export function makeChunkProps(map: GameMap, opt: PropOptions): ChunkProps {
  const group = new THREE.Group(), o = new THREE.Object3D();
  const rockMat = rockMaterial(opt.tex), coralMat = coralMaterial();
  const kinds: PropKind[] = opt.pebblesPerChunk > 0 ? ['rocks', 'coral', 'pebbles'] : ['rocks', 'coral'];
  const geos = Object.fromEntries(kinds.map((k) => [k, shapes(map, k, opt.rockDetail)])) as Record<PropKind, THREE.BufferGeometry[]>;
  for (let c = 0; c < chunkCount(map.grid); c++) {
    const chunk = new THREE.Group();
    chunk.name = `props ${c}`;
    for (const kind of kinds) {
      const placed = scatterChunk(map, c, kind, VARIANTS[kind], kind === 'pebbles' ? opt.pebblesPerChunk : undefined);
      for (let v = 0; v < VARIANTS[kind]; v++) {
        const mine = placed.filter((p) => p.variant === v);
        if (!mine.length) continue;
        const im = new THREE.InstancedMesh(geos[kind][v], kind === 'coral' ? coralMat : rockMat, mine.length);
        mine.forEach((p, i) => im.setMatrixAt(i, matrixFor(kind, p, o)));
        im.computeBoundingSphere();
        im.castShadow = true;
        im.receiveShadow = kind !== 'coral';
        im.name = `${kind} ${c}.${v}`;
        chunk.add(im);
      }
    }
    group.add(chunk);
  }
  return {
    group,
    dispose() { Object.values(geos).flat().forEach((g) => g.dispose()); rockMat.dispose(); coralMat.dispose(); },
  };
}
