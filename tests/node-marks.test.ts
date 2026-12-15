// § node marks (Build 29, B-018 and B-019): the overview glow under nodes that hold something, fading as you zoom in,
// and the regrow ring under nodes that are not full.
import { describe, expect, it } from 'vitest';
import { makeNodes, type GatherConfig } from '../src/sim/gather';
import { glowFor, makeNodeMarks, markOf } from '../src/render/node-marks';
import { groundAt } from '../src/sim/grid';
import { loadMap } from '../src/world/maps';
import { placeNodes } from '../src/world/nodes';
import resources from '../src/data/resources.json';
import * as THREE from 'three';

const GATHER: GatherConfig = { nodes: resources.nodes, pack: resources.pack, reach: resources.reach, standOff: resources.standOff };

describe('node marks', () => {
  it('the glow is full at the overview, gone up close, and never grows as you zoom in', () => {
    expect(glowFor(0)).toBe(1);
    expect(glowFor(1)).toBe(0);
    for (let z = 0; z < 1; z += 0.05) expect(glowFor(z + 0.05)).toBeLessThanOrEqual(glowFor(z));
  });
  it('a full node glows with no ring; a used one glows with a ring; an empty one shows only the ring, filling as it regrows', () => {
    const n = { id: 0, type: 'stone', x: 0, z: 0, amount: 4, max: 4, regrow: 0 };
    expect(markOf(n, 40)).toEqual({ mark: 1, regrow: -1 });
    expect(markOf({ ...n, amount: 2 }, 40)).toEqual({ mark: 1, regrow: 0.5 });
    expect(markOf({ ...n, amount: 0 }, 40)).toEqual({ mark: 0, regrow: 0 });
    expect(markOf({ ...n, amount: 0, regrow: 20 }, 40).regrow).toBeCloseTo(0.125, 9);
  });
  it('every node gets a disc on the ground under it; emptying and regrowing a node updates its disc', () => {
    const map = loadMap('test');
    const nodes = makeNodes(placeNodes(map), GATHER);
    const marks = makeNodeMarks(map.grid, () => nodes, (t) => GATHER.nodes[t].regrowSeconds);
    marks.update(0);
    expect(marks.mesh.count).toBe(nodes.length);
    const m = new THREE.Matrix4(), p = new THREE.Vector3();
    for (const n of nodes.slice(0, 20)) {
      marks.mesh.getMatrixAt(n.id, m);
      p.setFromMatrixPosition(m);
      expect(Math.hypot(p.x - n.x, p.z - n.z)).toBeLessThan(1e-4);
      expect(p.y - groundAt(map.grid, n.x, n.z)).toBeGreaterThan(0);
      expect(marks.drawn(n.id)).toEqual([1, -1]);
    }
    const n = nodes[3], secs = GATHER.nodes[n.type].regrowSeconds;
    n.amount = 0;
    marks.update(1);
    expect(marks.drawn(n.id)).toEqual([0, 0]);
    n.regrow = secs / 2;
    marks.update(1);
    expect(marks.drawn(n.id)[1]).toBeCloseTo(0.5 / n.max, 2);
    marks.dispose();
  });
});
