// § object models (Build 56, systems/base-freedom.md, D-128): the objects placed in a room, made in code in the
// realistic, smooth look (D-054), from the same materials as the buildings. Each stands on y = 0 (the room's floor
// top), centred on its footprint, front (+z) away from the wall it backs onto at no turn; across × deep from
// data/objects.json `cells` × `cell`, height `h`. The lamp's bulb is a mesh named 'bulb' the view lights while the
// room's link is powered. Working names (Q-009); look Claude-led.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildingMaterials } from './building-models';
import objects from '../data/objects.json';

/** Extra colours: the blanket's teal and the lamp lit and dark (Claude-led picks). */
export const OBJECT_LOOK = { blanket: 0x3f7f86, sheet: 0xece6da, lampOn: 0xffd98a, lampOff: 0x4a4f57, shelf: 0x8a6a4a };

type Mat = 'hull' | 'hull2' | 'trim' | 'dark' | 'metal' | 'water' | 'blanket' | 'sheet' | 'shelf';
let extra: Record<'blanket' | 'sheet' | 'shelf', THREE.MeshStandardMaterial> | null = null;
let bulbs: { on: THREE.MeshStandardMaterial; off: THREE.MeshStandardMaterial } | null = null;
/** The lamp bulb's lit and dark materials (shared by every lamp). */
export function bulbMaterials(): { on: THREE.MeshStandardMaterial; off: THREE.MeshStandardMaterial } {
  bulbs ??= { on: new THREE.MeshStandardMaterial({ color: OBJECT_LOOK.lampOn, emissive: OBJECT_LOOK.lampOn, emissiveIntensity: 2.4, roughness: 0.3 }),
    off: new THREE.MeshStandardMaterial({ color: OBJECT_LOOK.lampOff, roughness: 0.4, metalness: 0.2 }) };
  return bulbs;
}
function mats(): Record<Mat, THREE.MeshStandardMaterial> {
  extra ??= { blanket: new THREE.MeshStandardMaterial({ color: OBJECT_LOOK.blanket, roughness: 0.9 }),
    sheet: new THREE.MeshStandardMaterial({ color: OBJECT_LOOK.sheet, roughness: 0.85 }),
    shelf: new THREE.MeshStandardMaterial({ color: OBJECT_LOOK.shelf, roughness: 0.7 }) };
  return { ...buildingMaterials(), ...extra };
}

type Parts = Partial<Record<Mat, THREE.BufferGeometry[]>>;
const put = (p: Parts, m: Mat, g: THREE.BufferGeometry): void => { (p[m] ??= []).push(g); };
const box = (p: Parts, m: Mat, w: number, h: number, d: number, x: number, y: number, z: number): void =>
  put(p, m, new THREE.BoxGeometry(w, h, d).translate(x, y, z));
const cyl = (p: Parts, m: Mat, r: number, h: number, x: number, y: number, z: number, seg = 24): void =>
  put(p, m, new THREE.CylinderGeometry(r, r, h, seg).translate(x, y, z));
/** A rounded slab (a mattress, a pillow): a box with soft edges. */
const soft = (p: Parts, m: Mat, w: number, h: number, d: number, x: number, y: number, z: number): void => {
  const r = Math.min(h / 2, 0.08), s = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r;
  s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * r * 0.5, bevelEnabled: true, bevelSize: r * 0.5, bevelThickness: r * 0.5, bevelSegments: 3, curveSegments: 6 });
  g.rotateX(-Math.PI / 2).translate(x, y - h / 2 + r * 0.5, z);
  put(p, m, g);
};

type Def = { cells: number[]; h?: number };
const KINDS = objects.kinds as Record<string, Def>;
export const OBJECT_KINDS = Object.keys(KINDS);

/** Across, deep and height of `kind` in metres (before turning). */
export function objectDims(kind: string): { w: number; d: number; h: number } {
  const k = KINDS[kind] ?? { cells: [1, 1] };
  return { w: k.cells[0] * objects.cell, d: k.cells[1] * objects.cell, h: k.h ?? 1 };
}

function parts(kind: string, p: Parts): void {
  const { w, d, h } = objectDims(kind), gap = 0.04, W = w - gap * 2, D = d - gap * 2;
  if (kind === 'waterUnit') { // a cabinet with a clear tank on top, a tap and a drip tray at the front
    box(p, 'hull', W, 0.6, D, 0, 0.3, 0);
    box(p, 'trim', W + 0.01, 0.06, D + 0.01, 0, 0.6, 0);
    const r = Math.min(D / 2 - 0.04, 0.2);
    for (const x of [-W / 4, W / 4]) { cyl(p, 'water', r, h - 0.75, x, 0.63 + (h - 0.75) / 2, 0); cyl(p, 'metal', r + 0.015, 0.04, x, h - 0.1, 0); }
    box(p, 'metal', 0.05, 0.05, 0.12, 0, 0.45, D / 2 + 0.04);
    box(p, 'dark', 0.26, 0.03, 0.12, 0, 0.12, D / 2 - 0.02);
    box(p, 'water', W * 0.6, 0.05, 0.01, 0, 0.5, D / 2 + 0.005);
  } else if (kind === 'foodStore') { // open shelves in a frame, packs and jars on them
    box(p, 'hull2', W, h, 0.03, 0, h / 2, -D / 2 + 0.015);
    for (const x of [-W / 2 + 0.02, W / 2 - 0.02]) box(p, 'hull2', 0.04, h, D, x, h / 2, 0);
    const shelves = [0.04, 0.45, 0.9, h - 0.03];
    for (const y of shelves) box(p, 'shelf', W - 0.04, 0.04, D - 0.02, 0, y, 0);
    for (let i = 0; i < 3; i++) {
      const y = shelves[i] + 0.02;
      box(p, i === 1 ? 'trim' : 'sheet', 0.22, 0.26, D * 0.6, -W / 4, y + 0.13, 0);
      box(p, 'hull', 0.18, 0.2, D * 0.55, W / 12, y + 0.1, 0);
      cyl(p, i === 2 ? 'water' : 'trim', 0.06, 0.18, W / 3, y + 0.09, 0, 14);
    }
  } else if (kind === 'bed') { // a metal frame, a soft mattress, a pillow at the head (−z) and a blanket
    box(p, 'metal', W, 0.22, D, 0, 0.11, 0);
    box(p, 'hull2', W + 0.02, 0.55, 0.06, 0, 0.3, -D / 2 + 0.03);
    soft(p, 'sheet', W - 0.06, 0.18, D - 0.12, 0, 0.31, 0.02);
    soft(p, 'sheet', W * 0.6, 0.1, 0.3, 0, 0.45, -D / 2 + 0.28);
    soft(p, 'blanket', W - 0.02, 0.06, D * 0.58, 0, 0.42, D / 2 - D * 0.29 - 0.04);
  } else { // the lamp: a weighted base, a slim pole and a frosted globe ('bulb')
    cyl(p, 'dark', Math.min(W, D) / 2 - 0.04, 0.05, 0, 0.025, 0, 28);
    cyl(p, 'metal', 0.025, h - 0.2, 0, (h - 0.2) / 2 + 0.05, 0, 12);
    cyl(p, 'trim', 0.07, 0.05, 0, h - 0.17, 0, 20);
  }
}

/** One object as a group of merged meshes per material (the lamp's globe its own mesh, 'bulb'). */
export function objectModel(kind: string): THREE.Group {
  const p: Parts = {}, m = mats(), group = new THREE.Group();
  parts(kind, p);
  group.name = `object ${kind}`;
  for (const [key, list] of Object.entries(p) as [Mat, THREE.BufferGeometry[]][]) {
    const g = mergeGeometries(list.map((x) => (x.index ? x.toNonIndexed() : x)));
    list.forEach((x) => x.dispose());
    const mesh = new THREE.Mesh(g, m[key]);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  if (kind === 'lamp') {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14).translate(0, objectDims(kind).h - 0.06, 0), bulbMaterials().off);
    bulb.name = 'bulb';
    group.add(bulb);
  }
  return group;
}
