// § building view (M3 steps 2–3, systems/build-mode.md, D-073): placed pieces on their foundations, walls cut where
// pieces join (open) or a door is in (doorway), a power lamp on each piece (lit / dark), scaffold lines that rise with
// `built`, the 45 % ghost of a picked blueprint with its footprint tinted soft teal (fits) or amber and hatched (does
// not; never colour alone, D-025) and its joints glowing, the door part's ghost in an opening, and the build-mode grid
// lines within `gridRadius` of the explorer. The cutaway (render/cutaway.ts) fades roofs and walls around the explorer.
// M3 step 4: lamps follow sim/power.ts (reach and budget), cables hang to reached buildings, storage rooms fill with
// crates, and a door above the ground outside gets a ramp the explorer walks up (render/base-parts.ts).
// M3 step 5a (systems/floors.md): an upper piece stands on the wall tops of the ground pieces under it (no foundation);
// a ground piece with something on it hides its roof and hangs its lamp lower, outside; build mode's floor switch dims
// the other floor (`level`). Step 5b: a ground room's ladder rises through a dark hatch in the floor above; the
// explorer stands on the floor it is on (`floorAt`); a tap can land on a shown upper floor (`upperHit`).
// Step 5c: a piece's windows are wall fills (a see-through pane); the door ghost, cut to pane size, shows a window's.
// M4 step 1b: a beacon (blueprint `field`) is drawn as its mast on a small foundation, with no power lamp; Build 48:
// a tap (blueprint `tap`) as its standpipe and basin, the same way.
// Build 46 (systems/slopes.md): on a slope the foundation is a slab `fill` deep with metal legs under it, built and in
// the ghost (render/support-legs.ts).
import * as THREE from 'three';
import { groundAt, tileOf, type Grid } from '../sim/grid';
import { footprint, footprintHeights, levelOf, standingOn, standsAlone, type Blueprint, type BuildConfig, type Building } from '../sim/build';
import { jointsOf, openingsOf, SIDES, type Opening } from '../sim/modules';
import { powerOf } from '../sim/power';
import { cratesShown, fillsOf as wallFills, solidSkips } from '../sim/solids';
import { BASE_LOOK, cableMesh, crateStack, rampMesh } from './base-parts';
import { BUILDING_LOOK, beaconModel, buildingMaterials, buildingModel, ladderModel, moduleModel, tapModel, type Fill } from './building-models';
import { makeCutaway, type Cutaway } from './cutaway';
import { supportFor, type SlopeConfig } from '../sim/slopes';
import { legMaterial, legsGeometry } from './support-legs';
import { faded, hatchTexture, scaffoldGeometry } from './ghost-parts';

/** Look numbers (Claude-led picks): ghost and unfinished opacity, tint colours, grid line colour and lift. */
export const BUILD_LOOK = {
  ghost: 0.45, unfinished: 0.3, ok: 0x52d6c4, bad: 0xe9a23b, okAlpha: 0.38, badAlpha: 0.6,
  grid: 0xf3ead8, gridAlpha: 0.32, lift: 0.05, foundation: 0x8a8178, scaffold: 0xe0c48a, joint: 0x7ff5e4,
  /** Opacity of the floor build mode is not showing (M3 step 5a). */
  dim: 0.28,
};

/** Wall height of a kind above its floor (corridors are lower). */
const wallOf = (type: string): number => (type === 'corridor' ? BUILDING_LOOK.corridorWall : BUILDING_LOOK.wall);

export interface BuildingView {
  group: THREE.Group;
  /** Match the drawn buildings to the sim's list (cheap when nothing changed): walls, doors and lamps follow joints. */
  sync(buildings: Building[]): void;
  /** Per frame: the cutaway around the explorer at (x, z) on floor `level`, seen along the camera's ground `forward`. */
  frame(dt: number, at: { x: number; z: number; level?: number }, forward: { x: number; z: number }): void;
  /** Floor height under (x, z) inside a finished piece on floor `level` (0 when left out), or null (the explorer
   * stands on it). */
  floorAt(x: number, z: number, level?: number): number | null;
  /** Where a screen ray first meets a shown upper floor: `at(y)` gives the ray's point at height y. Null: none. */
  upperHit(at: (y: number) => { x: number; z: number } | null): { x: number; z: number } | null;
  /** Footprints in world metres, x0 z0 x1 z1 (scenery props under them are hidden, B-020). */
  footprints(): [number, number, number, number][];
  /** Show the ghost of `type` with its lowest corner on (tx, tz) on floor `level` (0 when left out); `ok` tints it;
   * `joints` glow; `y`: the height it stands at (a part on a room's floor). Null hides it. */
  ghost(g: { type: string; tx: number; tz: number; rot: number; ok: boolean; joints?: Opening[]; level?: number; y?: number } | null): void;
  /** Build mode's floor switch: show floor `l` and dim the other; null shows every floor whole. */
  level(l: number | null): void;
  /** Height an upper floor would stand at over the footprint (tx, tz, w, d): the wall tops of the finished ground
   * pieces under it, or of the nearest within `near` tiles; null when there is none. */
  upperY(tx: number, tz: number, w: number, d: number, near?: number): number | null;
  /** Show where a door part would go: the opening on tile (tx, tz) facing `side` (`window`: a window part's pane-sized
   * box in that wall side, on floor `level`). Null hides it. */
  doorGhost(g: { tx: number; tz: number; side: number; ok: boolean; window?: boolean; level?: number } | null): void;
  /** Grid lines around (x, z), or hidden with null. */
  grid(at: { x: number; z: number } | null): void;
  /** The drawn group of piece `id` (centred, turned, y = its foundation top), or null: objects hang in it (Build 56). */
  pieceObj(id: number): THREE.Group | null;
  /** Drawn counts (tests): buildings, unfinished ones, ghost shown, grid line segments, lit lamps, open joints and
   * doorways drawn, glowing ghost joints, the door ghost, and pieces the cutaway has faded now. */
  info(): { buildings: number; unfinished: number; ghost: boolean; gridSegments: number; lit: number; open: number;
    doors: number; ghostJoints: number; doorGhost: boolean; cutaway: number; cables: number; crates: number; ramps: number;
    upper: number; covered: number; level: number | null; ladders: number; hatches: number; windows: number;
    /** Support legs drawn under placed pieces, and under the ghost now (Build 46). */
    legs: number; ghostLegs: number };
}

/** World centre of a footprint and the height its floor stands at (the foundation fills down to the lowest corner). */
export function footprintPose(g: Grid, tx: number, tz: number, w: number, d: number): { x: number; z: number; y: number; min: number } {
  const h = footprintHeights(g, tx, tz, w, d);
  return { x: g.x0 + (tx + w / 2) * g.tile, z: g.z0 + (tz + d / 2) * g.tile, y: h.max, min: h.min };
}

/** `blueprints`: from data/blueprints.json. `gridRadius`: metres of grid around the explorer. `fade`: the cutaway's
 * seconds and the faded walls' opacity. */
export function makeBuildingView(grid: Grid, blueprints: Record<string, Blueprint>, gridRadius: number,
  fade = { seconds: 0.25, wall: 0.15 }, powerReach = 0,
  slopes: SlopeConfig = { fill: 1.2, legMax: 3.6, legCost: {}, minExtra: 1 }): BuildingView {
  const group = new THREE.Group();
  group.name = 'buildings';
  const cfg = { blueprints, powerReach } as BuildConfig; // joints and power read only these
  const models = new Map<string, THREE.Group>();
  const model = (type: string): THREE.Group => {
    let m = models.get(type);
    if (!m) { m = buildingModel(type); models.set(type, m); }
    return m;
  };
  const foundationMat = new THREE.MeshStandardMaterial({ color: BUILD_LOOK.foundation, roughness: 0.9 });
  const scaffoldMat = new THREE.LineBasicMaterial({ color: BUILD_LOOK.scaffold });
  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), slab = new THREE.BoxGeometry(1, 1, 1);
  const crateMat = new THREE.MeshStandardMaterial({ color: BASE_LOOK.crate, roughness: 0.8 });
  const bandMat = new THREE.MeshStandardMaterial({ color: BASE_LOOK.crateBand, roughness: 0.6, metalness: 0.3 });
  const rampMat = new THREE.MeshStandardMaterial({ color: BASE_LOOK.ramp, roughness: 0.85 });
  const cableMat = new THREE.MeshStandardMaterial({ color: BASE_LOOK.cable, roughness: 0.5 });
  const legMat = legMaterial(), legFaded = Object.assign(legMaterial(), { transparent: true, opacity: BUILD_LOOK.unfinished, depthWrite: false });
  // § lamp: a bulb on a short post at the front right corner; lit it glows warm and wears a ring (the shape cue).
  const lampOn = new THREE.MeshStandardMaterial({ color: BUILDING_LOOK.lampOn, emissive: BUILDING_LOOK.lampOn, emissiveIntensity: 2.2 });
  const lampOff = new THREE.MeshStandardMaterial({ color: BUILDING_LOOK.lampOff, roughness: 0.6 });
  const bulb = new THREE.SphereGeometry(0.17, 16, 10), ringGeo = new THREE.TorusGeometry(0.34, 0.05, 8, 24).rotateX(Math.PI / 2);
  const postGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.35, 8).translate(0, -0.17, 0);
  const makeLamp = (): THREE.Group => {
    const l = new THREE.Group();
    l.name = 'lamp';
    l.add(new THREE.Mesh(postGeo, buildingMaterials().metal), new THREE.Mesh(bulb, lampOff), new THREE.Mesh(ringGeo, lampOn));
    return l;
  };
  const setLamp = (l: THREE.Object3D, lit: boolean): void => {
    (l.children[1] as THREE.Mesh).material = lit ? lampOn : lampOff;
    l.children[2].visible = lit;
  };

  // § placed buildings: one group each (a few at most in M3), rebuilt only when its spot, state or walls change.
  /** A ramp outside a door: the doorway's edge centre (x, z) at height `top`, pointing out along (nx, nz) one tile. */
  interface Ramp { x: number; z: number; nx: number; nz: number; top: number; bottom: number }
  interface Drawn { key: string; obj: THREE.Group; b: Building; floor: number; fills: Fill[][]; ramps: Ramp[];
    crates: ReturnType<typeof crateStack> | null; covered: boolean; hatch: THREE.Object3D | null }
  const drawn = new Map<number, Drawn>();
  const hatchMat = new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.9 }), hatchGeo = new THREE.BoxGeometry(1.3, 0.03, 1.3);
  let showLevel: number | null = null;
  /** Wall tops of the finished, drawn ground pieces overlapping a footprint (the highest), else null. */
  const topsUnder = (tx: number, tz: number, w: number, d: number, near = 0): number | null => {
    let best: number | null = null, bd = Infinity;
    for (const x of drawn.values()) {
      if (levelOf(x.b) || x.b.built < 1) continue;
      const f = footprint(blueprints[x.b.type], x.b.rot);
      const gap = Math.max(x.b.tx - (tx + w), tx - (x.b.tx + f.w), x.b.tz - (tz + d), tz - (x.b.tz + f.d), -1);
      if (gap > near - 1) continue;
      const top = x.floor + wallOf(x.b.type);
      if (gap < bd - 1e-9 || (Math.abs(gap - bd) < 1e-9 && top > (best ?? -Infinity))) { bd = gap; best = top; }
    }
    return best;
  };
  const place = (obj: THREE.Object3D, tx: number, tz: number, w: number, d: number, rot: number): { y: number; min: number } => {
    const p = footprintPose(grid, tx, tz, w, d);
    obj.position.set(p.x, p.y, p.z);
    obj.rotation.y = rot * (Math.PI / 2);
    return p;
  };
  /** Wall fills per side (sim/solids.ts, the same the body bumps into): joined → open, a door → doorway, else a wall;
   * then the piece's windows (M3 step 5c, never in an opening). */
  const fillsOf = (b: Building, joined: Map<number, number> | undefined): Fill[][] => wallFills(blueprints[b.type], b, joined);
  /** Ramps at a finished piece's doors whose ground a tile out lies more than `rampMin` below the floor. */
  const rampsOf = (b: Building, floor: number, joints: Map<number, number> | undefined): Ramp[] =>
    openingsOf(cfg, b).filter((o) => b.doors.includes(o.index) && !joints?.has(o.index)).flatMap((o) => {
      const [nx, nz] = SIDES[o.side], x = grid.x0 + (o.tx + 0.5 + nx * 0.5) * grid.tile, z = grid.z0 + (o.tz + 0.5 + nz * 0.5) * grid.tile;
      const bottom = groundAt(grid, x + nx * grid.tile, z + nz * grid.tile);
      return floor - bottom > BASE_LOOK.rampMin ? [{ x, z, nx, nz, top: floor, bottom }] : [];
    });
  const make = (b: Building, fills: Fill[][], upY: number | null, covered: boolean, skip: Set<number>): { obj: THREE.Group; floor: number } => {
    const bp = blueprints[b.type], f = footprint(bp, b.rot), obj = new THREE.Group();
    const done = b.built >= 1, shell = bp.field ? beaconModel() : bp.tap ? tapModel() : moduleModel(b.type, bp.size, fills, skip); // a mast, a standpipe
    shell.name = 'shell';
    obj.add(done ? shell : faded(shell, BUILD_LOOK.unfinished));
    const p = place(obj, b.tx, b.tz, f.w, f.d, b.rot);
    if (upY !== null) obj.position.y = p.y = upY; // an upper piece: on the wall tops below, no foundation
    else {
      const sup = supportFor(grid, slopes, b.tx, b.tz, f.w, f.d), legs = legsGeometry(grid, sup, b.tx, b.tz, f.w, f.d);
      const fw = f.w * grid.tile - 0.2, fd = f.d * grid.tile - 0.2, depth = sup.fill + 0.3; // a slab over legs
      const base = new THREE.Mesh(unit, foundationMat);
      base.scale.set(b.rot % 2 ? fd : fw, depth, b.rot % 2 ? fw : fd); // inside the turned group
      base.position.y = -depth;
      base.receiveShadow = true;
      obj.add(base);
      obj.userData.legs = sup.legs.length;
      if (legs) { // drawn in world metres, then into the group's frame
        const m = new THREE.Mesh(legs, done ? legMat : legFaded);
        m.name = 'legs';
        obj.updateMatrix();
        m.applyMatrix4(obj.matrix.clone().invert());
        obj.add(m);
      }
    }
    const roof = shell.getObjectByName('roof');
    if (roof && covered) roof.visible = false; // the floor above is its ceiling
    const top = BUILDING_LOOK.floor + wallOf(b.type);
    const lamp = makeLamp(), out = covered ? 0.15 : -0.35; // covered: outside the corner, under the floor above
    lamp.position.set(bp.size[0] * grid.tile / 2 + out, covered ? top - 0.4 : top + 0.55, bp.size[1] * grid.tile / 2 + out);
    lamp.visible = done && !standsAlone(bp); // a beacon's own light is its lamp; a tap takes no power
    obj.add(lamp);
    if (!done) {
      const s = new THREE.LineSegments(scaffoldGeometry(bp.size[0] * grid.tile - 0.1, bp.size[1] * grid.tile - 0.1), scaffoldMat);
      s.scale.y = Math.max(0.02, b.built) * BUILDING_LOOK.height;
      s.name = 'scaffold';
      obj.add(s);
    }
    obj.userData.id = b.id;
    return { obj, floor: p.y + BUILDING_LOOK.floor };
  };
  /** A ground room's ladder (in world metres) and the hatch it rises through, added to the room's group. */
  const addLadder = (obj: THREE.Group, b: Building, floor: number): THREE.Object3D => {
    const l = b.ladder!, x = grid.x0 + (l.tx + 0.5) * grid.tile, z = grid.z0 + (l.tz + 0.5) * grid.tile, wall = wallOf(b.type);
    const ladder = ladderModel(wall + BUILDING_LOOK.floor + 0.9), hatch = new THREE.Mesh(hatchGeo, hatchMat);
    ladder.name = 'ladder';
    ladder.position.set(x, floor, z);
    hatch.name = 'hatch';
    hatch.position.set(x, floor + wall + BUILDING_LOOK.floor + 0.02, z);
    obj.updateMatrix();
    const inv = obj.matrix.clone().invert();
    for (const o of [ladder, hatch]) { o.applyMatrix4(inv); obj.add(o); }
    return hatch;
  };
  const drop = (obj: THREE.Group): void => {
    group.remove(obj);
    (obj.getObjectByName('scaffold') as THREE.LineSegments | undefined)?.geometry.dispose();
    obj.getObjectByName('shell')?.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    (obj.getObjectByName('legs') as THREE.Mesh | undefined)?.geometry.dispose();
  };
  const cut: Cutaway = makeCutaway(fade);
  let lit = 0;

  // § ghost: the picked blueprint, see-through, over a tinted footprint that follows the ground.
  let ghostObj: THREE.Group | null = null, ghostType = '';
  const hatch = hatchTexture();
  const okMat = new THREE.MeshBasicMaterial({ color: BUILD_LOOK.ok, transparent: true, opacity: BUILD_LOOK.okAlpha, depthWrite: false });
  const badMat = new THREE.MeshBasicMaterial({ color: BUILD_LOOK.bad, map: hatch, transparent: true, opacity: BUILD_LOOK.badAlpha, depthWrite: false });
  const tint = new THREE.Mesh(new THREE.BufferGeometry(), okMat);
  tint.renderOrder = 2;
  // the ghost's slab and legs (world metres), rebuilt when its spot changes
  const ghostSlab = new THREE.Mesh(unit, Object.assign(foundationMat.clone(), { transparent: true, opacity: BUILD_LOOK.ghost, depthWrite: false }));
  const ghostLegs = new THREE.Mesh(new THREE.BufferGeometry(), Object.assign(legMaterial(), { transparent: true, opacity: BUILD_LOOK.ghost, depthWrite: false }));
  let ghostLegKey = '', ghostLegCount = 0;
  ghostSlab.visible = ghostLegs.visible = false;
  // § joints and door ghost: glowing bars on the edges a ghost would join; a tinted doorway where a door would go.
  const glowMat = new THREE.MeshBasicMaterial({ color: BUILD_LOOK.joint, transparent: true, opacity: 0.9, depthWrite: false });
  const bar = new THREE.BoxGeometry(1.7, 0.16, 0.34);
  const glows: THREE.Mesh[] = [];
  const edgeAt = (o: { tx: number; tz: number; side: number }, y: number, m: THREE.Object3D): void => {
    const [dx, dz] = SIDES[o.side];
    const x = grid.x0 + (o.tx + 0.5 + dx * 0.5) * grid.tile, z = grid.z0 + (o.tz + 0.5 + dz * 0.5) * grid.tile;
    m.position.set(x, y ?? groundAt(grid, x, z), z);
    m.rotation.y = o.side % 2 ? Math.PI / 2 : 0;
  };
  const doorObj = new THREE.Group();
  doorObj.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, 0.36).translate(0, 1.1, 0), okMat));
  doorObj.visible = false;
  doorObj.renderOrder = 3;
  group.add(doorObj);
  tint.visible = false;
  group.add(tint, ghostSlab, ghostLegs);
  let tintKey = '';
  /** `flat`: a height for an upper floor's tint (null follows the ground). */
  const drapeTint = (tx: number, tz: number, w: number, d: number, flat: number | null = null): void => {
    const k = `${tx},${tz},${w},${d},${flat}`;
    if (k === tintKey) return;
    tintKey = k;
    const n = 2, cols = w * n + 1, rows = d * n + 1, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = grid.x0 + (tx + i / n) * grid.tile, z = grid.z0 + (tz + j / n) * grid.tile;
      pos.push(x, (flat ?? groundAt(grid, x, z)) + BUILD_LOOK.lift * 2, z);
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

  /** The drawn finished piece on floor `level` holding tile (tx, tz), if any. */
  const drawnAt = (tx: number, tz: number, level: number): Drawn | null => {
    for (const d of drawn.values()) {
      const f = footprint(blueprints[d.b.type], d.b.rot);
      if (d.b.built >= 1 && levelOf(d.b) === level && tx >= d.b.tx && tz >= d.b.tz && tx < d.b.tx + f.w && tz < d.b.tz + f.d) return d;
    }
    return null;
  };
  /** The floor under (x, z) inside a finished piece on floor `level`, or null. */
  function floorUnder(x: number, z: number, level = 0): number | null {
    const t = tileOf(grid, x, z);
    const up = level > 0 ? drawnAt(t.tx, t.tz, level) : null;
    if (up) return up.floor;
    const here = drawnAt(t.tx, t.tz, 0);
    if (here) return here.floor;
    for (const d of drawn.values()) for (const r of d.ramps) { // on a ramp: from the floor down to the ground a tile out
      const out = (x - r.x) * r.nx + (z - r.z) * r.nz, side = Math.abs((x - r.x) * r.nz - (z - r.z) * r.nx);
      if (out >= 0 && out <= grid.tile && side <= grid.tile / 2) return r.top + (r.bottom - r.top) * (out / grid.tile);
    }
    return null;
  }
  // § cables: rebuilt when the set of cables changes; each hangs from the top of the two walls that face each other.
  const cables = new THREE.Group();
  cables.name = 'cables';
  group.add(cables);
  let cableKey = '';
  const view: BuildingView = {
    group,
    sync(buildings) {
      const seen = new Set<number>(), joints = jointsOf(cfg, buildings, false), pw = powerOf(cfg, buildings, grid.tile), power = pw.powered;
      lit = 0;
      // ground pieces first, so an upper piece finds the wall tops it stands on
      for (const b of [...buildings].sort((x, y) => levelOf(x) - levelOf(y))) {
        if (!blueprints[b.type]) continue;
        seen.add(b.id);
        const fills = fillsOf(b, joints.get(b.id)), f = footprint(blueprints[b.type], b.rot);
        const covered = standingOn(cfg, buildings, b).length > 0;
        const upY = levelOf(b) ? topsUnder(b.tx, b.tz, f.w, f.d) ?? footprintPose(grid, b.tx, b.tz, f.w, f.d).y + BUILDING_LOOK.floor + wallOf(b.type) : null;
        const skip = solidSkips(grid, cfg, buildings, b); // furniture and crates where a ladder stands are left out
        const key = `${b.type},${b.tx},${b.tz},${b.rot},${b.built >= 1},${fills.flat().join('')},${levelOf(b)},${upY?.toFixed(2)},${covered},${b.ladder?.tx},${b.ladder?.tz},${[...skip.solids]},${[...skip.crates]}`;
        let have = drawn.get(b.id);
        if (have?.key !== key) {
          if (have) { drop(have.obj); cut.forget(b.id); }
          const m = make(b, fills, upY, covered, skip.solids), holds = blueprints[b.type].holds ?? 0;
          have = { key, obj: m.obj, b, floor: m.floor, fills, ramps: b.built >= 1 ? rampsOf(b, m.floor, joints.get(b.id)) : [], crates: null, covered,
            hatch: b.ladder && b.built >= 1 && !levelOf(b) ? addLadder(m.obj, b, m.floor) : null };
          for (const r of have.ramps) {
            m.obj.add(rampMesh(new THREE.Vector3(r.x, r.top, r.z), new THREE.Vector3(r.x + r.nx * grid.tile, r.bottom, r.z + r.nz * grid.tile), slab, rampMat));
            m.obj.children[m.obj.children.length - 1].name = 'ramp';
          }
          if (have.ramps.length) { m.obj.updateMatrix(); const inv = m.obj.matrix.clone().invert(); // ramps were placed in world metres
            m.obj.children.filter((c) => c.name === 'ramp').forEach((c) => c.applyMatrix4(inv)); }
          const crates = blueprints[b.type].crates;
          if (holds > 0 && crates && b.built >= 1) { have.crates = crateStack(BUILDING_LOOK.floor, crates, unit, crateMat, bandMat, skip.crates); m.obj.add(have.crates.obj); }
          group.add(have.obj);
          drawn.set(b.id, have);
        }
        have.b = b;
        const on = b.built >= 1 && power.has(b.id);
        if (on) lit++;
        setLamp(have.obj.getObjectByName('lamp')!, on);
        have.crates?.count(cratesShown(blueprints[b.type], b));
        const s = have.obj.getObjectByName('scaffold');
        if (s) s.scale.y = Math.max(0.02, b.built) * BUILDING_LOOK.height;
      }
      for (const [id, d] of drawn) if (!seen.has(id)) { drop(d.obj); drawn.delete(id); cut.forget(id); }
      const ck = pw.cables.map((c) => `${c.from}>${c.to}:${c.ax},${c.az},${c.bx},${c.bz},${drawn.get(c.from)?.floor},${drawn.get(c.to)?.floor}`).join(';');
      if (ck !== cableKey) {
        cableKey = ck;
        for (const c of [...cables.children]) { cables.remove(c); (c as THREE.Mesh).geometry.dispose(); }
        const top = (id: number): number => (drawn.get(id)?.floor ?? 0) + wallOf(buildings.find((b) => b.id === id)?.type ?? '') - 0.15;
        for (const c of pw.cables) cables.add(cableMesh(new THREE.Vector3(grid.x0 + c.ax * grid.tile, top(c.from), grid.z0 + c.az * grid.tile),
          new THREE.Vector3(grid.x0 + c.bx * grid.tile, top(c.to), grid.z0 + c.bz * grid.tile), cableMat));
      }
    },
    frame(dt, at, forward) {
      const t = tileOf(grid, at.x, at.z), list = [...drawn.values()].map((d) => d.b);
      cut.update(dt, cfg, list, t.tx, t.tz, forward, (id) => drawn.get(id)?.obj.getObjectByName('shell') ?? null, showLevel, at.level ?? 0);
      for (const d of drawn.values()) {
        if (d.hatch) { // the hatch shows with the floor it is cut in
          const up = drawnAt(d.b.ladder!.tx, d.b.ladder!.tz, 1);
          d.hatch.visible = !!up && cut.floor(up.b.id) >= 0.5;
        }
        if (!levelOf(d.b)) continue; // an upper piece faded away takes its lamp and crates with it
        const gone = cut.floor(d.b.id) < 0.5;
        for (const c of d.obj.children) if (c.name !== 'shell') c.visible = !gone && (c.name !== 'lamp' || d.b.built >= 1);
      }
    },
    upperHit(rayAt) {
      for (const d of drawn.values()) {
        if (!levelOf(d.b) || d.b.built < 1 || cut.floor(d.b.id) < 0.5) continue;
        const p = rayAt(d.floor), f = footprint(blueprints[d.b.type], d.b.rot);
        if (!p) continue;
        const t = tileOf(grid, p.x, p.z);
        if (t.tx >= d.b.tx && t.tz >= d.b.tz && t.tx < d.b.tx + f.w && t.tz < d.b.tz + f.d) return p;
      }
      return null;
    },
    level(l) { showLevel = l; },
    upperY: (tx, tz, w, d, near = 0) => topsUnder(tx, tz, w, d, near),
    floorAt: floorUnder,
    footprints: () => [...drawn.values()].map(({ b }) => {
      const f = footprint(blueprints[b.type], b.rot), x0 = grid.x0 + b.tx * grid.tile, z0 = grid.z0 + b.tz * grid.tile;
      return [x0, z0, x0 + f.w * grid.tile, z0 + f.d * grid.tile] as [number, number, number, number];
    }),
    ghost(gh) {
      const js = gh?.joints ?? [];
      while (glows.length < js.length) { const m = new THREE.Mesh(bar, glowMat); m.renderOrder = 3; glows.push(m); group.add(m); }
      glows.forEach((m, i) => { m.visible = !!gh && i < js.length; });
      ghostSlab.visible = ghostLegs.visible = false;
      if (!gh || !blueprints[gh.type]) { if (ghostObj) ghostObj.visible = false; tint.visible = false; return; }
      const gf = footprint(blueprints[gh.type], gh.rot), upper = (gh.level ?? 0) > 0;
      const groundY = footprintPose(grid, gh.tx, gh.tz, gf.w, gf.d).y;
      const upY = upper ? topsUnder(gh.tx, gh.tz, gf.w, gf.d) ?? groundY + BUILDING_LOOK.floor + BUILDING_LOOK.wall : null;
      js.forEach((o, i) => edgeAt(o, (upY ?? groundY) + BUILDING_LOOK.floor + 0.1, glows[i]));
      if (gh.type !== ghostType) {
        if (ghostObj) group.remove(ghostObj);
        ghostObj = faded(model(gh.type), BUILD_LOOK.ghost);
        ghostObj.name = 'ghost';
        ghostType = gh.type;
        group.add(ghostObj);
      }
      const f = footprint(blueprints[gh.type], gh.rot);
      place(ghostObj!, gh.tx, gh.tz, f.w, f.d, gh.rot);
      if (upY !== null) ghostObj!.position.y = upY;
      if (gh.y !== undefined) ghostObj!.position.y = gh.y;
      ghostObj!.visible = true;
      drapeTint(gh.tx, gh.tz, f.w, f.d, gh.y ?? (upY === null ? null : upY + BUILDING_LOOK.floor));
      const lk = upY === null && gh.y === undefined ? `${gh.tx},${gh.tz},${f.w},${f.d}` : '';
      if (lk !== ghostLegKey) {
        ghostLegKey = lk;
        const sup = lk ? supportFor(grid, slopes, gh.tx, gh.tz, f.w, f.d) : null, geo = sup && legsGeometry(grid, sup, gh.tx, gh.tz, f.w, f.d);
        ghostLegs.geometry.dispose();
        ghostLegs.geometry = geo ?? new THREE.BufferGeometry();
        ghostLegCount = geo ? sup!.legs.length : 0;
        if (sup) { const depth = sup.fill + 0.3; ghostSlab.scale.set(f.w * grid.tile - 0.2, depth, f.d * grid.tile - 0.2); ghostSlab.position.set(ghostObj!.position.x, sup.floor - depth, ghostObj!.position.z); }
      }
      ghostSlab.visible = !!lk && ghostSlab.scale.y > 0.31;
      ghostLegs.visible = ghostLegCount > 0;
      tint.material = gh.ok ? okMat : badMat;
      tint.visible = true;
    },
    doorGhost(dg) {
      doorObj.visible = !!dg;
      if (!dg) return;
      const x = grid.x0 + (dg.tx + 0.5) * grid.tile, z = grid.z0 + (dg.tz + 0.5) * grid.tile, d = floorUnder(x, z, dg.level);
      edgeAt(dg, (d ?? groundAt(grid, x, z)) + (dg.window ? BUILDING_LOOK.sill : 0), doorObj);
      doorObj.scale.set(dg.window ? 0.9 : 1, dg.window ? (BUILDING_LOOK.head - BUILDING_LOOK.sill) / 2.2 : 1, 1);
      (doorObj.children[0] as THREE.Mesh).material = dg.ok ? okMat : badMat;
    },
    grid(at) {
      gridLines.visible = !!at;
      if (!at) return;
      buildGrid(Math.floor((at.x - grid.x0) / grid.tile), Math.floor((at.z - grid.z0) / grid.tile));
    },
    pieceObj: (id) => drawn.get(id)?.obj ?? null,
    info: () => ({
      buildings: drawn.size, unfinished: [...drawn.values()].filter((d) => d.obj.getObjectByName('scaffold')).length,
      ghost: !!ghostObj?.visible, gridSegments: gridLines.visible ? gridSegments : 0, lit,
      open: [...drawn.values()].reduce((n, d) => n + d.fills.flat().filter((f) => f === 'open').length, 0),
      doors: [...drawn.values()].reduce((n, d) => n + d.fills.flat().filter((f) => f === 'door').length, 0),
      ghostJoints: glows.filter((m) => m.visible).length, doorGhost: doorObj.visible, cutaway: cut.faded(),
      cables: cables.children.length, ramps: [...drawn.values()].reduce((n, d) => n + d.ramps.length, 0),
      crates: [...drawn.values()].reduce((n, d) => n + (d.crates?.obj.children.filter((c) => c.visible).length ?? 0), 0),
      upper: [...drawn.values()].filter((d) => levelOf(d.b) > 0).length,
      covered: [...drawn.values()].filter((d) => d.covered).length, level: showLevel,
      ladders: [...drawn.values()].filter((d) => d.hatch).length, hatches: [...drawn.values()].filter((d) => d.hatch?.visible).length,
      windows: [...drawn.values()].reduce((n, d) => n + d.fills.flat().filter((f) => f === 'window').length, 0),
      legs: [...drawn.values()].reduce((n, d) => n + (d.obj.userData.legs ?? 0), 0), ghostLegs: ghostLegs.visible ? ghostLegCount : 0,
    }),
  };
  return view;
}
