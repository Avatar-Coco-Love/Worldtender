// § asset catalog: every code-made model the asset viewer and the gallery page show (devtools.md, T2), with the
// numbers the viewer prints: triangles, draw calls, size, palette and the budget for its category. No DOM here
// (detail textures come in from the caller), so tests build every asset headless.
import * as THREE from 'three';
import { makeRng } from '../world/noise';
import { loadMap } from '../world/maps';
import { PALETTE, type DetailTextures } from './materials';
import { SHAPE_SEED, coralMaterial, coralModel, explorerModel, makeDust, makeWater, rockGeometry, rockMaterial } from './props';
import { LINEUP_GAP, MOCKUPS, explorerLineup } from './explorer-mockups';
import { terrainPatch } from './terrain-chunks';
import { NODE_KINDS, nodeModel } from './node-models';
import { BUILDING_KINDS, buildingModel } from './building-models';
import { terrainMaterial } from './terrain-material';
import budgetData from '../data/asset-budgets.json';
import lightData from '../data/light-presets.json';

export type AssetCategory = 'terrain' | 'character' | 'mockups' | 'props' | 'buildings' | 'effects';
export const CATEGORIES: { id: AssetCategory; label: string }[] = [
  { id: 'terrain', label: 'Terrain' }, { id: 'character', label: 'Character' },
  { id: 'mockups', label: 'Explorer mock-ups (A picked, D-071)' },
  { id: 'props', label: 'Props' }, { id: 'buildings', label: 'Buildings' }, { id: 'effects', label: 'Effects' },
];

export interface BuildOptions {
  /** HQ detail normal maps, or null for the LQ look. */
  tex: DetailTextures | null;
  /** Sky reflections for water and metal (null in tests). */
  env: THREE.Texture | null;
  /** Variant seed for models with random shapes. */
  seed: number;
  /** Soft dot for particles: left out = made here (needs a canvas), null = none (tests). */
  dot?: THREE.Texture | null;
}

export interface AssetDef {
  id: string;
  label: string;
  category: AssetCategory;
  /** True when the seed changes the shape (the viewer shows a Variant button). */
  variants: boolean;
  /** One plain line shown under the model (the mock-ups say what sets each apart). */
  note?: string;
  /** Copies of the category budget it may use (a side-by-side of three models: 3). Default 1. */
  budgetScale?: number;
  /** Palette names coloured per vertex (they do not show up as a material colour). */
  vertexPalette?: (keyof typeof PALETTE)[];
  /** Built standing on y = 0, centred on x = z = 0. */
  build(o: BuildOptions): THREE.Object3D;
}

/** One salt per kind of draw, separate from the scene's (props.ts). */
const SALT = { rock: 11, pebble: 12, coral: 13, node: 14 };
/** Resource node names in the gallery (neutral working names, Q-009). */
const NODE_LABEL = { stone: 'Stone node', metal: 'Metal scrap node', fibre: 'Fibre node' };
/** Starter buildings in the gallery (working names, Q-009). */
const BUILDING_LABEL = { shelter: 'Shelter', storage: 'Storage room', power: 'Power unit', corridor: 'Corridor', door: 'Door', ladder: 'Ladder', window: 'Window', beacon: 'Beacon', tap: 'Tap' };
const BUILDING_NOTE = { room: 'A starter room (3×3 tiles, an opening on each side): place it in build mode (working name).',
  corridor: 'A corridor (1×3 tiles, openings at both ends): it snaps to a room\'s opening (working name).',
  door: 'The door part: it goes in a free opening (working name).',
  ladder: 'The ladder part: it joins a ground room to the room on top (working name).',
  window: 'The window part: it goes in a plain wall side of a room or corridor (working name).',
  beacon: 'The beacon (1×1 tile): a mast with its own cell; the suit charges within 10 m of it (working name).',
  tap: 'The tap (1×1 tile): a standpipe over a basin; water refills within 3 m of it (working name).' };
/** Patch of the test map shown as the terrain tile (in tiles): where dunes, salt crust and a slope meet. */
const PATCH = { tx: 70, tz: 60, tiles: 8, vertsPerTile: 3 };

function centred(o: THREE.Object3D): THREE.Object3D {
  const box = new THREE.Box3().setFromObject(o);
  const c = box.getCenter(new THREE.Vector3());
  o.position.set(o.position.x - c.x, o.position.y - box.min.y, o.position.z - c.z);
  const g = new THREE.Group();
  g.add(o);
  return g;
}

// § catalog
export const ASSETS: AssetDef[] = [
  {
    id: 'sand-patch', label: 'Seabed tile', category: 'terrain', variants: false,
    vertexPalette: ['sand', 'sand2', 'salt', 'algae', 'wet', 'rock', 'rock2', 'band'],
    build: ({ tex }) => {
      const map = loadMap('test');
      const geo = terrainPatch(map, PATCH.tx, PATCH.tz, PATCH.tiles, PATCH.tiles,
        { vertsPerTile: PATCH.vertsPerTile, level: map.recipe.waterLevel });
      const m = new THREE.Mesh(geo, terrainMaterial(tex));
      m.receiveShadow = m.castShadow = true;
      return centred(m);
    },
  },
  {
    id: 'water', label: 'Pool water', category: 'terrain', variants: false,
    build: ({ tex, env }) => {
      return makeWater(tex, env, 8);
    },
  },
  { id: 'explorer', label: 'Explorer', category: 'character', variants: false, build: () => centred(explorerModel()) },
  // § mock-ups: the candidates for the explorer's look (D-061), kept as history; A is the explorer now (D-071).
  ...MOCKUPS.map((m): AssetDef => ({
    id: m.id, label: `Mock-up ${m.letter}`, category: 'mockups', variants: false, note: `${m.letter}. ${m.note}`,
    build: () => centred(m.build()),
  })),
  {
    id: 'explorer-lineup', label: 'A, B, C side by side', category: 'mockups', variants: false, budgetScale: MOCKUPS.length,
    note: `Left to right: A, B, C, ${LINEUP_GAP} m apart, at the same scale as today's explorer.`,
    build: () => centred(explorerLineup()),
  },
  {
    id: 'rock', label: 'Rock', category: 'props', variants: true,
    build: ({ tex, seed }) => {
      const r = new THREE.Mesh(rockGeometry(1.2, tex ? 4 : 2, makeRng(seed, SALT.rock)), rockMaterial(tex));
      r.castShadow = r.receiveShadow = true;
      return centred(r);
    },
  },
  {
    id: 'pebble', label: 'Pebble', category: 'props', variants: true,
    build: ({ tex, seed }) => {
      const r = new THREE.Mesh(rockGeometry(0.18, 1, makeRng(seed, SALT.pebble)), rockMaterial(tex));
      r.castShadow = r.receiveShadow = true;
      return centred(r);
    },
  },
  {
    id: 'coral', label: 'Dead coral', category: 'props', variants: true,
    build: ({ seed }) => centred(coralModel(makeRng(seed, SALT.coral), coralMaterial())),
  },
  ...NODE_KINDS.map((kind, i): AssetDef => ({
    id: `node-${kind}`, label: NODE_LABEL[kind], category: 'props', variants: true,
    note: 'A resource node: tap it in the game to gather (working name).',
    build: ({ tex, seed }) => centred(nodeModel(kind, makeRng(seed, SALT.node * 10 + i), tex)),
  })),
  ...BUILDING_KINDS.map((kind): AssetDef => ({
    id: `building-${kind}`, label: BUILDING_LABEL[kind], category: 'buildings', variants: false,
    note: kind === 'corridor' || kind === 'door' || kind === 'ladder' || kind === 'window' || kind === 'beacon' || kind === 'tap' ? BUILDING_NOTE[kind] : BUILDING_NOTE.room,
    build: () => centred(buildingModel(kind)),
  })),
  {
    id: 'dust', label: 'Dust motes', category: 'effects', variants: false,
    build: ({ dot }) => centred(makeDust(400, 4, 3, dot)),
  },
];

export const assetById = (id: string): AssetDef | undefined => ASSETS.find((a) => a.id === id);
export const DEFAULT_SEED = SHAPE_SEED;

// § stats: what one copy of the model costs to draw.
export interface AssetStats {
  triangles: number;
  points: number;
  /** Meshes × material groups (shadow passes not counted). */
  drawCalls: number;
  /** Width × height × depth in metres. */
  size: [number, number, number];
  /** Distinct material colours, as hex numbers. */
  colors: number[];
}

export function assetStats(root: THREE.Object3D): AssetStats {
  let triangles = 0, points = 0, drawCalls = 0;
  const colors = new Set<number>();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.geometry) return;
    const g = mesh.geometry, mats = ([] as THREE.Material[]).concat(mesh.material ?? []);
    for (const m of mats) {
      const c = (m as THREE.MeshStandardMaterial).color;
      if (c && !(m as THREE.MeshStandardMaterial).vertexColors) colors.add(c.getHex());
    }
    const count = g.index ? g.index.count : g.getAttribute('position').count;
    const instances = (o as THREE.InstancedMesh).isInstancedMesh ? (o as THREE.InstancedMesh).count : 1;
    if ((o as THREE.Points).isPoints) { points += count * instances; drawCalls += 1; return; }
    if (!mesh.isMesh) return;
    triangles += Math.floor(count / 3) * instances;
    drawCalls += Array.isArray(mesh.material) ? Math.max(1, g.groups.length) : 1;
  });
  const s = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
  return { triangles, points, drawCalls, size: [s.x, s.y, s.z], colors: [...colors] };
}

// § budget
export interface Budget { triangles: number; drawCalls: number }
export const BUDGETS = budgetData.budgets as Record<AssetCategory, Budget>;

/** The budget one asset is held to: its category's, times `budgetScale`. */
export function budgetFor(def: AssetDef): Budget {
  const b = BUDGETS[def.category], k = def.budgetScale ?? 1;
  return { triangles: b.triangles * k, drawCalls: b.drawCalls * k };
}

/** Share of the budget used (1 = exactly at the limit): the larger of triangles and draw calls. */
export function budgetUse(s: AssetStats, b: Budget): number {
  return Math.max((s.triangles + s.points * 2) / b.triangles, s.drawCalls / b.drawCalls);
}

/** Palette name for a colour, when it is one of the shared palette colours. */
export function paletteName(hex: number): string | null {
  const hit = Object.entries(PALETTE).find(([, v]) => v === hex);
  return hit ? hit[0] : null;
}

// § light presets (data/light-presets.json)
export interface LightPreset {
  id: string; label: string; skyTop: string; skyHorizon: string; sun: string; sunIntensity: number;
  sunElevation: number; hemi: number; ground: string; fog: string; fogNear: number; fogFar: number;
  exposure: number; env: number;
}
export const LIGHTS = lightData.presets as LightPreset[];
export const lightById = (id: string): LightPreset => LIGHTS.find((l) => l.id === id) ?? LIGHTS[0];
