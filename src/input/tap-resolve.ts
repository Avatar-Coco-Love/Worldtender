// § tap resolve (Build 49, D-118): builds the forgiving-tap targets from the game and the view each tap. The picking
// itself is pure (input/tap-targets.ts); this file only turns the ladder, the doorways and the nodes into screen
// points, and the base's pieces into boxes for a tap on a wall or roof (B-040).
import * as THREE from 'three';
import type { GameState, World } from '../sim/state';
import { footprint, levelOf, type BuildConfig } from '../sim/build';
import { doorways } from '../sim/actions';
import { pieceAt } from '../sim/storage';
import { floorOf } from '../sim/walk';
import { groundAt, tileCentre } from '../sim/grid';
import { ladderAt } from '../sim/path';
import type { SceneHandle } from '../render/scene';
import type { NodeView } from '../render/node-view';
import { BUILDING_LOOK } from '../render/building-models';
import { nearestTarget, snapRadius, tapInside, type Box, type ScreenTarget, type SnapConfig } from './tap-targets';

export interface TouchConfig {
  snap: SnapConfig; ladderHeights: number[]; ladderHeightsUp: number[]; doorHeight: number; roomInset: number; actionReach: number;
}
type Snapped = { node: number } | { x: number; z: number; level?: number };

export interface TapDeps {
  state: GameState; world: World & { build: BuildConfig }; view: SceneHandle; nodes: NodeView;
  /** Floor height under (x, z) on floor `level` inside a finished piece, or null (render/building-view.ts). */
  floorAt(x: number, z: number, level?: number): number | null;
  touch: TouchConfig; pickPx: number;
}

export function makeTapResolver(d: TapDeps): {
  snap(cx: number, cy: number, pointerType: string): Snapped | null;
  /** The plain node pick's radius at a tap: `pickPx`, never more than `maxMetres` of ground there (B-042). */
  nodePx(cx: number, cy: number): number;
  roomPoint(cx: number, cy: number): { x: number; z: number } | null;
} {
  const { state, world, view } = d, g = world.grid, v = new THREE.Vector3();
  /** A world point on screen (CSS px), or null behind the camera. */
  const screen = (x: number, y: number, z: number): { x: number; y: number } | null => {
    v.set(x, y, z).project(view.camera);
    if (v.z > 1) return null;
    const r = view.renderer.domElement.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  };
  const pts = (x: number, z: number, y0: number, hs: number[]): { x: number; y: number }[] =>
    hs.map((h) => screen(x, y0 + h, z)).filter((p): p is { x: number; y: number } => !!p);

  /** CSS px that one metre across the screen spans where the tap meets the ground (Infinity: it meets none). */
  const pxPerMetre = (cx: number, cy: number): number => {
    const p = view.groundPoint(cx, cy);
    if (!p) return Infinity;
    const y = d.floorAt(p.x, p.z) ?? groundAt(g, p.x, p.z), f = view.forward(); // right = (−forward.z, forward.x)
    const a = screen(p.x, y, p.z), b = screen(p.x - f.z, y, p.z + f.x);
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : Infinity;
  };

  const nodePx = (ppm: number): number => Math.min(d.pickPx, ppm * (d.touch.snap.maxMetres ?? Infinity));

  function targets(): ScreenTarget<Snapped>[] {
    const me = state.players[0], floor = floorOf(me), out: ScreenTarget<Snapped>[] = [];
    const here = pieceAt(g, world.build, state.buildings, me.x, me.z, floor);
    // the ladder, only from inside (from outside the walls hide it); a tap on it climbs (as before, M3 step 5b)
    if (here) for (const b of state.buildings) {
      const l = b.ladder;
      if (!l || levelOf(b) || b.built < 1 || !ladderAt(g, l.tx, l.tz)) continue;
      const c = tileCentre(g, l.tx, l.tz), y = d.floorAt(c.x, c.z, floor) ?? groundAt(g, c.x, c.z);
      out.push({ points: pts(c.x, c.z, y, floor ? d.touch.ladderHeightsUp : d.touch.ladderHeights), what: { ...c, level: 1 - floor } });
    }
    // the doorways on the ground floor: from outside a tap goes in, from inside that piece out
    if (!floor) for (const w of doorways(state, world)) {
      if (here && here.id !== w.id) continue;
      const y = d.floorAt(w.inside.x, w.inside.z, 0) ?? groundAt(g, w.edge.x, w.edge.z);
      out.push({ points: pts(w.edge.x, w.edge.z, y, [d.touch.doorHeight]), what: here ? w.outside : w.inside });
    }
    return out;
  }

  return {
    snap(cx, cy, pointerType) {
      const ppm = pxPerMetre(cx, cy), r = snapRadius(d.touch.snap, pointerType, ppm), best = nearestTarget(cx, cy, targets(), r);
      // a node: at least the old pickPx close up, never more ground than the snap (B-042); its drawn size still counts
      const node = d.nodes.pickHit(view.camera, view.renderer.domElement, cx, cy, Math.max(r, nodePx(ppm)));
      if (node && (!best || node.d < best.d)) return { node: node.id };
      return best ? best.what : null;
    },
    nodePx: (cx, cy) => nodePx(pxPerMetre(cx, cy)),
    roomPoint(cx, cy) {
      const me = state.players[0];
      // inside, the cutaway shows the floor: taps land where they look (the old way)
      if (pieceAt(g, world.build, state.buildings, me.x, me.z, floorOf(me))) return null;
      // the tap's ray: from the camera through the tapped pixel (t = 1 at the unprojected point; only order matters)
      const r = view.renderer.domElement.getBoundingClientRect(), cam = view.camera.position;
      v.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1, 0.5).unproject(view.camera);
      const o = { x: cam.x, y: cam.y, z: cam.z }, dir = { x: v.x - cam.x, y: v.y - cam.y, z: v.z - cam.z };
      const ground = view.groundPoint(cx, cy);
      const groundT = ground && Math.abs(dir.y) > 1e-9 ? (groundAt(g, ground.x, ground.z) - o.y) / dir.y : Infinity;
      const boxes: Box[] = [];
      for (const b of state.buildings) {
        const bp = world.build.blueprints[b.type];
        if (levelOf(b) || b.built < 1 || !bp?.openings?.length) continue; // rooms and corridors (not a beacon or tap)
        const f = footprint(bp, b.rot), x0 = g.x0 + b.tx * g.tile, z0 = g.z0 + b.tz * g.tile, x1 = x0 + f.w * g.tile, z1 = z0 + f.d * g.tile;
        const floor = d.floorAt((x0 + x1) / 2, (z0 + z1) / 2, 0) ?? groundAt(g, (x0 + x1) / 2, (z0 + z1) / 2);
        const up = state.buildings.some((u) => { // a finished upper piece over it makes it taller
          const uf = levelOf(u) && u.built >= 1 && footprint(world.build.blueprints[u.type], u.rot);
          return !!uf && u.tx < b.tx + f.w && u.tz < b.tz + f.d && u.tx + uf.w > b.tx && u.tz + uf.d > b.tz;
        });
        boxes.push({ x0, z0, x1, z1, y0: floor - 1, y1: floor + BUILDING_LOOK.height * (up ? 2 : 1), floor });
      }
      const hit = tapInside(o, dir, boxes, groundT, d.touch.roomInset);
      return hit && { x: hit.x, z: hit.z };
    },
  };
}
