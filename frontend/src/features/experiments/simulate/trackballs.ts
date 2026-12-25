/**
 * The balls to be followed, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/object_tracking.py` — the balls' ways, the single look that goes
 * round from target to target, what it still has at the end, and how many someone followed who named so many
 * rightly — held to it by `simulate.test.ts`.
 *
 * Why here: the visitor names moving balls, and what he names never leaves the page. The draws are the site's
 * Mulberry32 (`./stroop`), and only + − × ÷ and √ move the balls, so a seed gives the same ways here as in the
 * engine, to the last digit. There is no route; a change to the model is made in Python first.
 */

import { draw } from "./stroop";

export const MEASURED_HZ = [7.0, 4.0, 2.6];
export const WIDTH = 18.0;
export const HEIGHT = 12.0;
export const MOVING_MS = 8000;
export const STEP_MS = 10;
export const MOST_TARGETS = 8;
export const MOST_BALLS = 16;
export const FEWEST_OTHERS = 2;
export const RUNS = 40;

const APART = 1.6;
const MASK = 0xffffffff;
const RIM = 0.5;
const PLACE_TRIES = 200;

/** The engine's `Setup`: the balls, how many are to be followed, their speed, diameters a second, a look, ms. */
export interface Setup {
  balls: number;
  targets: number;
  speed: number;
  look_ms: number;
}

/** The engine's `Look`: when, which target it looked for and which ball it took for it. */
interface Look {
  ms: number;
  target: number;
  ball: number;
}

/** The engine's `Figures`. */
interface Figures {
  round_ms: number;
  gone: number;
  limit_hz: number;
}

/** A ball's middle, in diameters from the frame's upper left corner. */
export type Place = readonly [x: number, y: number];

/** A ball under way: x, y and the two parts of its way. */
type Ball = [x: number, y: number, u: number, w: number];

const whole = (x: number, low: number, high: number) => Number.isInteger(x) && x >= low && x <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!whole(s.targets, 1, MOST_TARGETS)) throw new Error("1 to 8 balls are to be followed");
  if (!whole(s.balls, s.targets + FEWEST_OTHERS, MOST_BALLS)) {
    throw new Error("there are at least two balls more than are to be followed, and at most 16");
  }
  if (!(s.speed >= 0.5 && s.speed <= 20)) throw new Error("the balls go 0.5 to 20 diameters a second");
  if (!whole(s.look_ms, 20, 300) || s.look_ms % STEP_MS !== 0) {
    throw new Error("a look takes 20 to 300 ms, in steps of 10");
  }
}

/** Where the balls start, clear of each other, and which way. */
function begin(s: Setup, seed: number): Ball[] {
  let at = 0;
  const drawn = (low: number, high: number) => {
    at += 1;
    return low + (high - low) * draw(seed, at);
  };
  const balls: Ball[] = [];
  while (balls.length < s.balls) {
    let x = 0;
    let y = 0;
    for (let k = 0; k < PLACE_TRIES; k++) {
      x = drawn(RIM, WIDTH - RIM);
      y = drawn(RIM, HEIGHT - RIM);
      if (balls.every((b) => (x - b[0]) * (x - b[0]) + (y - b[1]) * (y - b[1]) > APART * APART)) break;
    }
    // A way all round alike: a point in the disc, put on its rim.
    for (;;) {
      const u = drawn(-1, 1);
      const w = drawn(-1, 1);
      const r = Math.sqrt(u * u + w * w);
      if (r > 0.1 && r <= 1) {
        balls.push([x, y, u / r, w / r]);
        break;
      }
    }
  }
  return balls;
}

/** The part of a ball's way that leads along (dx, dy) is turned round. */
function turnBack(ball: Ball, dx: number, dy: number, way: number): void {
  const towards = (ball[2] * dx + ball[3] * dy) * way;
  if (towards <= 0) return;
  ball[2] -= 2 * towards * way * dx;
  ball[3] -= 2 * towards * way * dy;
}

/** Two balls nearer than `APART`: each turns away from the other. */
function part(a: Ball, b: Ball): void {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const near = dx * dx + dy * dy;
  if (near >= APART * APART || near === 0) return;
  const r = Math.sqrt(near);
  turnBack(a, dx / r, dy / r, 1);
  turnBack(b, dx / r, dy / r, -1);
}

/** At the frame a ball turns back into the field. */
function turn(ball: Ball, k: 0 | 1, size: number): void {
  const way = k === 0 ? 2 : 3;
  if (ball[k] < RIM) ball[way] = Math.abs(ball[way]);
  else if (ball[k] > size - RIM) ball[way] = -Math.abs(ball[way]);
}

/** Where every ball is at every step of the clock, the start included; the first `targets` are to be followed. */
export function tracks(s: Setup, seed: number): Place[][] {
  checkSetup(s);
  if (!whole(seed, 0, MASK)) throw new Error("a seed is a whole number of 32 bits");
  const balls = begin(s, seed);
  const stride = (s.speed * STEP_MS) / 1000;
  const places = () => balls.map((b): Place => [b[0], b[1]]);
  const out = [places()];
  for (let step = 0; step < MOVING_MS / STEP_MS; step++) {
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) part(balls[i], balls[j]);
    for (const ball of balls) {
      turn(ball, 0, WIDTH);
      turn(ball, 1, HEIGHT);
      ball[0] += stride * ball[2];
      ball[1] += stride * ball[3];
    }
    out.push(places());
  }
  return out;
}

/** The ball nearest to a place. A plain loop: a mean asks it 40 000 times. */
export function nearest(balls: readonly Place[], place: Place): number {
  let best = 0;
  let least = Infinity;
  for (let i = 0; i < balls.length; i++) {
    const dx = balls[i][0] - place[0];
    const dy = balls[i][1] - place[1];
    const apart = dx * dx + dy * dy;
    if (apart < least) {
      best = i;
      least = apart;
    }
  }
  return best;
}

/** The model's looks: for each target in turn the ball nearest to where it was last seen. */
export function looks(s: Setup, track: readonly (readonly Place[])[]): Look[] {
  checkSetup(s);
  const seen = track[0].slice(0, s.targets);
  return Array.from({ length: Math.floor(MOVING_MS / s.look_ms) }, (_, k) => {
    const ms = (k + 1) * s.look_ms;
    const target = k % s.targets;
    const now = track[ms / STEP_MS];
    const ball = nearest(now, seen[target]);
    seen[target] = now[ball];
    return { ms, target, ball };
  });
}

/** Which ball the model takes for each target after the looks of `row`. */
export function taken(s: Setup, row: readonly Look[]): number[] {
  const last = Array.from({ length: s.targets }, (_, k) => k);
  for (const { target, ball } of row) last[target] = ball;
  return last;
}

/** How many of the balls the model follows after these looks are targets, each counted once. */
export function held(s: Setup, row: readonly Look[]): number {
  return new Set(taken(s, row).filter((ball) => ball < s.targets)).size;
}

/** The targets the model still has at the end, a mean over `RUNS` fields, for one target, two and so on. */
export function means(s: Setup): number[] {
  const most = Math.min(MOST_TARGETS, s.balls - FEWEST_OTHERS);
  const fields = Array.from({ length: RUNS }, (_, i) => tracks(s, i + 1));
  return Array.from({ length: most }, (_, k) => {
    const row = { ...s, targets: k + 1 };
    return fields.reduce((sum, track) => sum + held(row, looks(row, track)), 0) / RUNS;
  });
}

/** The page's numbers for `s`: a round, how far a ball goes in it, and the limit for balls in a row. */
export function figures(s: Setup): Figures {
  checkSetup(s);
  const round_ms = s.targets * s.look_ms;
  return { round_ms, gone: (s.speed * round_ms) / 1000, limit_hz: 1000 / (2 * round_ms) };
}

/** How many targets someone followed who named as many balls as there are targets, `right` of them rightly, if he
 *  guessed the others; naught if he named fewer than chance would. */
export function followed(balls: number, targets: number, right: number): number {
  if (!(right >= 0 && right <= targets && targets < balls)) {
    throw new Error("of the balls some are targets, and of those some were named");
  }
  // No better than blind guesses; past them the sum below the line is above naught.
  if (balls * right <= targets * targets) return 0;
  return (balls * right - targets * targets) / (balls + right - 2 * targets);
}
