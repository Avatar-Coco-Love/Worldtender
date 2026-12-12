// § look: the camera rig (D-055), the quality setting (D-054) and the seabed's height field, all headless.
import { describe, expect, it } from 'vitest';
import { CAMERA, clampZoom, easeZoom, horizonMargin, overviewDistance, poseFor } from '../src/render/camera-rig';
import { QUALITY_KEY, loadQuality, saveQuality } from '../src/render/quality';
import { detailFadeHooked } from '../src/render/materials';
import { TERRAIN, heightAt } from '../src/world/terrain';
import { makeRng } from '../src/world/noise';

const PHONE = 390 / 844;
const FOCUS: [number, number, number] = [0, 0, 0];
const deg = (p: ReturnType<typeof poseFor>): number => {
  const [x, y, z] = p.position;
  return (Math.atan2(y - p.lookAt[1], Math.hypot(x, z)) * 180) / Math.PI;
};

describe('camera rig', () => {
  it('zoomed out is the isometric overview: high angle, no horizon, 44 m across a phone', () => {
    const p = poseFor(0, PHONE, FOCUS);
    expect(deg(p)).toBeGreaterThan(30);
    expect(deg(p)).toBeLessThan(40);
    expect(horizonMargin(p)).toBeLessThan(0);
    const halfWidth = overviewDistance(PHONE) * Math.tan((p.fov * Math.PI) / 360) * PHONE;
    expect(halfWidth).toBeCloseTo(CAMERA.far.halfSpan, 5);
  });

  it('zoomed in is low behind the explorer with the horizon in view', () => {
    for (const aspect of [PHONE, 16 / 9]) {
      const p = poseFor(1, aspect, FOCUS);
      expect(horizonMargin(p)).toBeGreaterThan(5);
      expect(p.position[1]).toBeLessThan(5);
    }
  });

  it('the camera comes closer and lower at every zoom step, never jumping', () => {
    let prev = poseFor(0, PHONE, FOCUS);
    for (let z = 0.05; z <= 1.0001; z += 0.05) {
      const p = poseFor(z, PHONE, FOCUS);
      const d = Math.hypot(...p.position), dPrev = Math.hypot(...prev.position);
      expect(d).toBeLessThan(dPrev);
      expect(d / dPrev).toBeGreaterThan(0.75);
      expect(p.position[1]).toBeLessThan(prev.position[1]);
      expect(p.fogFar).toBeGreaterThan(p.fogNear);
      prev = p;
    }
  });

  it('zoom eases toward the target and stays within 0..1', () => {
    const s = { zoom: 0, target: 1 };
    easeZoom(s, 1 / 60);
    expect(s.zoom).toBeGreaterThan(0);
    expect(s.zoom).toBeLessThan(0.5);
    for (let i = 0; i < 120; i++) easeZoom(s, 1 / 60);
    expect(s.zoom).toBe(1);
    expect(clampZoom(-2)).toBe(0);
    expect(clampZoom(7)).toBe(1);
  });
});

describe('quality setting', () => {
  const memory = (): Pick<Storage, 'getItem' | 'setItem'> & { data: Record<string, string> } => {
    const data: Record<string, string> = {};
    return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
  };
  it('defaults to high, remembers a choice, ignores junk', () => {
    const store = memory();
    expect(loadQuality(store)).toBe('high');
    saveQuality('low', store);
    expect(store.data[QUALITY_KEY]).toBe('low');
    expect(loadQuality(store)).toBe('low');
    store.data[QUALITY_KEY] = 'ultra';
    expect(loadQuality(store)).toBe('high');
  });
  it('never throws when storage is blocked', () => {
    const blocked = { getItem: (): never => { throw new Error('denied'); }, setItem: (): never => { throw new Error('denied'); } };
    expect(loadQuality(blocked)).toBe('high');
    expect(() => saveQuality('low', blocked)).not.toThrow();
    expect(loadQuality(null)).toBe('high');
  });
  it('the detail fade still hooks into this Three.js version', () => {
    expect(detailFadeHooked()).toBe(true);
  });
});

describe('seabed', () => {
  it('is deterministic, the explorer stands on dry ground, and the pool exists', () => {
    expect(heightAt(12.3, -4.5)).toBe(heightAt(12.3, -4.5));
    const { x, z } = TERRAIN.explorer;
    expect(heightAt(x, z)).toBeGreaterThan(TERRAIN.waterLevel + 1);
    let wet = 0;
    for (let i = -40; i <= 40; i += 4) for (let j = -40; j <= 40; j += 4) if (heightAt(i, j) < TERRAIN.waterLevel) wet++;
    expect(wet).toBeGreaterThan(0);
  });
  it('each salt draws its own sequence', () => {
    expect(makeRng(7, 1)()).not.toBe(makeRng(7, 2)());
    expect(makeRng(7, 1)()).toBe(makeRng(7, 1)());
  });
});
