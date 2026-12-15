// § layout memo (Audit 30): joints and power were found afresh 4–5 times a frame (render, HUD, cutaway), each pass
// O(n²) in pieces (1.1 ms a frame at 100 pieces on a desktop CPU). The same answer now comes back while the layout is
// unchanged, and a fresh one as soon as a piece finishes, moves, turns or goes.
import { describe, expect, it } from 'vitest';
import { jointsOf, linksOf } from '../src/sim/modules';
import { powerOf } from '../src/sim/power';
import type { Building, BuildConfig } from '../src/sim/build';
import blueprints from '../src/data/blueprints.json';

const BUILD = blueprints as unknown as BuildConfig;
const piece = (id: number, type: string, tx: number, tz: number, built = 1): Building =>
  ({ id, type, tx, tz, rot: 0, built, paid: {}, doors: [...(BUILD.blueprints[type].doors ?? [])] });
/** Power unit, a corridor south of it (joined at the power unit's south opening), a shelter south of that. */
const base = (): Building[] => [piece(1, 'shelter', 10, 4), piece(2, 'corridor', 11, 7), piece(3, 'power', 10, 10)];

describe('layout memo', () => {
  it('gives the same answer back while nothing changes', () => {
    const bs = base();
    expect(powerOf(BUILD, bs, 2)).toBe(powerOf(BUILD, bs, 2));
    expect(jointsOf(BUILD, bs)).toBe(jointsOf(BUILD, bs));
    expect(jointsOf(BUILD, base(), false)).toBe(jointsOf(BUILD, base(), false)); // same layout, new objects
  });

  it('finds afresh when a piece finishes, moves, turns or goes', () => {
    const bs = base();
    expect([...powerOf(BUILD, bs, 2).powered].sort()).toEqual([1, 2, 3]);
    expect(linksOf(BUILD, bs).get(1)).toBe(linksOf(BUILD, bs).get(3));
    bs[1].built = 0.5; // the corridor is unfinished: the shelter is cut off but within 12 m, so reached by cable
    expect(powerOf(BUILD, bs, 2).cables.length).toBe(1);
    expect(jointsOf(BUILD, bs).has(2)).toBe(false);
    bs[1].built = 1;
    expect(powerOf(BUILD, bs, 2).cables.length).toBe(0);
    bs[0].tz = -20; // moved far away: dark
    expect(powerOf(BUILD, bs, 2).powered.has(1)).toBe(false);
    bs[0].tz = 4; bs[1].rot = 1; // turned: no longer joined
    expect(jointsOf(BUILD, bs).has(2)).toBe(false);
    bs[1].rot = 0;
    expect(jointsOf(BUILD, bs).get(2)?.size).toBe(2);
    bs.splice(2, 1); // the power unit goes
    expect(powerOf(BUILD, bs, 2).powered.size).toBe(0);
  });
});
