/**
 * The sunflower's spirals, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/phyllotaxis.py` — Vogel's head, the
 * distance between any two of its florets, the narrowest place, the two sets of
 * spirals at the rim, and Douady and Couder's elements that find the angle by
 * themselves — held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the angle by hundredths of a degree and lets the
 * head grow, and the spirals and the gaps follow at once. A change to the model
 * is made in Python first.
 */

export const GOLDEN_DEG = 180 * (3 - Math.sqrt(5));
export const LUCAS_DEG = 360 / (3 + 2 / (1 + Math.sqrt(5)));
export const HONEYCOMB = Math.sqrt((2 * Math.PI) / Math.sqrt(3));
export const LEAST_FLORETS = 10;
export const MOST_FLORETS = 1500;
export const SEEN = 2;
/** Swinton et al. 2016: a Fibonacci number, twice one, a Lucas number, one of 1, 4, 5, 9; one less, one more, any other. */
export const COUNTED: readonly number[] = [565, 25, 41, 1, 49, 17, 70];

const G_START = 1;
const G_END = 0.01;
const FALLS_IN = 6;
const PUSHING = 50;
const PLACES = 360;
const FINE = 1e-7;
const BETTER = 1 - 1e-9;

/** The engine's `Head`. */
export interface Head {
  angle_deg: number;
  florets: number;
}

/** The engine's `Spirals`: how many, the turn a step along one makes (part of a full turn, positive
 *  anticlockwise on the way out, 0 straight), how far apart its florets are in `c`. */
export interface Spirals {
  count: number;
  turn: number;
  apart: number;
}

/** The engine's `Nearest`. */
interface Nearest {
  apart: number;
  floret: number;
  back: number;
}

/** The engine's `HeadFigures`. */
export interface HeadFigures {
  nearest: Nearest;
  room: number;
  first: Spirals;
  second: Spirals | null;
}

function checkHead(head: Head): void {
  if (!(head.angle_deg >= 90 && head.angle_deg <= 180)) throw new Error("florets are turned by 90 to 180 degrees");
  if (!(Number.isInteger(head.florets) && head.florets >= LEAST_FLORETS && head.florets <= MOST_FLORETS))
    throw new Error(`a head has ${LEAST_FLORETS} to ${MOST_FLORETS} florets`);
}

function turnOf(m: number, angle: number): [number, number] {
  const turns = (m * angle) / 360;
  const whole = Math.floor(turns + 0.5);
  return [whole, turns - whole];
}

export function apart(n: number, m: number, angle: number): number {
  if (!(m >= 1 && m < n)) throw new Error("the other floret stands further in");
  const [, left] = turnOf(m, angle);
  return Math.sqrt(2 * n - m - 2 * Math.sqrt(n * (n - m)) * Math.cos(2 * Math.PI * left));
}

export function nearest(head: Head): Nearest {
  checkHead(head);
  let best: Nearest = { apart: Infinity, floret: 0, back: 0 };
  for (let m = 1; m < head.florets; m++) {
    const turn = 2 * Math.PI * turnOf(m, head.angle_deg)[1];
    let n = m + 1;
    if (Math.cos(turn) > 0) {
      const at = (m / 2) * (1 + 1 / Math.max(Math.abs(Math.sin(turn)), 1e-12));
      n = Math.min(head.florets, Math.max(n, Math.floor(at)));
    }
    for (const floret of [n, Math.min(head.florets, n + 1)]) {
      const d = apart(floret, m, head.angle_deg);
      if (d < best.apart) best = { apart: d, floret, back: m };
    }
  }
  return best;
}

function spiralsOf(head: Head): [Spirals, Spirals | null] {
  const sets = Array.from({ length: head.florets - 1 }, (_, i): [number, number] => [
    apart(head.florets, i + 1, head.angle_deg),
    i + 1,
  ]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const [d, m] = sets[0];
  const [whole, left] = turnOf(m, head.angle_deg);
  const first = { count: m, turn: left, apart: d };
  for (const [far, k] of sets.slice(1)) {
    if (far > SEEN * d) break;
    const [turns, rest] = turnOf(k, head.angle_deg);
    if (turns * m !== whole * k) return [first, { count: k, turn: rest, apart: far }];
  }
  return [first, null];
}

export function figures(head: Head): HeadFigures {
  const tight = nearest(head);
  const [first, second] = spiralsOf(head);
  return { nearest: tight, room: tight.apart / HONEYCOMB, first, second };
}

export function settle(count: number): number[] {
  if (!(count >= 2 && count <= 200)) throw new Error("2 to 200 elements are followed");
  let places: [number, number][] = [[0, 0]];
  const turns: number[] = [];
  for (let k = 1; k < count; k++) {
    const g = G_END + (G_START - G_END) * Math.exp(-k / FALLS_IN);
    places = places.slice(-PUSHING).map(([out, at]) => [out + g, at]);
    const last = places[places.length - 1][1];
    const at = calmest(
      places.map(([out, where]) => [Math.exp(out), where]),
      last,
    );
    turns.push((((((at - last) * 180) / Math.PI) % 360) + 360) % 360);
    places.push([0, at]);
  }
  return turns;
}

function calmest(pushing: [number, number][], last: number): number {
  const push = (at: number) => {
    let total = 0;
    for (const [r, other] of pushing) {
      const d2 = 1 + r * r - 2 * r * Math.cos(at - other);
      total += 1 / (d2 * Math.sqrt(d2));
    }
    return total;
  };
  let width = (2 * Math.PI) / PLACES;
  let best = last + width;
  let least = push(best);
  for (let i = 2; i < PLACES; i++) {
    const here = push(last + i * width);
    if (here < least * BETTER) [best, least] = [last + i * width, here];
  }
  while (width > FINE) {
    width /= 2;
    for (const at of [best - width, best + width]) {
      const here = push(at);
      if (here < least) [best, least] = [at, here];
    }
  }
  return best;
}
