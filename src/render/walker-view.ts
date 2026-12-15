// § walker view: draws a walking player (D-060). The explorer turns smoothly to face where it walks and bobs a
// little with each stride; a ring marks the tapped destination; a soft ring under the explorer keeps it findable
// at the overview, where it is only a few pixels tall. Numbers in `src/data/movement.json` ("look").
import * as THREE from 'three';
import { groundAt, type Grid } from '../sim/grid';
import { smoothstep } from '../world/noise';
import movement from '../data/movement.json';

export const LOOK = movement.look;

/** What render needs of a player this frame (position already blended between ticks). */
export interface WalkerPose {
  x: number;
  z: number;
  heading: number;
  moving: boolean;
  /** `y`: the floor height there when it is a building's floor (the ring lies flat on it). */
  target: { x: number; z: number; y?: number | null } | null;
}

export interface WalkerView {
  /** The rings (added to the scene once; the explorer model is passed to `update`). */
  group: THREE.Group;
  /** The explorer's facing as drawn (radians; tests read it). */
  heading(): number;
  /** `floor`: the floor height under the explorer inside a building, if any (it stands on it). */
  update(explorer: THREE.Object3D, pose: WalkerPose, dt: number, zoom: number, floor?: number | null): void;
  dispose(): void;
}

const LIFT = 0.06;

/** A flat ring that follows the ground's shape around its centre. */
function makeRing(inner: number, outer: number, color: number, opacity: number): THREE.Mesh {
  const geo = new THREE.RingGeometry(inner, outer, 40, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  });
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 2;
  m.userData.base = Float32Array.from(geo.attributes.position.array as Float32Array);
  return m;
}

/** Place a ring at (x, z), its vertices lifted onto the ground, or flat at height `flat` (a floor, M3 step 5b). */
function conform(ring: THREE.Mesh, g: Grid, x: number, z: number, scale = 1, flat: number | null = null): void {
  const base = ring.userData.base as Float32Array;
  const pos = ring.geometry.attributes.position as THREE.BufferAttribute;
  const y0 = flat ?? groundAt(g, x, z);
  for (let i = 0; i < pos.count; i++) {
    const vx = base[i * 3] * scale, vz = base[i * 3 + 2] * scale;
    pos.setXYZ(i, vx, (flat ?? groundAt(g, x + vx, z + vz)) - y0 + LIFT, vz);
  }
  pos.needsUpdate = true;
  ring.geometry.computeBoundingSphere();
  ring.position.set(x, y0, z);
}

/** Height jumps under this (metres) are followed at once (slopes); bigger ones ease at this rate per second. */
const STEP_SNAP = 0.12, STEP_RATE = 14;

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** `facing0`: the way the explorer faces before its first step. */
export function makeWalkerView(grid: Grid, facing0: number): WalkerView {
  const group = new THREE.Group();
  const dest = makeRing(LOOK.ringRadius * 0.72, LOOK.ringRadius, 0xfff6e0, 0.85);
  const halo = makeRing(LOOK.overviewRingRadius * 0.55, LOOK.overviewRingRadius, 0xffffff, 0.5);
  dest.visible = false;
  group.add(dest, halo);
  let shown = facing0, aim = facing0, phase = 0, bob = 0, time = 0;
  let standY = NaN; // eased height: a step up onto a floor or a ramp climbs over about 0.2 s instead of popping
  let lastX = NaN, lastZ = NaN, haloX = NaN, haloZ = NaN, destKey = '', haloY: number | null = null;
  return {
    group,
    heading: () => shown,
    update(explorer, pose, dt, zoom, floor) {
      time += dt;
      if (pose.moving) aim = pose.heading;
      shown = wrap(shown + wrap(aim - shown) * (1 - Math.exp(-LOOK.turnRate * dt)));
      const moved = Number.isNaN(lastX) ? 0 : Math.hypot(pose.x - lastX, pose.z - lastZ);
      if (pose.moving) { phase += (moved / LOOK.stride) * Math.PI; bob = Math.abs(Math.sin(phase)) * LOOK.bobHeight; }
      else bob *= Math.exp(-10 * dt);
      const want = Math.max(groundAt(grid, pose.x, pose.z), floor ?? -Infinity);
      standY = Number.isNaN(standY) || Math.abs(standY - want) < STEP_SNAP ? want : want + (standY - want) * Math.exp(-STEP_RATE * dt);
      explorer.position.set(pose.x, standY + bob, pose.z);
      explorer.rotation.y = shown;

      const haloOpacity = 0.5 * (1 - smoothstep(0, 0.5, zoom));
      halo.visible = haloOpacity > 0.01;
      (halo.material as THREE.MeshBasicMaterial).opacity = haloOpacity;
      const flat = floor != null && floor > groundAt(grid, pose.x, pose.z) + 0.05 ? floor : null; // on a floor: lie flat on it
      if (halo.visible && (Math.hypot(pose.x - haloX, pose.z - haloZ) > 0.005 || flat !== haloY) || Number.isNaN(haloX)) {
        conform(halo, grid, pose.x, pose.z, 1, flat);
        haloY = flat;
        haloX = pose.x; haloZ = pose.z;
      }
      lastX = pose.x; lastZ = pose.z;

      dest.visible = pose.target !== null;
      if (pose.target) {
        const key = `${pose.target.x},${pose.target.z},${pose.target.y}`;
        if (key !== destKey) { destKey = key; time = 0; }
        if (time < 1.5) conform(dest, grid, pose.target.x, pose.target.z, 1 + 0.25 * Math.exp(-time * 4) * Math.cos(time * 9), pose.target.y ?? null);
      } else destKey = '';
    },
    dispose() {
      for (const r of [dest, halo]) { r.geometry.dispose(); (r.material as THREE.Material).dispose(); }
    },
  };
}
