// § walk input (Audit 40, the debt Design 35 picked): opening build mode lets go of held walk keys with one stop, and
// sends nothing when no key is held, so a tap route, a gathering errand or a walk to a building site goes on.
// The DOM is faked with plain EventTargets (Vitest runs in Node).
import { afterEach, describe, expect, it } from 'vitest';
import { attachWalkInput } from '../src/input/walk-input';

const g = globalThis as unknown as Record<string, unknown>;
const saved = { window: g.window, document: g.document };
afterEach(() => { g.window = saved.window; g.document = saved.document; });

function rig(): { walks: [number, number][]; key(type: string, k: string): void; refresh: () => void; setActive(v: boolean): void } {
  const win = new EventTarget(), doc = Object.assign(new EventTarget(), { hidden: false });
  g.window = win; g.document = doc;
  let on = true;
  const walks: [number, number][] = [];
  const refresh = attachWalkInput(new EventTarget() as unknown as HTMLElement,
    { groundPoint: () => null, forward: () => ({ x: 0, z: 1 }) },
    { moveTo: () => undefined, walk: (dx, dz) => walks.push([dx, dz]) }, () => on);
  const key = (type: string, k: string): void => {
    const e = Object.assign(new Event(type), { key: k, ctrlKey: false, metaKey: false, altKey: false });
    win.dispatchEvent(e);
  };
  return { walks, key, refresh, setActive: (v) => { on = v; } };
}
const still = (w: [number, number]): boolean => Math.abs(w[0]) < 1e-9 && Math.abs(w[1]) < 1e-9;

describe('walk input and build mode', () => {
  it('a held key stops once when build mode opens, and its key-up later sends nothing', () => {
    const r = rig();
    r.key('keydown', 'w');
    expect(r.walks.length).toBe(1);
    expect(still(r.walks[0])).toBe(false);
    r.setActive(false); // build mode opens
    r.refresh();
    expect(r.walks.length).toBe(2);
    expect(still(r.walks[1])).toBe(true);
    r.refresh();
    r.key('keyup', 'w'); // let go while building: must not stop a route sent since (a placed site's walk)
    expect(r.walks.length).toBe(2);
  });

  it('with no key held, opening build mode sends nothing: a tap route goes on', () => {
    const r = rig();
    r.setActive(false);
    r.refresh();
    expect(r.walks).toEqual([]);
  });
});
