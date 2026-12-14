// § explorer mock-ups (D-061): three candidates in the asset gallery, each within the character budget, about as
// tall as the explorer, clearly different in shape, labelled neutrally; the game walks A (Q-018, D-071).
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ASSETS, BUDGETS, DEFAULT_SEED, assetStats, budgetUse } from '../src/render/asset-catalog';
import { explorerModel } from '../src/render/props';
import { readFileSync } from 'node:fs';

const def = (id: string) => ASSETS.find((a) => a.id === id);
const build = (id: string): THREE.Object3D => def(id)!.build({ tex: null, env: null, seed: DEFAULT_SEED, dot: null });
const IDS = ['explorer-a', 'explorer-b', 'explorer-c'];

describe('explorer mock-ups', () => {
  it('the gallery lists A, B and C with a plain note each, and a side-by-side view', () => {
    const problems: string[] = [];
    IDS.forEach((id, k) => {
      const d = def(id), letter = 'ABC'[k];
      if (!d) { problems.push(`${id}: missing`); return; }
      if (d.category !== 'mockups' || d.label !== `Mock-up ${letter}`) problems.push(`${id}: ${d.category} ${d.label}`);
      if (!d.note?.startsWith(`${letter}. `) || d.note.length > 90) problems.push(`${id}: note "${d.note}"`);
    });
    expect(problems).toEqual([]);
    expect(def('explorer-lineup')?.category).toBe('mockups');
  });

  it('each fits the character budget and stands within 10% of today\'s explorer height', () => {
    const today = new THREE.Box3().setFromObject(explorerModel()).getSize(new THREE.Vector3()).y;
    for (const id of IDS) {
      const s = assetStats(build(id));
      expect(budgetUse(s, BUDGETS.character), id).toBeLessThanOrEqual(1);
      expect(Math.abs(s.size[1] - today) / today, `${id} height ${s.size[1].toFixed(2)} vs ${today.toFixed(2)}`)
        .toBeLessThan(0.1);
    }
  });

  it('the three differ in silhouette (width, depth) and colours', () => {
    const s = IDS.map((id) => assetStats(build(id)));
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
      const shape = Math.max(Math.abs(s[i].size[0] - s[j].size[0]), Math.abs(s[i].size[2] - s[j].size[2]));
      expect(shape, `${IDS[i]} vs ${IDS[j]}`).toBeGreaterThan(0.08);
      expect(s[i].colors.filter((c) => s[j].colors.includes(c)).length, `${IDS[i]} vs ${IDS[j]} colours`)
        .toBeLessThan(s[i].colors.length - 1);
    }
  });

  it('the side by side shows all three in a row, wider than tall', () => {
    const s = assetStats(build('explorer-lineup'));
    expect(s.size[0]).toBeGreaterThan(s.size[1]);
    expect(s.triangles).toBe(IDS.reduce((n, id) => n + assetStats(build(id)).triangles, 0));
  });

  it('the game walks mock-up A, the owner\'s pick (Q-018, D-071), within the character budget', () => {
    const game = assetStats(explorerModel()), a = assetStats(build('explorer-a'));
    expect(game.triangles).toBe(a.triangles);
    expect(game.drawCalls).toBe(a.drawCalls);
    expect(game.colors).toEqual(a.colors);
    expect(budgetUse(game, BUDGETS.character)).toBeLessThanOrEqual(1);
    expect(readFileSync('src/render/scene.ts', 'utf8')).toMatch(/explorer = explorerModel\(\)/);
  });
});
