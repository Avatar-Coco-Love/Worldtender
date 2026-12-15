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

export interface ChunkProps {
  group: THREE.Group;
  /** Hide the props standing on these world rectangles (x0, z0, x1, z1): building footprints (B-020). Returns how
   * many are hidden. */
  cover(rects: [number, number, number, number][]): number;
  dispose(): void;
}

/** Props this close to a footprint's edge (metres) are hidden too: their shapes reach past their centre (rocks by
 * their radius, `size` metres for a unit rock). */
const COVER_MARGIN = 0.4;
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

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
        im.userData = { kind, placed: mine, hidden: new Uint8Array(mine.length) };
        chunk.add(im);
      }
    }
    group.add(chunk);
  }
  return {
    group,
    cover(rects) {
      let n = 0;
      for (const chunk of group.children) for (const child of chunk.children) {
        const im = child as THREE.InstancedMesh, { kind, placed, hidden } = im.userData as { kind: PropKind; placed: Placed[]; hidden: Uint8Array };
        let changed = false;
        placed.forEach((p, i) => {
          const m = COVER_MARGIN + (kind === 'rocks' ? p.size : 0);
          const under = rects.some((r) => p.x > r[0] - m && p.z > r[1] - m && p.x < r[2] + m && p.z < r[3] + m) ? 1 : 0;
          n += under;
          if (under === hidden[i]) return;
          hidden[i] = under;
          im.setMatrixAt(i, under ? HIDDEN : matrixFor(kind, p, o));
          changed = true;
        });
        if (changed) im.instanceMatrix.needsUpdate = true;
      }
      return n;
    },
    dispose() { Object.values(geos).flat().forEach((g) => g.dispose()); rockMat.dispose(); coralMat.dispose(); },
  };
}
