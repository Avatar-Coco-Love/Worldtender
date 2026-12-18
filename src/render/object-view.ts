// § object view (Build 56, systems/base-freedom.md, D-128): the objects placed in rooms, each hung in its room's drawn
// group (render/building-view.ts `pieceObj`) at its cells, so it moves, turns and fades with the room. Unfinished ones
// are see-through; a lamp's globe glows while its room's link is powered. Build mode adds the ghost of a picked
// object over a tinted patch of cells (teal fits, amber hatched does not; never colour alone, D-025) and a teal patch
// under a selected one.
import * as THREE from 'three';
import { cellRect, objectSize, roomGrid, type PlacedObject } from '../sim/objects';
import type { BuildConfig, Building } from '../sim/build';
import { BUILDING_LOOK } from './building-models';
import { BUILD_LOOK, type BuildingView } from './building-view';
import { faded, hatchTexture } from './ghost-parts';
import { bulbMaterials, objectModel } from './object-models';

export interface ObjectGhost { host: number; kind: string; cx: number; cz: number; rot: number; ok: boolean }

export interface ObjectView {
  /** Match the drawn objects to the rooms' lists; `powered`: ids of powered pieces (lamps glow). */
  sync(buildings: Building[], powered: Set<number>): void;
  /** The ghost of a picked object, or null. */
  ghost(g: ObjectGhost | null): void;
  /** A teal patch under the selected object, or null. */
  select(id: number | null): void;
  /** Drawn counts (tests): objects, unfinished ones, lit lamps, ghost shown. */
  info(): { objects: number; unfinished: number; lit: number; ghost: boolean; selected: boolean };
}

/** Where an object's cells sit in its room's group: the centre (x, z) in room-local metres and the cells' size. */
function localPose(cfg: BuildConfig, b: Building, o: { kind: string; cx: number; cz: number; rot: number }):
  { x: number; z: number; w: number; d: number } | null {
  const rg = roomGrid(cfg, b), def = cfg.objects?.kinds[o.kind];
  if (!rg || !def) return null;
  const s = objectSize(def, o.rot), r = cellRect(rg, o.cx, o.cz, s.w, s.d);
  return { x: (r[0] + r[2]) / 2, z: (r[1] + r[3]) / 2, w: r[2] - r[0], d: r[3] - r[1] };
}

export function makeObjectView(cfg: BuildConfig, rooms: BuildingView): ObjectView {
  const models = new Map<string, THREE.Group>();
  const model = (kind: string): THREE.Group => {
    let m = models.get(kind);
    if (!m) { m = objectModel(kind); models.set(kind, m); }
    return m;
  };
  interface Drawn { key: string; obj: THREE.Group; parent: THREE.Object3D; lamp: THREE.Mesh | null }
  const drawn = new Map<number, Drawn>();
  let lit = 0, unfinished = 0;
  const place = (obj: THREE.Object3D, p: { x: number; z: number }, rot: number): void => {
    obj.position.set(p.x, BUILDING_LOOK.floor, p.z);
    obj.rotation.y = rot * (Math.PI / 2);
  };
  // § patches: a flat tint over cells (ghost: teal or amber hatched; selected: teal)
  const okMat = new THREE.MeshBasicMaterial({ color: BUILD_LOOK.ok, transparent: true, opacity: BUILD_LOOK.okAlpha, depthWrite: false });
  const badMat = new THREE.MeshBasicMaterial({ color: BUILD_LOOK.bad, map: hatchTexture(), transparent: true, opacity: BUILD_LOOK.badAlpha, depthWrite: false });
  const plate = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const patch = (): THREE.Mesh => { const m = new THREE.Mesh(plate, okMat); m.renderOrder = 2; m.visible = false; return m; };
  const ghostTint = patch(), selTint = patch();
  let ghostObj: THREE.Group | null = null, ghostKind = '', selected: number | null = null, buildingsNow: Building[] = [];
  const hang = (m: THREE.Object3D, b: Building | undefined): boolean => {
    const parent = b ? rooms.pieceObj(b.id) : null;
    if (!parent) { m.removeFromParent(); m.visible = false; return false; }
    if (m.parent !== parent) parent.add(m);
    return true;
  };
  const tintAt = (m: THREE.Mesh, p: { x: number; z: number; w: number; d: number }): void => {
    m.position.set(p.x, BUILDING_LOOK.floor + 0.02, p.z);
    m.scale.set(p.w, 1, p.d);
  };
  const view: ObjectView = {
    sync(buildings, powered) {
      buildingsNow = buildings;
      const seen = new Set<number>();
      lit = 0; unfinished = 0;
      for (const b of buildings) for (const o of b.objects ?? []) {
        const parent = rooms.pieceObj(b.id), pose = localPose(cfg, b, o);
        if (!parent || !pose) continue;
        seen.add(o.id);
        const done = o.built >= 1, key = `${o.kind},${o.cx},${o.cz},${o.rot},${done}`;
        let d = drawn.get(o.id);
        if (!d || d.key !== key || d.parent !== parent) {
          d?.obj.removeFromParent();
          const obj = done ? model(o.kind).clone() : faded(model(o.kind), BUILD_LOOK.ghost);
          obj.name = `object ${o.id}`;
          place(obj, pose, o.rot);
          parent.add(obj);
          d = { key, obj, parent, lamp: (obj.getObjectByName('bulb') as THREE.Mesh | undefined) ?? null };
          drawn.set(o.id, d);
        }
        if (!done) unfinished++;
        if (d.lamp && done) {
          const on = powered.has(b.id);
          d.lamp.material = on ? bulbMaterials().on : bulbMaterials().off;
          if (on) lit++;
        }
      }
      for (const [id, d] of drawn) if (!seen.has(id)) { d.obj.removeFromParent(); drawn.delete(id); }
      view.select(selected);
    },
    ghost(g) {
      if (!g) { ghostObj?.removeFromParent(); ghostTint.removeFromParent(); return; } // off the room: an upper room's fade shows its children
      const b = buildingsNow.find((q) => q.id === g.host), pose = b && localPose(cfg, b, g);
      if (!b || !pose) { view.ghost(null); return; }
      if (g.kind !== ghostKind) { ghostObj?.removeFromParent(); ghostObj = faded(model(g.kind), BUILD_LOOK.ghost); ghostObj.name = 'object ghost'; ghostKind = g.kind; }
      if (!hang(ghostObj!, b) || !hang(ghostTint, b)) return;
      place(ghostObj!, pose, g.rot);
      ghostObj!.visible = ghostTint.visible = true;
      tintAt(ghostTint, pose);
      ghostTint.material = g.ok ? okMat : badMat;
    },
    select(id) {
      selected = id;
      let at: { b: Building; o: PlacedObject } | null = null;
      for (const b of buildingsNow) for (const o of b.objects ?? []) if (o.id === id) at = { b, o };
      const pose = at && localPose(cfg, at.b, at.o);
      if (!at || !pose || !hang(selTint, at.b)) { selTint.removeFromParent(); return; }
      tintAt(selTint, pose);
      selTint.visible = true;
    },
    info: () => ({ objects: drawn.size, unfinished, lit, ghost: !!ghostObj?.parent && ghostObj.visible, selected: !!selTint.parent && selTint.visible }),
  };
  return view;
}
