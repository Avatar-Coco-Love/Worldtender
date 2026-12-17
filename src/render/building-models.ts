// § building models (M3 steps 2–3, systems/build-mode.md): the starter pieces, made in code in the realistic, smooth
// look (D-054). A piece is a shell: a floor, four walls (one group per side, so the cutaway can fade the ones facing
// the camera), a roof and its kind's details. Each wall is cut per tile: a plain panel, a doorway with a rolled-up
// shutter (the door part), a window (the window part, M3 step 5c: a see-through pane in an orange frame) or open (a
// joint). Centred, standing on y = 0, front (+z) at rot 0. Working names (Q-009).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE } from './materials';
import blueprints from '../data/blueprints.json';
import type { SolidDef, WallFill } from '../sim/solids';

export type BuildingKind = 'shelter' | 'storage' | 'power' | 'corridor' | 'door' | 'ladder' | 'window' | 'beacon' | 'tap';
export const BUILDING_KINDS: BuildingKind[] = ['shelter', 'storage', 'power', 'corridor', 'door', 'ladder', 'window', 'beacon', 'tap'];

/** Colours and sizes (Claude-led picks): pale panels, the suit's orange as the trim that ties them to the explorer.
 * `floor`: the floor's top above the foundation; `wall`/`corridorWall`: wall heights above it; `margin`: the gap
 * left at the footprint's edge; `lampOn`/`lampOff`: the power lamp lit and dark. */
export const BUILDING_LOOK = {
  hull: 0xd9d4c8, hull2: 0xb9ae98, glass: 0x27405a, height: 3.6, floor: 0.3, wall: 2.6, corridorWall: 2.3,
  /** `thick`, `margin`, `door`: from data/blueprints.json `walls`, the numbers the body bumps into (Build 52). */
  thick: blueprints.walls.thick, margin: blueprints.walls.margin, tile: 2, door: blueprints.walls.door, lampOn: 0xffd27a, lampOff: 0x3a3f46,
  /** The window part: pane width, sill and head heights above the floor, the pane's tint and opacity. */
  pane: 1.3, sill: 0.95, head: 1.95, paneTint: 0xcfe6ee, paneAlpha: 0.3,
  /** The beacon (M4 step 1b): mast height to the light, the light's teal, and its glow's slow pulse (low, high, seconds). */
  mast: 2.2, beacon: 0x4fe3cf, beaconGlow: [0.8, 2.4] as [number, number], beaconPulse: 2.6,
  /** The tap (M4 step 2b, Build 48): standpipe height above the plinth and the water's blue. */
  pipe: 1.05, water: 0x3f9ec4,
};

let beaconMat: THREE.MeshStandardMaterial | null = null;
/** The beacon light's material, shared by every beacon so one pulse (render/field-view.ts) drives them all. */
export function beaconLight(): THREE.MeshStandardMaterial {
  beaconMat ??= new THREE.MeshStandardMaterial({ color: BUILDING_LOOK.beacon, emissive: BUILDING_LOOK.beacon,
    emissiveIntensity: BUILDING_LOOK.beaconGlow[1], roughness: 0.3 });
  return beaconMat;
}

/** What fills one tile of a wall: a panel, a doorway (door part), a window (window part) or nothing (joined). */
export type Fill = WallFill;
/** Part names: `wall0`–`wall3` are the sides 0 = +z, 1 = +x, 2 = −z, 3 = −x before turning (sim/modules.ts SIDES). */
export const PART_NAMES = ['floor', 'roof', 'detail', 'wall0', 'wall1', 'wall2', 'wall3'] as const;
export type PartName = (typeof PART_NAMES)[number];

type Mat = 'hull' | 'hull2' | 'trim' | 'dark' | 'glass' | 'metal' | 'pane' | 'water';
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
    pane: new THREE.MeshStandardMaterial({ color: BUILDING_LOOK.paneTint, roughness: 0.05, metalness: 0.3, transparent: true,
      opacity: BUILDING_LOOK.paneAlpha, depthWrite: false }),
    water: new THREE.MeshStandardMaterial({ color: BUILDING_LOOK.water, roughness: 0.06, metalness: 0.2, emissive: 0x0d3550 }),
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

interface Shell { w: number; d: number; F: number; top: number; kind: BuildingKind; skip?: Set<number> }

// § walls: one side, cut per tile. Built along +x at z = 0 (outer face toward +z), then turned and moved into place.
function wallSide(p: Parts, s: Shell, side: number, fills: Fill[]): void {
  const L = BUILDING_LOOK, n = fills.length, len = n * L.tile - 2 * L.margin, h = s.top - L.floor, y = L.floor + h / 2;
  const half = (side % 2 === 0 ? s.d : s.w) / 2 - L.margin - L.thick / 2; // the wall's distance from the centre
  const mat: Mat = s.kind === 'storage' ? 'hull2' : 'hull';
  const local: Parts = {};
  fills.forEach((f, k) => {
    const a = Math.max(-len / 2, (k - n / 2) * L.tile), b = Math.min(len / 2, (k + 1 - n / 2) * L.tile), c = (a + b) / 2;
    if (f === 'wall') {
      box(local, mat, b - a, h, L.thick, c, y, 0);
      if (s.kind === 'shelter' && n === 3 && k === 1) box(local, 'glass', 1.1, 0.55, 0.06, c, L.floor + 1.45, L.thick / 2);
      if (s.kind === 'storage') box(local, 'metal', 0.12, h, 0.12, a + 0.06, y, L.thick / 2 + 0.04);
      return;
    }
    if (f === 'window') { // a panel with a hole: under the sill, over the head, posts each side; a pane in a frame
      const lo = L.sill, hi = Math.min(L.head, h - 0.3), pw = Math.min(L.pane, b - a - 0.4), post = (b - a - pw) / 2, mid = L.floor + (lo + hi) / 2;
      box(local, mat, b - a, lo, L.thick, c, L.floor + lo / 2, 0);
      box(local, mat, b - a, h - hi, L.thick, c, L.floor + (hi + h) / 2, 0);
      for (const x of [a + post / 2, b - post / 2]) box(local, mat, post, hi - lo, L.thick, x, mid, 0);
      box(local, 'trim', pw + 0.16, 0.08, L.thick + 0.12, c, L.floor + lo, 0); // the sill sticks out a little
      box(local, 'trim', pw + 0.12, 0.06, L.thick + 0.04, c, L.floor + hi, 0);
      for (const x of [c - pw / 2, c + pw / 2]) box(local, 'trim', 0.06, hi - lo, L.thick + 0.04, x, mid, 0);
      box(local, 'pane', pw, hi - lo, 0.03, c, mid, 0);
      if (s.kind === 'storage') box(local, 'metal', 0.12, h, 0.12, a + 0.06, y, L.thick / 2 + 0.04);
      return;
    }
    box(local, 'dark', b - a, 0.06, L.thick + 2 * L.margin + 0.04, c, L.floor - 0.02, L.margin); // threshold to the edge
    if (f === 'open') return;
    const post = (b - a - L.door) / 2, lintel = h - 2.05;
    for (const x of [a + post / 2, b - post / 2]) box(local, mat, post, h, L.thick, x, y, 0);
    box(local, mat, L.door, lintel, L.thick, c, L.floor + 2.05 + lintel / 2, 0);
    for (const x of [a + post, b - post]) box(local, 'trim', 0.08, 2.1, L.thick + 0.06, x, L.floor + 1.05, 0);
    box(local, 'trim', L.door + 0.16, 0.1, L.thick + 0.06, c, L.floor + 2.07, 0);
    const roll = new THREE.CylinderGeometry(0.13, 0.13, L.door, 14);
    roll.rotateZ(Math.PI / 2).translate(c, L.floor + 2.0, L.thick / 2 + 0.12);
    add(local, 'metal', roll);
  });
  const turn = [0, Math.PI / 2, Math.PI, -Math.PI / 2][side];
  for (const [m, list] of Object.entries(local) as [Mat, THREE.BufferGeometry[]][])
    for (const g of list) add(p, m, g.translate(0, 0, half).rotateY(turn));
}

// § kinds: floor and roof shapes and details per kind.
function floorAndRoof(floor: Parts, roof: Parts, detail: Parts, s: Shell): void {
  const L = BUILDING_LOOK, W = s.w - 2 * L.margin, D = s.d - 2 * L.margin;
  box(floor, 'dark', W, L.floor, D, 0, L.floor / 2, 0);
  box(floor, 'hull2', W - 0.4, 0.02, D - 0.4, 0, L.floor + 0.01, 0);
  if (s.kind === 'corridor') {
    box(roof, 'hull', W, 0.16, D, 0, s.top + 0.08, 0);
    box(roof, 'trim', 0.3, 0.1, D, 0, s.top + 0.21, 0);
    return;
  }
  box(roof, 'trim', W + 0.04, 0.14, D + 0.04, 0, s.top + 0.07, 0);
  if (s.kind === 'shelter') {
    const vault = new THREE.CylinderGeometry(W / 2, W / 2, D, 28, 1, false, 0, Math.PI);
    vault.rotateZ(Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.38, 1).translate(0, s.top + 0.12, 0);
    add(roof, 'hull', vault);
    cyl(roof, 'metal', 0.22, 0.5, -1.2, s.top + 1.15, -0.8, 14);
  } else if (s.kind === 'storage') {
    box(roof, 'dark', W + 0.1, 0.2, D + 0.1, 0, s.top + 0.24, 0);
  } else {
    box(roof, 'hull', W, 0.16, D, 0, s.top + 0.22, 0);
    for (const x of [-1.2, 1.2]) {
      box(roof, 'glass', 2.1, 0.08, 1.5, x, s.top + 0.75, 0.9, -0.45);
      box(roof, 'metal', 2.2, 0.1, 1.6, x, s.top + 0.7, 0.9, -0.45);
    }
    cyl(roof, 'metal', 0.06, 2.0, 2.2, s.top + 1.3, -2.2, 10);
  }
  // § furniture: drawn from the blueprint's `solids` (Build 52), the same numbers the body bumps into; `skip`: left
  // out (a ladder stands there)
  (bpOf(s.kind)?.solids ?? []).forEach((o, i) => {
    if (s.skip?.has(i)) return;
    const h = o.h ?? 1;
    if (o.look === 'drum') { cyl(detail, 'hull', o.r!, h, o.x, L.floor + h / 2, o.z, 28); cyl(detail, 'metal', o.r! * 0.83, 0.2, o.x, L.floor + h + 0.1, o.z, 28); }
    else if (o.look === 'console') box(detail, 'trim', o.w!, h, o.d!, o.x, L.floor + h / 2, o.z);
    else if (o.look === 'box') box(detail, 'hull', o.w!, h, o.d!, o.x, L.floor + h / 2, o.z);
  });
}

type BlueprintData = { size: number[]; openings?: { side: string; at: number }[]; doors?: number[]; solids?: SolidDef[] };
const bpOf = (kind: string): BlueprintData | undefined => (blueprints.blueprints as Record<string, BlueprintData>)[kind];

/** Default wall fills for a kind: every tile a wall, the blueprint's built-in doors as doorways. */
export function defaultFills(kind: string): Fill[][] {
  const bp = (blueprints.blueprints as Record<string, { size: number[]; openings?: { side: string; at: number }[]; doors?: number[] }>)[kind];
  const [w, d] = bp?.size ?? [3, 3];
  const fills: Fill[][] = [0, 1, 2, 3].map((s) => Array<Fill>(s % 2 === 0 ? w : d).fill('wall'));
  for (const i of bp?.doors ?? []) {
    const o = bp!.openings![i], s = ['s', 'e', 'n', 'w'].indexOf(o.side);
    fills[s][o.at] = 'door';
  }
  return fills;
}

const merge = (parts: Parts, name: string): THREE.Group => {
  const m = buildingMaterials(), group = new THREE.Group();
  group.name = name;
  for (const [key, list] of Object.entries(parts) as [Mat, THREE.BufferGeometry[]][]) {
    const g = mergeGeometries(list.map((x) => (x.index ? x.toNonIndexed() : x)));
    list.forEach((x) => x.dispose());
    const mesh = new THREE.Mesh(g, m[key]);
    mesh.castShadow = mesh.receiveShadow = key !== 'pane'; // light passes the pane
    group.add(mesh);
  }
  return group;
};

/** A piece as named part groups (PART_NAMES). `fills[side][k]`: tile k along side `side`, counted along +x (sides 0
 * and 2) or +z (sides 1 and 3), as blueprint openings count `at`. */
export function moduleModel(kind: string, size: number[], fills: Fill[][], skip?: Set<number>): THREE.Group {
  const k = (BUILDING_KINDS.includes(kind as BuildingKind) ? kind : 'shelter') as BuildingKind;
  const s: Shell = { w: size[0] * BUILDING_LOOK.tile, d: size[1] * BUILDING_LOOK.tile, F: BUILDING_LOOK.floor, kind: k, skip,
    top: BUILDING_LOOK.floor + (k === 'corridor' ? BUILDING_LOOK.corridorWall : BUILDING_LOOK.wall) };
  const floor: Parts = {}, roof: Parts = {}, detail: Parts = {};
  floorAndRoof(floor, roof, detail, s);
  const group = new THREE.Group();
  group.name = `building ${kind}`;
  group.add(merge(floor, 'floor'), merge(roof, 'roof'), merge(detail, 'detail'));
  for (let side = 0; side < 4; side++) {
    const wall: Parts = {};
    // a wall is built along +x and turned into place: sides 1 and 2 then run against +z and +x, so reverse them
    wallSide(wall, s, side, side === 1 || side === 2 ? [...fills[side]].reverse() : fills[side]);
    group.add(merge(wall, `wall${side}`));
  }
  return group;
}

/** The door part on its own (gallery and tray card): a doorway in a short wall. */
function doorModel(): THREE.Group {
  const s: Shell = { w: 2, d: 0.6, F: BUILDING_LOOK.floor, top: BUILDING_LOOK.floor + BUILDING_LOOK.wall, kind: 'door' };
  const p: Parts = {};
  box(p, 'dark', 2, BUILDING_LOOK.floor, 0.6, 0, BUILDING_LOOK.floor / 2, 0);
  wallSide(p, s, 0, ['door']);
  return merge(p, 'building door');
}

/** The window part on its own (gallery and tray card): a window in a short wall. */
function windowModel(): THREE.Group {
  const s: Shell = { w: 2, d: 0.6, F: BUILDING_LOOK.floor, top: BUILDING_LOOK.floor + BUILDING_LOOK.wall, kind: 'window' };
  const p: Parts = {};
  box(p, 'dark', 2, BUILDING_LOOK.floor, 0.6, 0, BUILDING_LOOK.floor / 2, 0);
  wallSide(p, s, 0, ['window']);
  return merge(p, 'building window');
}

/** The ladder part (M3 step 5b): two metal rails and suit-orange rungs every 0.3 m, `height` metres tall, standing
 * on y = 0 at the tile's centre, rungs along x. */
export function ladderModel(height = BUILDING_LOOK.wall + BUILDING_LOOK.floor + 0.9): THREE.Group {
  const p: Parts = {}, half = 0.26;
  for (const x of [-half, half]) box(p, 'metal', 0.07, height, 0.07, x, height / 2, 0);
  for (let y = 0.3; y < height - 0.05; y += 0.3) add(p, 'trim', new THREE.CylinderGeometry(0.028, 0.028, half * 2, 8).rotateZ(Math.PI / 2).translate(0, y, 0));
  return merge(p, 'building ladder');
}

/** The beacon (M4 step 1b): a 2.2 m mast on a low plinth with its own cell (a dark box with an orange band), guy
 * fins at the foot and a soft teal light on top in a metal cage. Centred on its 2 m tile, standing on y = 0. */
export function beaconModel(): THREE.Group {
  const p: Parts = {}, H = BUILDING_LOOK.mast, F = BUILDING_LOOK.floor;
  box(p, 'hull2', 1.1, F, 1.1, 0, F / 2, 0);
  box(p, 'dark', 0.5, 0.42, 0.34, 0, F + 0.21, 0.32);
  box(p, 'trim', 0.52, 0.07, 0.36, 0, F + 0.32, 0.32);
  add(p, 'metal', new THREE.CylinderGeometry(0.05, 0.08, H - F, 12).translate(0, F + (H - F) / 2, 0));
  for (let i = 0; i < 3; i++) {
    const fin = new THREE.BoxGeometry(0.04, 0.5, 0.36).translate(0, F + 0.25, 0.2);
    add(p, 'hull', fin.rotateY((i * 2 * Math.PI) / 3 + Math.PI / 6));
  }
  box(p, 'trim', 0.2, 0.08, 0.2, 0, H - 0.5, 0);
  cyl(p, 'metal', 0.2, 0.04, 0, H - 0.16, 0, 16);
  cyl(p, 'metal', 0.2, 0.04, 0, H + 0.2, 0, 16);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    cyl(p, 'metal', 0.014, 0.36, Math.cos(a) * 0.19, H + 0.02, Math.sin(a) * 0.19, 6);
  }
  const g = merge(p, 'building beacon'), light = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12), beaconLight());
  light.name = 'beaconLight';
  light.position.y = H + 0.02;
  g.add(light);
  return g;
}

/** The tap (M4 step 2b, Build 48; working name): a metal standpipe on a low plinth with an orange valve wheel, a
 * spout bending down over a round basin of water, and a blue band so it reads "water here". Centred on its 2 m tile,
 * standing on y = 0, the spout toward +z. */
export function tapModel(): THREE.Group {
  const p: Parts = {}, F = BUILDING_LOOK.floor, H = F + BUILDING_LOOK.pipe, pz = -0.3;
  box(p, 'hull2', 1.1, F, 1.1, 0, F / 2, 0);
  add(p, 'hull', new THREE.CylinderGeometry(0.44, 0.38, 0.3, 28).translate(0, F + 0.15, 0.16)); // the basin
  add(p, 'water', new THREE.CylinderGeometry(0.37, 0.37, 0.02, 28).translate(0, F + 0.26, 0.16));
  add(p, 'metal', new THREE.CylinderGeometry(0.06, 0.08, H - F, 14).translate(0, F + (H - F) / 2, pz));
  cyl(p, 'water', 0.068, 0.1, 0, F + 0.5, pz, 14); // the blue band
  add(p, 'metal', new THREE.CylinderGeometry(0.045, 0.045, 0.42, 12).rotateX(Math.PI / 2).translate(0, H - 0.04, pz + 0.21));
  add(p, 'metal', new THREE.SphereGeometry(0.06, 14, 10).translate(0, H - 0.04, pz));
  add(p, 'metal', new THREE.CylinderGeometry(0.04, 0.05, 0.16, 12).translate(0, H - 0.12, pz + 0.42)); // the nozzle
  const wheel = new THREE.TorusGeometry(0.11, 0.018, 8, 24).rotateY(Math.PI / 2).translate(0.1, F + 0.78, pz);
  add(p, 'trim', wheel);
  for (let i = 0; i < 3; i++) add(p, 'trim', new THREE.BoxGeometry(0.02, 0.22, 0.02).rotateX((i * Math.PI) / 3).translate(0.1, F + 0.78, pz));
  add(p, 'metal', new THREE.CylinderGeometry(0.025, 0.025, 0.12, 10).rotateZ(Math.PI / 2).translate(0.05, F + 0.78, pz)); // the stem
  return merge(p, 'building tap');
}

/** One piece with its default walls, merged per material (gallery and tray thumbnails). Unknown kinds: a shelter. */
export function buildingModel(kind: string): THREE.Group {
  if (kind === 'beacon') return beaconModel();
  if (kind === 'tap') return tapModel();
  if (kind === 'door') return doorModel();
  if (kind === 'ladder') return ladderModel();
  if (kind === 'window') return windowModel();
  const bp = (blueprints.blueprints as Record<string, { size: number[] }>)[kind];
  const parts: Parts = {};
  const src = moduleModel(kind, bp?.size ?? [3, 3], defaultFills(kind));
  src.updateMatrixWorld(true);
  const all = new Map<THREE.Material, THREE.BufferGeometry[]>();
  src.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const list = all.get(m.material as THREE.Material) ?? [];
    list.push(m.geometry);
    all.set(m.material as THREE.Material, list);
  });
  const ms = buildingMaterials();
  for (const [mat, list] of all) {
    const key = (Object.keys(ms) as Mat[]).find((k) => ms[k] === mat)!;
    for (const g of list) add(parts, key, g.clone());
  }
  src.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  return merge(parts, `building ${kind}`);
}
