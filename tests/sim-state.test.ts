// § sim state: the tick stub advances only while running.
import { describe, expect, it } from 'vitest';
import { createState, step, TICK_SECONDS } from '../src/sim/state';

describe('sim state', () => {
  it('ticks only while running', () => {
    const s = createState();
    step(s);
    expect(s.tick).toBe(0);
    s.running = true;
    for (let i = 0; i < 10; i++) step(s);
    expect(s.tick).toBe(10);
    expect(s.time).toBeCloseTo(10 * TICK_SECONDS);
  });
});
