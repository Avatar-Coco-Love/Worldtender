// § node marks (Build 29, B-018 and B-019): one flat, soft disc on the ground under every resource node, drawn as a
// single InstancedMesh with a small shader. At the overview a cream glow under each node that still holds something
// says "you can gather this" (it fades out as you zoom in, where the models read on their own). Under a node that is
// not full, a thin ring fills round like a clock as it regrows, at every zoom, so an emptied node never looks like
// just a pebble. Each disc is tilted to the slope it sits on.
import * as THREE from 'three';
import { groundAt, type Grid } from '../sim/grid';
import type { ResourceNode } from '../sim/gather';

/** Look numbers (Claude-led picks, Build 29): disc radius (m), lift off the ground (m), the zoom range the overview
 * glow fades over, glow and ring strength, the ring's band (share of the radius) and colours. */
export const NODE_MARK = {
  radius: 1.3, lift: 0.04, fadeFrom: 0.2, fadeTo: 0.55, glow: 0.7, ring: 0.95,
  ringInner: 0.62, ringOuter: 0.72, glowColor: 0xfff1cf, ringColor: 0xa8f0b0, ringBack: 0xffffff,
};

/** Overview glow strength (0–1) for a zoom (0 overview … 1 close). */
export function glowFor(zoom: number): number {
  const t = Math.min(1, Math.max(0, (zoom - NODE_MARK.fadeFrom) / (NODE_MARK.fadeTo - NODE_MARK.fadeFrom)));
  return 1 - t * t * (3 - 2 * t);
}

/** What a node's disc shows: `mark` 1 when it holds anything (the glow), `regrow` how far it has grown back toward
 * full (0–1, counting the unit under way), or -1 when it is full (no ring). */
export function markOf(n: ResourceNode, regrowSeconds: number): { mark: number; regrow: number } {
  if (n.max <= 0 || n.amount >= n.max) return { mark: n.amount > 0 ? 1 : 0, regrow: -1 };
  const part = regrowSeconds > 0 ? Math.min(1, n.regrow / regrowSeconds) : 0;
  return { mark: n.amount > 0 ? 1 : 0, regrow: Math.min(1, (n.amount + part) / n.max) };
}

const VERT = /* glsl */ `
attribute vec2 aMark;
varying vec2 vUv;
varying vec2 vMark;
void main() {
  vUv = uv * 2.0 - 1.0;
  vMark = aMark;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}`;

const FRAG = /* glsl */ `
uniform float uGlow;
uniform float uRingAlpha;
uniform vec3 uGlowColor;
uniform vec3 uRingColor;
uniform vec3 uRingBack;
uniform vec2 uBand;
varying vec2 vUv;
varying vec2 vMark;
void main() {
  float r = length(vUv);
  if (r > 1.0) discard;
  // the glow: a soft disc with a slightly brighter edge
  float glow = (1.0 - smoothstep(0.35, 1.0, r)) * 0.55 + smoothstep(0.7, 0.86, r) * (1.0 - smoothstep(0.86, 1.0, r)) * 0.45;
  float a = glow * uGlow * vMark.x;
  vec3 col = uGlowColor;
  // the regrow ring: a band filled clockwise from the top (as seen from above) up to vMark.y
  if (vMark.y >= 0.0) {
    float w = fwidth(r);
    float band = smoothstep(uBand.x - w, uBand.x + w, r) * (1.0 - smoothstep(uBand.y - w, uBand.y + w, r));
    float turn = fract(atan(vUv.x, vUv.y) / 6.2831853 + 1.0);
    float filled = step(turn, vMark.y);
    vec3 ringCol = mix(uRingBack, uRingColor, filled);
    float ringA = band * uRingAlpha * mix(0.3, 1.0, filled);
    col = mix(col, ringCol, ringA / max(ringA + a * (1.0 - ringA), 1e-4));
    a = ringA + a * (1.0 - ringA);
  }
  if (a < 0.003) discard;
  gl_FragColor = vec4(col, a);
}`;

export interface NodeMarks {
  mesh: THREE.InstancedMesh;
  /** Refresh discs for nodes whose state changed; `zoom` sets the overview glow. */
  update(zoom: number): void;
  /** The [mark, regrow] pair last drawn for a node (tests). */
  drawn(id: number): [number, number];
  dispose(): void;
}

export function makeNodeMarks(grid: Grid, nodes: () => ResourceNode[], regrowSeconds: (type: string) => number): NodeMarks {
  const list = nodes();
  const geo = new THREE.PlaneGeometry(2, 2);
  geo.rotateX(-Math.PI / 2);
  const marks = new Float32Array(list.length * 2);
  const attr = new THREE.InstancedBufferAttribute(marks, 2);
  attr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aMark', attr);
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: {
      uGlow: { value: 1 }, uRingAlpha: { value: NODE_MARK.ring },
      uGlowColor: { value: new THREE.Color(NODE_MARK.glowColor) }, uRingColor: { value: new THREE.Color(NODE_MARK.ringColor) },
      uRingBack: { value: new THREE.Color(NODE_MARK.ringBack) }, uBand: { value: new THREE.Vector2(NODE_MARK.ringInner, NODE_MARK.ringOuter) },
    },
  });
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
  mesh.count = list.length;
  mesh.name = 'node marks';
  mesh.renderOrder = 1; // after the ground, before the see-through water
  // § placing: each disc sits on the ground under its node, tilted to the slope there (from the height either side).
  const o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3();
  const e = grid.tile * 0.5;
  for (const n of list) {
    const h = (x: number, z: number): number => groundAt(grid, x, z);
    nrm.set(h(n.x - e, n.z) - h(n.x + e, n.z), 2 * e, h(n.x, n.z - e) - h(n.x, n.z + e)).normalize();
    o.position.set(n.x, h(n.x, n.z) + NODE_MARK.lift, n.z);
    o.quaternion.setFromUnitVectors(up, nrm);
    o.scale.setScalar(NODE_MARK.radius);
    o.updateMatrix();
    mesh.setMatrixAt(n.id, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  marks.fill(-2); // nothing drawn yet: the first update writes every node
  return {
    mesh,
    update(zoom) {
      mat.uniforms.uGlow.value = glowFor(zoom) * NODE_MARK.glow;
      let dirty = false;
      for (const n of nodes()) {
        const m = markOf(n, regrowSeconds(n.type));
        const i = n.id * 2;
        // the ring moves in steps of 1/200, so a slow regrow rewrites the buffer only now and then
        const g = m.regrow < 0 ? -1 : Math.round(m.regrow * 200) / 200;
        if (marks[i] !== m.mark || marks[i + 1] !== g) { marks[i] = m.mark; marks[i + 1] = g; dirty = true; }
      }
      if (dirty) attr.needsUpdate = true;
    },
    drawn: (id) => [marks[id * 2], marks[id * 2 + 1]],
    dispose() { geo.dispose(); mat.dispose(); mesh.dispose(); },
  };
}
