// § support legs (Build 46, systems/slopes.md, D-112): the metal posts under a piece on a slope, from the slab's
// bottom (floor − fill) to the ground at each leg's corner, one merged mesh per piece (one draw call). Round posts
// with a small foot pad, set in from the footprint's corner so they stand under the slab. World metres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cornerX, cornerZ, groundAt, type Grid } from '../sim/grid';
import type { Support } from '../sim/slopes';

/** Look numbers (Claude-led picks): post radius, foot pad, how far in from the corner, how far into the ground. */
export const LEG_LOOK = { radius: 0.08, pad: 0.22, padH: 0.06, inset: 0.3, sink: 0.15, color: 0x7d8790 };

/** One merged geometry of every leg in `s` under a footprint whose lowest corner is tile (tx, tz), w × d tiles.
 * Null when there are no legs. */
export function legsGeometry(g: Grid, s: Support, tx: number, tz: number, w: number, d: number): THREE.BufferGeometry | null {
  if (!s.legs.length) return null;
  const top = s.floor - s.fill, parts: THREE.BufferGeometry[] = [];
  for (const l of s.legs) {
    const ix = l.cx === tx ? 1 : l.cx === tx + w ? -1 : 0, iz = l.cz === tz ? 1 : l.cz === tz + d ? -1 : 0;
    const x = cornerX(g, l.cx) + ix * LEG_LOOK.inset, z = cornerZ(g, l.cz) + iz * LEG_LOOK.inset;
    const ground = groundAt(g, x, z), h = Math.max(0.05, top - ground + LEG_LOOK.sink);
    parts.push(new THREE.CylinderGeometry(LEG_LOOK.radius, LEG_LOOK.radius, h, 10).translate(x, top - h / 2, z));
    parts.push(new THREE.CylinderGeometry(LEG_LOOK.pad * 0.7, LEG_LOOK.pad, LEG_LOOK.padH, 12)
      .translate(x, ground + LEG_LOOK.padH / 2 - 0.02, z));
  }
  const out = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return out;
}

/** The shared leg material (metal). */
export const legMaterial = (): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: LEG_LOOK.color, roughness: 0.45, metalness: 0.6 });
