/**
 * The shortest round trip, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/travelling_salesman.py` — the boards,
 * a string's length and where it crosses itself, the rule of the nearest pin,
 * two legs swapped, the shortest trip by dynamic programming, the length none
 * can go below, and every trip tried one after the other — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader winds the string pin by pin while a million trips a
 * second are tried. Sums, products, quotients and square roots, so the port
 * takes the engine's pins one for one; the circle and `burma14` need sines, so
 * lengths alike to 10⁻⁹ count as alike. `crossings` also takes a string not yet
 * back at its first pin, which only the page has. A change to the model is made
 * in Python first.
 */

export type Point = readonly [number, number];
export type Tour = readonly number[];
type Lengths = readonly (readonly number[])[];
export type BoardName = "swiss" | "random" | "ring" | "burma" | "hundred";

/** The towns and their places on the national grid, km east and north. */
export const SWISS = [
  ["zurich", 683.4, 247.4],
  ["geneva", 500.5, 117.3],
  ["basel", 611.2, 267.5],
  ["bern", 600.7, 199.7],
  ["lausanne", 538.3, 152.3],
  ["lucerne", 665.9, 211.6],
  ["st_gallen", 746.3, 254.3],
  ["chur", 759.7, 190.7],
  ["lugano", 717.5, 96.3],
  ["sion", 594.0, 120.2],
  ["neuchatel", 561.3, 204.5],
  ["schaffhausen", 689.7, 283.6],
] as const;
/** `burma14`: latitude and longitude as degrees and, behind the point, minutes. */
const BURMA: readonly Point[] = [
  [16.47, 96.1],
  [16.47, 94.44],
  [20.09, 92.54],
  [22.39, 93.37],
  [25.23, 97.24],
  [22.0, 96.05],
  [20.47, 97.02],
  [17.2, 96.29],
  [16.3, 97.38],
  [14.05, 98.12],
  [16.53, 97.38],
  [21.52, 95.59],
  [19.41, 97.13],
  [20.09, 94.55],
];
export const BOARDS: readonly BoardName[] = ["swiss", "random", "ring", "burma", "hundred"];
export const LEAST_PINS = 4;
export const MOST_PINS = 12;
const HUNDRED = 100;
const MOST_EXACT = 14;
export const SIDE_KM = 200;
export const RADIUS_KM = 100;
const APART_KM = 22;
export const BINS = 50;
const TSPLIB_PI = 3.141592;
const TSPLIB_KM = 6378.388;
const ALIKE = 1e-9;
const BOUND_ROUNDS = 100;
const PATIENCE = 8;
const STEP = 0x6d2b79f5;

/** The engine's `Board`: the pins' places, km east and north, and the lengths between them. */
export interface Board {
  points: readonly Point[];
  km: Lengths;
}

/** The engine's `Shortest`. */
interface Shortest {
  tour: Tour;
  km: number;
  steps: number;
}

/** The engine's `Search`: the trip to be tried next, how many were, the best so far, the sum, the bars. */
export interface Search {
  order: Tour;
  tried: number;
  best: Tour;
  best_km: number;
  sum_km: number;
  bins: readonly number[];
  done: boolean;
}

function apart(a: Point, b: Point): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  return Math.sqrt(dx * dx + dy * dy);
}

function flat(points: readonly Point[]): Board {
  return { points, km: points.map((a) => points.map((b) => apart(a, b))) };
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function thrown(seed: number, n: number, least: number): Point[] {
  const points: Point[] = [];
  for (let index = 0; points.length < n; index += 2) {
    const place = (k: number) => Math.floor(10 * SIDE_KM * draw(seed, index + k)) / 10;
    const pin: Point = [place(0), place(1)];
    if (points.every((p) => apart(pin, p) >= least)) points.push(pin);
  }
  return points;
}

function burma(): Board {
  const radians = (v: number) => {
    const degrees = Math.floor(v);
    return (TSPLIB_PI * (degrees + (5 * (v - degrees)) / 3)) / 180;
  };
  const places = BURMA.map(([lat, lon]): Point => [radians(lat), radians(lon)]);
  const km = (a: Point, b: Point) => {
    if (a === b) return 0;
    const q1 = Math.cos(a[1] - b[1]);
    const q2 = Math.cos(a[0] - b[0]);
    const q3 = Math.cos(a[0] + b[0]);
    return Math.floor(TSPLIB_KM * Math.acos(0.5 * ((1 + q1) * q2 - (1 - q1) * q3)) + 1);
  };
  const middle = Math.cos(places.reduce((sum, [lat]) => sum + lat, 0) / places.length);
  return {
    points: places.map(([lat, lon]): Point => [TSPLIB_KM * middle * lon, TSPLIB_KM * lat]),
    km: places.map((a) => places.map((b) => km(a, b))),
  };
}

/** A board by its name; `n` counts for the towns, the thrown pins and the circle, `seed` for the throws. */
export function board(name: BoardName, n: number, seed: number): Board {
  if (!BOARDS.includes(name)) throw new Error("no such board");
  if (!(n >= LEAST_PINS && n <= MOST_PINS)) throw new Error(`a board has ${LEAST_PINS} to ${MOST_PINS} pins to choose`);
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error("a seed is a whole number of 32 bits");
  if (name === "swiss") return flat(SWISS.slice(0, n).map(([, east, north]): Point => [east, north]));
  if (name === "random") return flat(thrown(seed, n, APART_KM));
  if (name === "ring") {
    const turns = Array.from({ length: n }, (_, k) => (2 * Math.PI * k) / n);
    return flat(turns.map((a): Point => [RADIUS_KM * Math.sin(a), RADIUS_KM * Math.cos(a)]));
  }
  return name === "burma" ? burma() : flat(thrown(seed, HUNDRED, 0));
}

/** The round trips through `n` pins: `(n − 1)!/2`. */
export function tours(n: number): number {
  let product = 1;
  for (let k = 3; k < n; k++) product *= k;
  return product;
}

/** The additions of the exact method: `(n − 1)(n − 2)·2^(n−3)`. */
export function steps(n: number): number {
  return (n - 1) * (n - 2) * 2 ** (n - 3);
}

function checkTour(km: Lengths, tour: Tour): void {
  if (tour.length !== km.length || new Set(tour).size !== tour.length || tour.some((k) => !km[k]))
    throw new Error("a round trip takes every pin once");
}

/** The string's length, back to the first pin. */
export function length(km: Lengths, tour: Tour): number {
  checkTour(km, tour);
  return tour.reduce((sum, to, k) => sum + km[tour[(k || tour.length) - 1]][to], 0);
}

/** The average over all round trips: each leg is in `2/(n − 1)` of them. */
export function meanLength(km: Lengths): number {
  let sum = 0;
  km.forEach((row, i) => {
    for (let j = i + 1; j < row.length; j++) sum += row[j];
  });
  return (2 / (km.length - 1)) * sum;
}

const side = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

/** Where the string runs over itself; `closed` false for one not yet back at its first pin. */
export function crossings(points: readonly Point[], tour: Tour, closed = true): Point[] {
  const legs = tour.map((to, k) => [points[tour[(k || tour.length) - 1]], points[to]] as const);
  const found: Point[] = [];
  for (let i = closed ? 0 : 1; i < legs.length; i++)
    for (let j = i + 1; j < legs.length; j++) {
      const [a, b] = legs[i];
      const [c, d] = legs[j];
      const one = side(c, d, a);
      const other = side(c, d, b);
      if (one * other < 0 && side(a, b, c) * side(a, b, d) < 0) {
        const u = one / (one - other);
        found.push([a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])]);
      }
    }
  return found;
}

/** From `start` always on to the nearest pin not yet visited. */
export function nearest(km: Lengths, start: number): Tour {
  if (!km[start]) throw new Error("a round trip starts at a pin of the board");
  const tour = [start];
  const left = km.map((_, k) => k).filter((k) => k !== start);
  while (left.length) {
    const here = km[tour[tour.length - 1]];
    let following = left[0];
    for (const k of left) if (here[k] < here[following] - ALIKE) following = k;
    left.splice(left.indexOf(following), 1);
    tour.push(following);
  }
  return tour;
}

/** The two legs taken out and put back the other way round that shorten the string most; the same trip if none do. */
export function untangle(km: Lengths, tour: Tour): Tour {
  checkTour(km, tour);
  const n = tour.length;
  let gain = -ALIKE;
  let cut: [number, number] | null = null;
  for (let i = 0; i < n - 2; i++) {
    const a = tour[i];
    const b = tour[i + 1];
    for (let j = i + 2; j < (i ? n : n - 1); j++) {
      const c = tour[j];
      const d = tour[(j + 1) % n];
      const change = km[a][c] + km[b][d] - km[a][b] - km[c][d];
      if (change < gain) {
        gain = change - ALIKE;
        cut = [i, j];
      }
    }
  }
  if (!cut) return tour;
  const [i, j] = cut;
  return [...tour.slice(0, i + 1), ...tour.slice(i + 1, j + 1).reverse(), ...tour.slice(j + 1)];
}

/** `untangle` until nothing more is gained. */
export function untangled(km: Lengths, tour: Tour): Tour {
  let held = tour;
  for (;;) {
    const after = untangle(km, held);
    if (after === held) return held;
    held = after;
  }
}

/** The shortest round trip by dynamic programming: of all the orders of a set of pins only the best is carried on. */
export function shortest(km: Lengths): Shortest {
  const n = km.length;
  if (n > MOST_EXACT) throw new Error(`the exact method takes at most ${MOST_EXACT} pins`);
  const others = n - 1;
  const way = new Float64Array(others << others).fill(Infinity);
  const came = new Int8Array(others << others).fill(-1);
  let count = 0;
  for (let k = 0; k < others; k++) way[(1 << k) * others + k] = km[0][k + 1];
  for (let s = 1; s < 1 << others; s++)
    for (let k = 0; k < others; k++) {
      if (!((s >> k) & 1) || s === 1 << k) continue;
      const before = (s ^ (1 << k)) * others;
      const at = s * others + k;
      for (let j = 0; j < others; j++) {
        if (j === k || !((s >> j) & 1)) continue;
        count += 1;
        const total = way[before + j] + km[j + 1][k + 1];
        if (total < way[at] - ALIKE) {
          way[at] = total;
          came[at] = j;
        }
      }
    }
  let s = (1 << others) - 1;
  const home = (k: number) => way[s * others + k] + km[k + 1][0];
  let k = 0;
  for (let j = 1; j < others; j++) if (home(j) < home(k) - ALIKE) k = j;
  const tour = [0];
  while (k >= 0) {
    tour.push(k + 1);
    const from = came[s * others + k];
    s ^= 1 << k;
    k = from;
  }
  return { tour, km: length(km, tour), steps: count };
}

/** The shortest net over all pins but the first, with the first pin's two shortest legs; the legs at each pin. */
function net(km: Lengths, toll: readonly number[]): { value: number; legs: number[] } {
  const n = km.length;
  const key = new Array<number>(n).fill(Infinity);
  const joined = new Array<number>(n).fill(1);
  const taken = new Array<boolean>(n).fill(false);
  const legs = new Array<number>(n).fill(0);
  key[1] = 0;
  let total = 0;
  for (let round = 1; round < n; round++) {
    let here = -1;
    for (let k = 1; k < n; k++) if (!taken[k] && (here < 0 || key[k] < key[here])) here = k;
    taken[here] = true;
    if (here !== 1) {
      legs[here] += 1;
      legs[joined[here]] += 1;
      total += key[here];
    }
    for (let k = 1; k < n; k++) {
      const cost = km[here][k] + toll[here] + toll[k];
      if (!taken[k] && cost < key[k]) {
        key[k] = cost;
        joined[k] = here;
      }
    }
  }
  const first = toll.map((t, k) => [k ? km[0][k] + toll[0] + t : Infinity, k] as const).sort((a, b) => a[0] - b[0]);
  for (const [cost, k] of first.slice(0, 2)) {
    total += cost;
    legs[k] += 1;
  }
  legs[0] = 2;
  return { value: total - 2 * toll.reduce((a, b) => a + b, 0), legs };
}

/** A length no round trip can go below; `upper`, a known trip's, sets the pace. */
export function lowerBound(km: Lengths, upper: number): number {
  let toll = km.map(() => 0);
  let best = 0;
  let pace = 2;
  let waited = 0;
  for (let round = 0; round < BOUND_ROUNDS; round++) {
    const { value, legs } = net(km, toll);
    if (value > best + ALIKE) {
      best = value;
      waited = 0;
    } else if (++waited === PATIENCE) {
      pace /= 2;
      waited = 0;
    }
    const off = legs.reduce((sum, k) => sum + (k - 2) * (k - 2), 0);
    if (off === 0) return best;
    const step = (pace * (upper - value)) / off;
    toll = toll.map((t, k) => t + step * (legs[k] - 2));
  }
  return best;
}

/** Nothing tried yet; next is the trip in the pins' own order. */
export function begin(km: Lengths): Search {
  return {
    order: km.map((_, k) => k),
    tried: 0,
    best: [],
    best_km: Infinity,
    sum_km: 0,
    bins: new Array<number>(BINS).fill(0),
    done: false,
  };
}

/** The next order of all pins but the first, by the size of its numbers; false after the last. */
function advance(order: number[]): boolean {
  const n = order.length;
  let i = n - 2;
  while (i > 0 && order[i] >= order[i + 1]) i--;
  if (i === 0) return false;
  let j = n - 1;
  while (order[j] <= order[i]) j--;
  [order[i], order[j]] = [order[j], order[i]];
  for (let a = i + 1, b = n - 1; a < b; a++, b--) [order[a], order[b]] = [order[b], order[a]];
  return true;
}

/** The next `count` round trips tried, or as many as are left. */
export function goOn(km: Lengths, search: Search, count: number): Search {
  const n = km.length;
  if (search.order.length !== n || !(count >= 0)) throw new Error("a search goes on, on the board it began on");
  const order = [...search.order];
  const bins = [...search.bins];
  let { tried, best, best_km, sum_km, done } = search;
  const width = (2 * meanLength(km)) / BINS;
  for (let k = 0; k < count && !done; k++) {
    let here = km[order[n - 1]][order[0]];
    for (let i = 1; i < n; i++) here += km[order[i - 1]][order[i]];
    tried += 1;
    sum_km += here;
    bins[Math.min(BINS - 1, Math.floor(here / width))] += 1;
    if (here < best_km - ALIKE) {
      best = [...order];
      best_km = here;
    }
    // A trip and its reverse are one: only that with the smaller number behind the first pin.
    do {
      done = !advance(order) || order[1] === n - 1;
    } while (!done && order[1] > order[n - 1]);
  }
  return { order, tried, best, best_km, sum_km, bins, done };
}
