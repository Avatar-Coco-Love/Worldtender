// § place gesture (Build 44, D-104, D-109): turning the ghost by a two-finger twist. Pure (no DOM), so tests replay
// touch tracks. The twist turns the piece in quarter turns: each `stepDeg` of twist one more, the way the fingers
// turn on screen (clockwise fingers, clockwise piece, whichever way the camera faces).

/** A screen vector (CSS px, y down). */
export interface Vec { x: number; y: number }

/** Which way one more quarter turn (`rot + 1`, the world's +z side to +x) looks on screen: +1 clockwise, -1
 * anticlockwise. `z` and `x` are the screen vectors of one step along +z and +x from the piece's centre. */
export function rotLooks(z: Vec, x: Vec): 1 | -1 {
  return z.x * x.y - z.y * x.x >= 0 ? 1 : -1; // y down: a positive cross product turns clockwise on screen
}

/** The `rot` change that turns a piece one quarter turn clockwise on screen (`dir` 1) or anticlockwise (-1). */
export const rotStep = (dir: 1 | -1, z: Vec, x: Vec): 1 | -1 => (dir * rotLooks(z, x)) as 1 | -1;

/** One twist from the second finger's touch-down to a lift: `turn(rad)` takes the fingers' turn since the last call
 * (positive = clockwise on screen) and returns the quarter turns to make now (+ clockwise, - anticlockwise). Half a
 * step back undoes nothing: it waits for a full step the other way (no jitter around the threshold). */
export class TwistSteps {
  private acc = 0;
  constructor(private readonly stepDeg: number) {}

  turn(rad: number): number {
    this.acc += (rad * 180) / Math.PI;
    let out = 0;
    while (Math.abs(this.acc) >= this.stepDeg) {
      const s = Math.sign(this.acc);
      out += s;
      this.acc -= s * this.stepDeg;
    }
    return out;
  }
}

/** Is tile (tx, tz) on the ghost? A piece: inside its footprint at corner (gx, gz), `w` × `d` tiles. A part (door,
 * ladder, window) has no footprint of its own: within one tile of the tapped tile (gx, gz). */
export function onGhost(tx: number, tz: number, g: { gx: number; gz: number; w: number; d: number; part: boolean }): boolean {
  if (g.part) return Math.abs(tx - g.gx) <= 1 && Math.abs(tz - g.gz) <= 1;
  return tx >= g.gx && tx < g.gx + g.w && tz >= g.gz && tz < g.gz + g.d;
}
