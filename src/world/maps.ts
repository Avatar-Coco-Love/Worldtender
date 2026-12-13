// § maps: the map recipes in src/data/maps, baked once on first use (a few ms).
import { bakeMap, type GameMap, type MapRecipe } from './map-load';
import test from '../data/maps/test.json';

const RECIPES: Record<string, MapRecipe> = { test: test as unknown as MapRecipe };
const baked = new Map<string, GameMap>();

/** The baked map `id` (the same object on every call). */
export function loadMap(id = 'test'): GameMap {
  let m = baked.get(id);
  if (!m) {
    const r = RECIPES[id];
    if (!r) throw new Error(`no map "${id}"`);
    m = bakeMap(r);
    baked.set(id, m);
  }
  return m;
}

export const recipeOf = (id: string): MapRecipe | undefined => RECIPES[id];
