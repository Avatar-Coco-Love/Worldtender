// § placing (Build 44, D-104, D-109): the twist's quarter-turn steps, which `rot` change looks clockwise on screen,
// and what counts as a press on the ghost.
import { describe, expect, it } from 'vitest';
import { onGhost, rotLooks, rotStep, TwistSteps } from '../src/input/place-gesture';
import { GestureTracker } from '../src/input/camera-gesture';
import blueprints from '../src/data/blueprints.json';

const RAD = Math.PI / 180;

describe('twist steps', () => {
  it('turns a quarter turn per step of twist, either way, and never jitters at the threshold', () => {
    const t = new TwistSteps(40);
    expect(t.turn(30 * RAD)).toBe(0);
    expect(t.turn(15 * RAD)).toBe(1); // 45°: one step, 5° left over
    expect(t.turn(-20 * RAD)).toBe(0); // back below the threshold: nothing undone
    expect(t.turn(-30 * RAD)).toBe(-1); // -45° net past the step the other way
    expect(new TwistSteps(40).turn(125 * RAD)).toBe(3);
  });

  it('a recorded two-finger twist of 100° clockwise gives two quarter turns at the shipped step', () => {
    const steps = new TwistSteps(blueprints.twistDeg), g = new GestureTracker({ ax: 150, ay: 400, bx: 250, by: 400 });
    let n = 0;
    for (let i = 1; i <= 20; i++) {
      const a = 5 * i * RAD, r = 50;
      const s = g.move({ ax: 200 - r * Math.cos(a), ay: 400 - r * Math.sin(a), bx: 200 + r * Math.cos(a), by: 400 + r * Math.sin(a) });
      if (s.kind === 'twist') n += steps.turn(s.turn);
    }
    expect(g.kind).toBe('twist');
    expect(n).toBe(2);
  });
});

describe('turning the way it looks', () => {
  // rot + 1 moves the +z side to +x. Looking from the south (+z towards the viewer, down the screen; +x right):
  // down → right is anticlockwise on screen, so a clockwise turn is rot - 1.
  const south = { z: { x: 0, y: 20 }, x: { x: 20, y: 0 } };
  // Spun half round (+z up the screen, +x left): the same rot + 1 still looks anticlockwise.
  const north = { z: { x: 0, y: -20 }, x: { x: -20, y: 0 } };
  // Seen from below (a mirror: +x left, +z down) it would look clockwise.
  const mirror = { z: { x: 0, y: 20 }, x: { x: -20, y: 0 } };
  it('reads the screen direction of one more quarter turn', () => {
    expect(rotLooks(south.z, south.x)).toBe(-1);
    expect(rotLooks(north.z, north.x)).toBe(-1);
    expect(rotLooks(mirror.z, mirror.x)).toBe(1);
  });
  it('turns clockwise on screen for ⟳, T and a clockwise twist; back for Shift+T and the other twist', () => {
    expect(rotStep(1, south.z, south.x)).toBe(-1);
    expect(rotStep(-1, south.z, south.x)).toBe(1);
    expect(rotStep(1, mirror.z, mirror.x)).toBe(1);
  });
});

describe('a press on the ghost', () => {
  it('a piece: inside its footprint only', () => {
    const g = { gx: 10, gz: 20, w: 3, d: 3, part: false };
    expect(onGhost(10, 20, g)).toBe(true);
    expect(onGhost(12, 22, g)).toBe(true);
    expect(onGhost(13, 22, g)).toBe(false);
    expect(onGhost(9, 20, g)).toBe(false);
  });
  it('a part (door, ladder, window): within one tile of the tapped tile', () => {
    const g = { gx: 10, gz: 20, w: 1, d: 1, part: true };
    expect(onGhost(11, 21, g)).toBe(true);
    expect(onGhost(12, 20, g)).toBe(false);
  });
});
