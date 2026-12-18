// § base catalogue (Build 53, D-124): every blueprint gets a card on the page built from the data, with plain lines
// for what it does, size, cost, inside and where it goes; the Random base recipe reads from prefabs.json; the page is
// self-contained (no fetch outside its own folder). A piece left out is caught (proved on a page missing one).
import { describe, expect, it } from 'vitest';
import blueprints from '../src/data/blueprints.json';
import prefabs from '../src/data/prefabs.json';
import objectsData from '../src/data/objects.json';
import { PLACES, catalogueHtml, missingObjects, missingPieces, objectFacts, pieceFacts, recipeLines } from '../tools/catalogue-page.mjs';

type Bps = Record<string, { label: string; [k: string]: unknown }>;
const bps = blueprints.blueprints as unknown as Bps;
const kinds = Object.keys(bps);
let objKinds = Object.keys(objectsData.kinds);
const page = (only = kinds, data: Bps = bps): string => catalogueHtml({
  pieces: only.map((k) => ({ ...pieceFacts(k, data[k], { tile: 2, powerReach: blueprints.powerReach }), img: `pieces/${k}.png` })),
  bases: [{ img: 'bases/base-1-outside.jpg', caption: 'Random base 1' }],
  recipe: recipeLines(prefabs, Object.fromEntries(kinds.map((k) => [k, bps[k].label]))), version: '0.0.0', date: '2026-12-17',
  objects: objKinds.map((k) => ({ ...objectFacts(k, objectsData.kinds[k as keyof typeof objectsData.kinds], objectsData), img: `pieces/obj-${k}.png` })),
});

describe('base catalogue page', () => {
  it('every blueprint in blueprints.json has a card and a where-it-goes line', () => {
    expect(missingPieces(bps, page())).toEqual([]);
    for (const k of kinds) expect(PLACES[k as keyof typeof PLACES], k).toBeTruthy();
  });

  it('a piece left out, or a new blueprint with no line, is caught', () => {
    expect(missingPieces(bps, page(kinds.filter((k) => k !== 'tap')))).toEqual(['tap']);
    const more: Bps = { ...bps, hatch: { label: 'Hatch', size: [1, 1], cost: { metal: 1 }, part: true } };
    expect(missingPieces(more, page([...kinds, 'hatch'], more))).toEqual(['hatch']);
  });

  it('every object in objects.json has a card (Build 56), and one left out is caught', () => {
    expect(missingObjects(objectsData.kinds, page())).toEqual([]);
    const water = objectFacts('waterUnit', objectsData.kinds.waterUnit, objectsData);
    expect(water.does.join(' ')).toMatch(/Refills your water.*1.5/);
    expect(water.cost).toBe('3 metal, 1 stone');
    objKinds = objKinds.filter((k) => k !== 'lamp');
    expect(missingObjects(objectsData.kinds, page())).toEqual(['lamp']);
    objKinds = Object.keys(objectsData.kinds);
  });

  it('the lines come from the data', () => {
    const shelter = pieceFacts('shelter', bps.shelter, { tile: 2, powerReach: 12 });
    expect(shelter.does.join(' ')).toMatch(/An empty room: objects go on its floor/);
    expect(shelter.cost).toBe('8 stone, 4 fibre');
    const storage = pieceFacts('storage', bps.storage, { tile: 2, powerReach: 12 });
    expect(storage.does.join(' ')).toMatch(/up to 120 units/);
    expect(storage.inside.filter((l) => /stack of boxes/.test(l))).toHaveLength(3);
    expect(storage.inside.some((l) => /6 crates/.test(l))).toBe(true);
    expect(pieceFacts('power', bps.power, { tile: 2, powerReach: 12 }).does.join(' ')).toMatch(/Makes 10 power.*12 m/);
    expect(pieceFacts('beacon', bps.beacon, { tile: 2, powerReach: 12 }).does.join(' ')).toMatch(/field 10 m/);
    const lines = recipeLines(prefabs, { shelter: 'Shelter', power: 'Power unit', corridor: 'Corridor', storage: 'Storage room' }).join(' ');
    expect(lines).toMatch(/8 to 16 m/);
    expect(lines).toMatch(/1 to 3 corridors/);
  });

  it('is self-contained: no outside address, pictures from its own folder', () => {
    const html = page();
    expect(html).not.toMatch(/(src|href)=["']?(https?:)?\/\//);
    expect(html).toContain('New:</strong> rooms start empty and you place objects in them (D-128).');
    expect([...html.matchAll(/src="([^"]+)"/g)].every((m) => /^(pieces|bases)\//.test(m[1]))).toBe(true);
  });
});
