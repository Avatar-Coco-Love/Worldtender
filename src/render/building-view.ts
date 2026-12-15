// § building view (M3 step 2, systems/build-mode.md, D-073): placed buildings on their foundations, scaffold lines
// that rise with `built`, the 45 % ghost of a picked blueprint with its footprint tinted soft teal (fits) or amber and
// hatched (does not; never colour alone, D-025), and the build-mode grid lines within `gridRadius` of the explorer.
import * as THREE from 'three';
import { groundAt, type Grid } from '../sim/grid';
import { footprint, footprintHeights, type Blueprint, type Building } from '../sim/build';
import { BUILDING_LOOK, buildingModel } from './building-models';

/** Look numbers (Claude-led picks): ghost and unfinished opacity, tint colours, grid line colour and lift. */
export const BUILD_LOOK = {
  ghost: 0.45, unfinished: 0.3, ok: 0x52d6c4, bad: 0xe9a23b, okAlpha: 0.38, badAlpha: 0.6,
  grid: 0xf3ead8, gridAlpha: 0.32, lift: 0.05, foundation: 0x8a8178, scaffold: 0xe0c48a,
};

export interface BuildingView {
  group: THREE.Group;
  /** Match the drawn buildings to the sim's list (cheap when nothing changed). */
  sync(buildings: Building[]): void;
  /** Show the ghost of `type` with its lowest corner on (tx, tz); `ok` tints it. Null hides it. */
  ghost(g: { type: string; tx: number; tz: number; rot: number; ok: boolean } | null): void;
  /** Grid lines around (x, z), or hidden with null. */
  grid(at: { x: number; z: number } | null): void;
  /** Drawn counts (tests): buildings, unfinished ones, ghost shown, grid line segments. */
  info(): { buildings: number; unfinished: number; ghost: boolean; gridSegments: number };
}

/** World centre of a footprint and the height its floor stands at (the foundation fills down to the lowest corner). */
export function footprintPose(g: Grid, tx: number, tz: number, w: number, d: number): { x: number; z: number; y: number; min: number } {
  const h = footprintHeights(g, tx, tz, w, d);
  return { x: g.x0 + (tx + w / 2) * g.tile, z: g.z0 + (tz + d / 2) * g.tile, y: h.max, min: h.min };
}

/** A copy of a model with see-through materials (shared per opacity). */
const seeThrough = new Map<string, THREE.Material>();
function faded(model: THREE.Group, opacity: number): THREE.Group {
  const out = model.clone();
  out.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const src = m.material as THREE.MeshStandardMaterial, key = `${src.uuid}|${opacity}`;
    let mat = seeThrough.get(key);
    if (!mat) { mat = src.clone(); Object.assign(mat, { transparent: true, opacity, depthWrite: false }); seeThrough.set(key, mat); }
    m.material = mat;
    m.castShadow = false;
  });
  return out;
}

/** Scaffold: corner poles, rings and braces in a unit-high box (scaled to the work done). */
function scaffoldGeometry(w: number, d: number): THREE.BufferGeometry {
  const x = w / 2, z = d / 2, v: number[] = [];
  const seg = (a: number[], b: number[]): void => { v.push(...a, ...b); };
  const c = [[-x, -z], [x, -z], [x, z], [-x, z]];
  for (const [px, pz] of c) seg([px, 0, pz], [px, 1, pz]);
  for (const y of [0.25, 0.5, 0.75, 1]) for (let i = 0; i < 4; i++) seg([c[i][0], y, c[i][1]], [c[(i + 1) % 4][0], y, c[(i + 1) % 4][1]]);
  for (let i = 0; i < 4; i++) seg([c[i][0], 0, c[i][1]], [c[(i + 1) % 4][0], 1, c[(i + 1) % 4][1]]);
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
}

/** Diagonal stripes, drawn in code, for a footprint that does not fit. */
function hatchTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = '#fff';
  g.lineWidth = 12;
  for (let k = -64; k <= 128; k += 32) { g.beginPath(); g.moveTo(k, 64); g.lineTo(k + 64, 0); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** `blueprints`: from data/blueprints.json. `gridRadius`: metres of grid around the explorer. */
export function makeBuildingView(grid: Grid, blueprints: Record<string, Blueprint>, gridRadius: number): BuildingView {
  const group = new THREE.Group();
  group.name = 'buildings';
  const models = new Map<string, THREE.Group>();
  const model = (type: string): THREE.Group => {
    let m = models.get(type);
    if (!m) { m = buildingModel(type); models.set(type, m); }
    return m;
  };
  const foundationMat = new THREE.MeshStandardMaterial({ color: BUILD_LOOK.foundation, roughness: 0.9 });
  const scaffoldMat = new THREE.LineBasicMaterial({ color: BUILD_LOOK.scaffold });
  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);

  // § placed buildings: one group each (a few at most in M3), rebuilt only when its spot or state changes.
  const drawn = new Map<number, { key: string; obj: THREE.Group }>();
  const place = (obj: THREE.Object3D, tx: number, tz: number, w: number, d: number, rot: number): { y: number; min: number } => {
    const p = footprintPose(grid, tx, tz, w, d);
    obj.position.set(p.x, p.y, p.z);
    obj.rotation.y = rot * (Math.PI / 2);
    return p;
  };
  const make = (b: Building): THREE.Group => {
    const bp = blueprints[b.type], f = footprint(bp, b.rot), obj = new THREE.Group();
    const done = b.built >= 1;
    obj.add(done ? model(b.type).clone() : faded(model(b.type), BUILD_LOOK.unfinished));
    const p = place(obj, b.tx, b.tz, f.w, f.d, b.rot);
    const fw = f.w * grid.tile - 0.2, fd = f.d * grid.tile - 0.2, depth = p.y - p.min + 0.3;
    const base = new THREE.Mesh(unit, foundationMat);
    base.scale.set(b.rot % 2 ? fd : fw, depth, b.rot % 2 ? fw : fd); // inside the turned group
    base.position.y = -depth;
    base.receiveShadow = true;
    obj.add(base);
    if (!done) {
      const s = new THREE.LineSegments(scaffoldGeometry(bp.size[0] * grid.tile - 0.1, bp.size[1] * grid.tile - 0.1), scaffoldMat);
      s.scale.y = Math.max(0.02, b.built) * BUILDING_LOOK.height;
      s.name = 'scaffold';
      obj.add(s);
    }
    obj.userData.id = b.id;
    return obj;
  };
  const drop = (obj: THREE.Group): void => {
    group.remove(obj);
    (obj.getObjectByName('scaffold') as THREE.LineSegments | undefined)?.geometry.dispose();
  };

  // § ghost: the picked blueprint, see-through, over a tinted footprint that follows the ground.
  let ghostObj: THREE.Group | null = null, ghostType = '';
  const hatch = hatchTexture();
  const okMat = new THREE.MeshBasicMaterial({ color: BUILD_LOOK.ok, transparent: true, opacity: BUILD_LOOK.okAlpha, depthWrite: false });
  const badMat = new THREE.MeshBasicMaterial({ color: BUILD_LOOK.bad, map: hatch, transparent: true, opacity: BUILD_LOOK.badAlpha, depthWrite: false });
  const tint = new THREE.Mesh(new THREE.BufferGeometry(), okMat);
  tint.renderOrder = 2;
  tint.visible = false;
  group.add(tint);
  let tintKey = '';
  const drapeTint = (tx: number, tz: number, w: number, d: number): void => {
    const k = `${tx},${tz},${w},${d}`;
    if (k === tintKey) return;
    tintKey = k;
    const n = 2, cols = w * n + 1, rows = d * n + 1, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = grid.x0 + (tx + i / n) * grid.tile, z = grid.z0 + (tz + j / n) * grid.tile;
      pos.push(x, groundAt(grid, x, z) + BUILD_LOOK.lift * 2, z);
      uv.push(i / n, j / n); // one stripe repeat per tile
    }
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
      const a = j * cols + i;
      idx.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
    }
    tint.geometry.dispose();
    tint.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      .setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)).setIndex(idx);
  };

  // § grid lines: tile edges within the radius, alpha fading toward its rim; rebuilt when the centre tile changes.
  const gridGeo = new THREE.BufferGeometry();
  const gridLines = new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({ color: BUILD_LOOK.grid, vertexColors: true, transparent: true, depthWrite: false }));
  gridLines.renderOrder = 1;
  gridLines.visible = false;
  gridLines.frustumCulled = false;
  group.add(gridLines);
  let gridKey = '', gridSegments = 0;
  const buildGrid = (cx: number, cz: number): void => {
    const k = `${cx},${cz}`;
    if (k === gridKey) return;
    gridKey = k;
    const R = Math.ceil(gridRadius / grid.tile), pos: number[] = [], col: number[] = [];
    const vert = (x: number, z: number): void => {
      const r = Math.hypot(x - (grid.x0 + (cx + 0.5) * grid.tile), z - (grid.z0 + (cz + 0.5) * grid.tile)) / gridRadius;
      pos.push(x, groundAt(grid, x, z) + BUILD_LOOK.lift, z);
      col.push(1, 1, 1, Math.max(0, 1 - r * r) * BUILD_LOOK.gridAlpha);
    };
    for (let a = -R; a <= R + 1; a++) for (let b = -R; b <= R; b++) {
      const lx = cx + a, lz = cz + b; // a line at x = lx (segment along z) and one at z = lz (along x)
      if (lx >= 0 && lx <= grid.w && lz >= 0 && lz < grid.h) {
        vert(grid.x0 + lx * grid.tile, grid.z0 + lz * grid.tile); vert(grid.x0 + lx * grid.tile, grid.z0 + (lz + 1) * grid.tile);
      }
      const zx = cx + b, zz = cz + a;
      if (zz >= 0 && zz <= grid.h && zx >= 0 && zx < grid.w) {
        vert(grid.x0 + zx * grid.tile, grid.z0 + zz * grid.tile); vert(grid.x0 + (zx + 1) * grid.tile, grid.z0 + zz * grid.tile);
      }
    }
    gridSegments = pos.length / 6;
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gridGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  };

  return {
    group,
    sync(buildings) {
      const seen = new Set<number>();
      for (const b of buildings) {
        seen.add(b.id);
        const key = `${b.type},${b.tx},${b.tz},${b.rot},${b.built >= 1}`;
        let have = drawn.get(b.id);
        if (have?.key !== key) {
          if (have) drop(have.obj);
          have = { key, obj: make(b) };
          group.add(have.obj);
          drawn.set(b.id, have);
        }
        const s = have.obj.getObjectByName('scaffold');
        if (s) s.scale.y = Math.max(0.02, b.built) * BUILDING_LOOK.height;
      }
      for (const [id, d] of drawn) if (!seen.has(id)) { drop(d.obj); drawn.delete(id); }
    },
    ghost(gh) {
      if (!gh || !blueprints[gh.type]) { if (ghostObj) ghostObj.visible = false; tint.visible = false; return; }
      if (gh.type !== ghostType) {
        if (ghostObj) group.remove(ghostObj);
        ghostObj = faded(model(gh.type), BUILD_LOOK.ghost);
        ghostObj.name = 'ghost';
        ghostType = gh.type;
        group.add(ghostObj);
      }
      const f = footprint(blueprints[gh.type], gh.rot);
      place(ghostObj!, gh.tx, gh.tz, f.w, f.d, gh.rot);
      ghostObj!.visible = true;
      drapeTint(gh.tx, gh.tz, f.w, f.d);
      tint.material = gh.ok ? okMat : badMat;
      tint.visible = true;
    },
    grid(at) {
      gridLines.visible = !!at;
      if (!at) return;
      buildGrid(Math.floor((at.x - grid.x0) / grid.tile), Math.floor((at.z - grid.z0) / grid.tile));
    },
    info: () => ({
      buildings: drawn.size, unfinished: [...drawn.values()].filter((d) => d.obj.getObjectByName('scaffold')).length,
      ghost: !!ghostObj?.visible, gridSegments: gridLines.visible ? gridSegments : 0,
    }),
  };
}
