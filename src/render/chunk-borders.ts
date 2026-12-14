// § chunk borders (dev, systems/map.md step 4): each chunk's outline drawn just above the ground, shown by the
// `chunkBorders` flag. A chunk that rebuilds (its flooding changed) flashes bright, then fades back in `FLASH.secs`.
// One LineSegments: one draw call while shown, none while hidden.
import * as THREE from 'three';
import { chunkBounds, chunkCount, cornerX, cornerZ, groundAt, type Grid } from '../sim/grid';

export const FLASH = { secs: 0.8, lift: 0.25 };
const BASE = new THREE.Color(0xe9b44c), BRIGHT = new THREE.Color(0xffffff);

export interface ChunkBorders {
  lines: THREE.LineSegments;
  /** Start the flash on these chunks. */
  flash(chunks: number[]): void;
  /** How many chunks are flashing now (tests read it). */
  flashing(): number;
  update(dt: number): void;
  dispose(): void;
}

export function makeChunkBorders(g: Grid): ChunkBorders {
  const pos: number[] = [], owner: number[] = [];
  for (let c = 0; c < chunkCount(g); c++) {
    const b = chunkBounds(g, c);
    // The four edges, one segment per tile, lifted over the ground so they read on slopes.
    const edge = (ax: number, az: number, bx: number, bz: number): void => {
      const n = Math.max(Math.abs(bx - ax), Math.abs(bz - az));
      for (let i = 0; i < n; i++) for (const t of [i / n, (i + 1) / n]) {
        const x = cornerX(g, ax + (bx - ax) * t), z = cornerZ(g, az + (bz - az) * t);
        pos.push(x, groundAt(g, x, z) + FLASH.lift, z);
        owner.push(c);
      }
    };
    edge(b.tx0, b.tz0, b.tx1, b.tz0); edge(b.tx1, b.tz0, b.tx1, b.tz1);
    edge(b.tx1, b.tz1, b.tx0, b.tz1); edge(b.tx0, b.tz1, b.tx0, b.tz0);
  }
  const colors = new Float32Array(owner.length * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false });
  const lines = new THREE.LineSegments(geo, mat);
  lines.name = 'chunk borders';
  lines.renderOrder = 2;
  lines.frustumCulled = false;
  const left = new Float32Array(chunkCount(g)); // flash seconds left per chunk
  const tmp = new THREE.Color();
  const paint = (): void => {
    for (let i = 0; i < owner.length; i++) {
      tmp.copy(BASE).lerp(BRIGHT, left[owner[i]] / FLASH.secs);
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    }
    geo.attributes.color.needsUpdate = true;
  };
  paint();
  return {
    lines,
    flash(chunks) { for (const c of chunks) left[c] = FLASH.secs; paint(); },
    flashing: () => left.filter((s) => s > 0).length,
    update(dt) {
      let any = false;
      for (let c = 0; c < left.length; c++) if (left[c] > 0) { left[c] = Math.max(0, left[c] - dt); any = true; }
      if (any) paint();
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}
