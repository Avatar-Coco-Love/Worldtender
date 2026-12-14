// § asset viewer (dev tools T2): the catalog builds headless, the counts and budgets are right, light presets and
// palette contrast are sound, and the viewer stays out of the game's main chunk.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  ASSETS, BUDGETS, CATEGORIES, DEFAULT_SEED, LIGHTS, assetStats, budgetFor, budgetUse, paletteName,
} from '../src/render/asset-catalog';
import { contrastRatio, parseHex } from '../src/render/contrast';
import { PALETTE } from '../src/render/materials';
import { rewriteGalleryHtml } from '../tools/playtest-html.mjs';

const build = (id: string, seed = DEFAULT_SEED): THREE.Object3D =>
  ASSETS.find((a) => a.id === id)!.build({ tex: null, env: null, seed, dot: null });
/** Assets known to be over budget: each is a Debt line in ROADMAP.md. Fixing one means removing it here (coral: PR 16). */
const KNOWN_OVER: string[] = [];

describe('asset catalog', () => {
  it('every asset builds, has a category with a budget, stands on the ground and is centred', () => {
    const ids = ASSETS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    const problems: string[] = [];
    for (const a of ASSETS) {
      if (!CATEGORIES.some((c) => c.id === a.category) || !BUDGETS[a.category]) problems.push(`${a.id}: no category budget`);
      const o = build(a.id), s = assetStats(o), box = new THREE.Box3().setFromObject(o);
      if (s.triangles + s.points === 0) problems.push(`${a.id}: nothing to draw`);
      if (Math.abs(box.min.y) > 1e-3) problems.push(`${a.id}: bottom at y ${box.min.y.toFixed(3)}, not 0`);
      const c = box.getCenter(new THREE.Vector3());
      if (Math.hypot(c.x, c.z) > 1e-3) problems.push(`${a.id}: not centred (${c.x.toFixed(2)}, ${c.z.toFixed(2)})`);
    }
    expect(problems).toEqual([]);
  });

  it('only the known debt is over budget', () => {
    const over = ASSETS.filter((a) => budgetUse(assetStats(build(a.id)), budgetFor(a)) > 1).map((a) => a.id);
    expect(over).toEqual(KNOWN_OVER);
  });

  it('a variant seed changes the shape; the same seed gives the same shape', () => {
    const pos = (seed: number): number[] => {
      const m = build('rock', seed).children[0] as THREE.Mesh;
      return Array.from(m.geometry.getAttribute('position').array as Float32Array).slice(0, 30);
    };
    expect(pos(DEFAULT_SEED)).toEqual(pos(DEFAULT_SEED));
    expect(pos(DEFAULT_SEED + 1)).not.toEqual(pos(DEFAULT_SEED));
  });
});

describe('asset stats', () => {
  const mat = new THREE.MeshStandardMaterial({ color: PALETTE.rock });
  it('counts triangles, instances, material groups and colours', () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(), mat));
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(), mat, 3);
    g.add(inst);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(), [mat, mat, mat, mat, mat, mat]));
    const s = assetStats(g);
    expect(s.triangles).toBe(12 * 5);
    expect(s.drawCalls).toBe(1 + 1 + 6);
    expect(s.colors).toEqual([PALETTE.rock]);
    expect(paletteName(s.colors[0])).toBe('rock');
  });
  it('budget use is the larger share; points count as two triangles', () => {
    const s = { triangles: 100, points: 50, drawCalls: 1, size: [1, 1, 1] as [number, number, number], colors: [] };
    expect(budgetUse(s, { triangles: 400, drawCalls: 4 })).toBe(0.5);
    expect(budgetUse(s, { triangles: 4000, drawCalls: 1 })).toBe(1);
  });
});

describe('light presets and palette', () => {
  it('has the seven presets from devtools.md with valid colours', () => {
    expect(LIGHTS.map((l) => l.id)).toEqual(['day', 'dusk', 'night', 'dust', 'fog', 'rain', 'underwater']);
    const hex = /^#[0-9a-f]{6}$/;
    for (const l of LIGHTS) {
      for (const c of [l.skyTop, l.skyHorizon, l.sun, l.ground, l.fog]) expect(c, `${l.id} ${c}`).toMatch(hex);
      expect(l.fogNear).toBeLessThan(l.fogFar);
    }
  });
  it('contrast ratios match WCAG', () => {
    expect(contrastRatio(0xffffff, 0x000000)).toBeCloseTo(21, 5);
    expect(contrastRatio(0x777777, 0x777777)).toBe(1);
    expect(contrastRatio(0x767676, 0xffffff)).toBeCloseTo(4.54, 2);
    expect(parseHex('#1d2b3a')).toBe(0x1d2b3a);
  });
});

describe('gallery page artifact', () => {
  it('moves the page to the top: paths lose ../, search meta after the title', () => {
    const html = '<title>Worldtender asset gallery</title>\n<script type="module" src="../assets/g.js"></script>' +
      '<link rel="modulepreload" href="../assets/p.js">';
    const out = rewriteGalleryHtml(html);
    expect(out).toContain('src="./assets/g.js"');
    expect(out).toContain('href="./assets/p.js"');
    expect(out).toMatch(/<\/title>\n {4}<meta name="claude:search"/);
    expect(() => rewriteGalleryHtml('<head></head>')).toThrow(/no <title>/);
  });
});
