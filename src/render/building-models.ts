// § building models (M3 step 2, systems/build-mode.md): the three starter buildings, made in code in the realistic,
// smooth look (D-054). Each fits a 3×3-tile (6 m) footprint, stands on y = 0, centred, with its door facing +z (rot 0).
// Parts are merged per material, so a building is a handful of draw calls. Working names (Q-009).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE } from './materials';

export type BuildingKind = 'shelter' | 'storage' | 'power';
export const BUILDING_KINDS: BuildingKind[] = ['shelter', 'storage', 'power'];

/** Colours (Claude-led picks): pale panels, the suit's orange as the trim that ties them to the explorer. */
export const BUILDING_LOOK = { hull: 0xd9d4c8, hull2: 0xb9ae98, glass: 0x27405a, height: 3.6 };

type Mat = 'hull' | 'hull2' | 'trim' | 'dark' | 'glass' | 'metal';
let mats: Record<Mat, THREE.MeshStandardMaterial> | null = null;
/** Shared materials (one set for every building, so the solid ones batch well). */
export function buildingMaterials(): Record<Mat, THREE.MeshStandardMaterial> {
  mats ??= {
    hull: new THREE.MeshStandardMaterial({ color: BUILDING_LOOK.hull, roughness: 0.55, metalness: 0.1 }),
    hull2: new THREE.MeshStandardMaterial({ color: BUILDING_LOOK.hull2, roughness: 0.65, metalness: 0.15 }),
    trim: new THREE.MeshStandardMaterial({ color: PALETTE.suit, roughness: 0.5 }),
    dark: new THREE.MeshStandardMaterial({ color: PALETTE.dark, roughness: 0.8 }),
    glass: new THREE.MeshStandardMaterial({ color: BUILDING_LOOK.glass, roughness: 0.2, metalness: 0.5 }),
    metal: new THREE.MeshStandardMaterial({ color: PALETTE.metal, roughness: 0.35, metalness: 0.7 }),
  };
  return mats;
}

type Parts = Partial<Record<Mat, THREE.BufferGeometry[]>>;
const add = (p: Parts, m: Mat, g: THREE.BufferGeometry): void => { (p[m] ??= []).push(g); };
function box(p: Parts, m: Mat, w: number, h: number, d: number, x: number, y: number, z: number, rx = 0): void {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  add(p, m, g.translate(x, y, z));
}
function cyl(p: Parts, m: Mat, r: number, h: number, x: number, y: number, z: number, seg = 20): void {
  add(p, m, new THREE.CylinderGeometry(r, r, h, seg).translate(x, y, z));
}

// § shelter: a low panelled cabin under a rounded vault, orange trim, a door at the front, two side windows.
function shelter(p: Parts): void {
  box(p, 'dark', 5.6, 0.3, 5.6, 0, 0.15, 0);
  box(p, 'hull', 5.2, 2.2, 5.2, 0, 1.4, 0);
  const vault = new THREE.CylinderGeometry(2.7, 2.7, 5.4, 28, 1, false, 0, Math.PI);
  vault.rotateZ(Math.PI / 2).scale(1, 0.45, 1).translate(0, 2.5, 0);
  add(p, 'hull', vault);
  box(p, 'trim', 5.32, 0.18, 5.32, 0, 2.45, 0);
  box(p, 'trim', 1.45, 2.15, 0.1, 0, 1.38, 2.62);
  box(p, 'dark', 1.1, 1.9, 0.14, 0, 1.28, 2.64);
  for (const s of [-1, 1]) box(p, 'glass', 0.12, 0.55, 1.1, s * 2.62, 1.7, 0);
  cyl(p, 'metal', 0.22, 0.5, -1.2, 3.55, -0.8, 14);
}

// § storage room: a taller ribbed box with a flat roof, a wide shutter at the front and an orange band.
function storage(p: Parts): void {
  box(p, 'dark', 5.6, 0.3, 5.6, 0, 0.15, 0);
  box(p, 'hull2', 5.2, 2.6, 5.2, 0, 1.6, 0);
  for (let i = 0; i < 5; i++) {
    const t = -2 + i;
    box(p, 'metal', 0.12, 2.6, 0.12, 2.62, 1.6, t);
    box(p, 'metal', 0.12, 2.6, 0.12, -2.62, 1.6, t);
    box(p, 'metal', 0.12, 2.6, 0.12, t, 1.6, -2.62);
  }
  box(p, 'trim', 5.3, 0.25, 5.3, 0, 2.55, 0);
  box(p, 'dark', 5.5, 0.2, 5.5, 0, 3.0, 0);
  box(p, 'dark', 2.7, 2.05, 0.1, 0, 1.33, 2.62);
  for (let i = 0; i < 7; i++) box(p, 'metal', 2.6, 0.06, 0.06, 0, 0.5 + i * 0.27, 2.69);
}

// § power unit: a platform with a round generator housing, a cabinet, two tilted panels and a mast with a lamp.
function power(p: Parts): void {
  box(p, 'dark', 5.6, 0.35, 5.6, 0, 0.175, 0);
  cyl(p, 'hull', 1.1, 1.8, -1.2, 1.25, -1.0, 28);
  cyl(p, 'metal', 0.9, 0.22, -1.2, 2.26, -1.0, 28);
  box(p, 'hull', 1.6, 1.4, 1.0, 1.4, 1.05, -1.6);
  box(p, 'trim', 1.64, 0.16, 1.04, 1.4, 1.45, -1.6);
  for (const x of [-1.1, 1.5]) {
    box(p, 'glass', 2.3, 0.08, 1.5, x, 1.45, 1.3, -0.5);
    box(p, 'metal', 2.4, 0.1, 1.6, x, 1.4, 1.3, -0.5);
    cyl(p, 'metal', 0.07, 1.1, x, 0.85, 1.3, 10);
  }
  cyl(p, 'metal', 0.06, 3.0, 2.3, 1.85, -0.2, 10);
  add(p, 'trim', new THREE.SphereGeometry(0.16, 14, 10).translate(2.3, 3.4, -0.2));
}

const BUILDERS: Record<BuildingKind, (p: Parts) => void> = { shelter, storage, power };

/** One building as a group of merged meshes (one per material). Unknown kinds draw as a shelter. */
export function buildingModel(kind: string): THREE.Group {
  const parts: Parts = {};
  (BUILDERS[kind as BuildingKind] ?? shelter)(parts);
  const m = buildingMaterials(), group = new THREE.Group();
  group.name = `building ${kind}`;
  for (const [key, list] of Object.entries(parts) as [Mat, THREE.BufferGeometry[]][]) {
    const g = mergeGeometries(list.map((x) => (x.index ? x.toNonIndexed() : x)));
    list.forEach((x) => x.dispose());
    const mesh = new THREE.Mesh(g, m[key]);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
