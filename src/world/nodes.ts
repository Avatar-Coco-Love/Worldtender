// § node placement (M3 step 1, D-072): where resource nodes lie, chunk by chunk, from the map recipe's `nodes`
// rules. Pure and seeded like world/scatter.ts: each rule has its own salt and each chunk its own stream, and every
// draw happens whether or not a spot is kept, so one rejected spot never moves another.
import { chunkBounds, chunkCount, groundAt, slopeAt } from '../sim/grid';
import type { NodeSpot } from '../sim/gather';
import type { GameMap } from './map-load';
import { makeRng } from './noise';

/** Placement limits shared by every kind (metres): clear of the spawn, and apart from each other. */
export const NODE_PLACE = { clearSpawn: 5, apart: 3 };

/** Node spots in chunk `c` for every rule, in rule order, kept `apart` within the chunk (so chunks stay independent). */
export function placeNodesInChunk(map: GameMap, c: number): NodeSpot[] {
  const { grid: g, recipe, spawn } = map;
  const b = chunkBounds(g, c), out: NodeSpot[] = [];
  for (const rule of recipe.nodes) {
    const rnd = makeRng(recipe.seed, rule.salt * 1000 + c);
    for (let k = 0; k < rule.perChunk; k++) {
      const x = g.x0 + (b.tx0 + rnd() * (b.tx1 - b.tx0)) * g.tile, z = g.z0 + (b.tz0 + rnd() * (b.tz1 - b.tz0)) * g.tile;
      if (groundAt(g, x, z) < recipe.waterLevel + rule.aboveWater) continue;
      if (slopeAt(g, x, z) > rule.maxSlope) continue;
      if (Math.hypot(x - spawn.x, z - spawn.z) < NODE_PLACE.clearSpawn) continue;
      if (out.some((s) => Math.hypot(s.x - x, s.z - z) < NODE_PLACE.apart)) continue;
      out.push({ type: rule.type, x, z });
    }
  }
  return out;
}

/** Every node spot on the map, chunk by chunk (the order is each node's id). */
export function placeNodes(map: GameMap): NodeSpot[] {
  const all: NodeSpot[] = [];
  for (let c = 0; c < chunkCount(map.grid); c++) all.push(...placeNodesInChunk(map, c));
  return all;
}
