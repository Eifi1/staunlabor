/**
 * The shadow with a halo, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/glory_brocken.py`: Mie's sum
 * over a round droplet, its light in the screen's three colours at every angle, the red rings in it, and the aeroplane's shadow. Held to
 * it by `simulate.test.ts`.
 *
 * Why here: the rings follow the slider for the droplets' size, and the shadow shrinks frame by frame as the aeroplane climbs. A change
 * to the model is made in Python first.
 */

import { linearRgb, matching, planck, type Rgb } from "./colour";

export type Side = "glory" | "corona";

export const RADIUS_UM = [4.0, 20.0] as const;
export const SPREAD_PCT = [0.0, 20.0] as const;
export const CLOUD_M = [100.0, 2000.0] as const;
export const SEAT_PCT = [0.0, 100.0] as const;
export const LENGTH_M = 37.57;
export const SUN_RADIUS_DEG = 1919.5 / 7200;
const SUN_K = 5778.0;
const SEEN_NM = [400.0, 700.0] as const;
const INDEX_STEP_NM = 25.0;
const WATER_INDEX: readonly number[] = [
  1.34451, 1.34235, 1.34055, 1.33903, 1.33772, 1.33659, 1.3356, 1.33472, 1.33393, 1.33322, 1.33257, 1.33197, 1.33141,
];
export const STEP_DEG = 0.06;
const ANGLES = 151;
const STEPS = 240;
const SIZES = 21;
const REACH = 2.0;
const MOST_TERMS = 500;
const SUN_POINTS: readonly (readonly [number, number])[] = [
  [0.0, 1],
  [0.58, 6],
  [0.9, 12],
];
const SOUGHT_DEG_UM = [10.0, 100.0] as const;
const LEAST_RISE = 0.05;
const EXPOSED_DEG_UM: Readonly<Record<Side, number>> = { glory: 10.0, corona: 16 };

/** The engine's `Setup`. */
export interface Setup {
  side: Side;
  radius_um: number;
  spread_pct: number;
  cloud_m: number;
  seat_pct: number;
}

/** The engine's `GloryFigures`. */
export interface GloryFigures {
  rings_deg: number[];
  count: number;
  detour_um: number | null;
  ring_m: number | null;
  nose_deg: number | null;
  tail_deg: number | null;
  exposure: number;
}

const radians = (deg: number) => deg * (Math.PI / 180);
const degrees = (rad: number) => rad * (180 / Math.PI);
const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;

function check(setup: Setup): void {
  if (setup.side !== "glory" && setup.side !== "corona")
    throw new RangeError("one looks at the glory or at the corona");
  if (!within(setup.radius_um, RADIUS_UM)) throw new RangeError("a droplet's radius is 4 to 20 micrometres");
  if (!within(setup.spread_pct, SPREAD_PCT)) throw new RangeError("the droplets' radii spread by 0 to 20 percent");
  if (!within(setup.cloud_m, CLOUD_M)) throw new RangeError("the cloud lies 100 to 2000 metres below");
  if (!within(setup.seat_pct, SEAT_PCT)) throw new RangeError("the seat is 0 to 100 percent of the way to the tail");
}

function indexAt(nm: number): number {
  const at = Math.min(Math.max((nm - SEEN_NM[0]) / INDEX_STEP_NM, 0), WATER_INDEX.length - 1);
  const k = Math.min(Math.trunc(at), WATER_INDEX.length - 2);
  return WATER_INDEX[k] + (at - k) * (WATER_INDEX[k + 1] - WATER_INDEX[k]);
}

/** Mie's coefficients, as the sums and the gaps of the two, real and imaginary parts. */
interface Coefficients {
  terms: number;
  sums: [Float64Array, Float64Array];
  gaps: [Float64Array, Float64Array];
}

function coefficients(x: number, index: number): Coefficients {
  const terms = Math.trunc(x + 4 * x ** (1 / 3) + 2);
  const inside = index * x;
  // The logarithmic derivative inside the droplet, from far above downwards, where that is stable.
  const slope = new Float64Array(Math.trunc(Math.max(terms, inside)) + 17);
  for (let n = slope.length - 1; n > 0; n--) slope[n - 1] = n / inside - 1 / (slope[n] + n / inside);
  let [psiBefore, psi] = [Math.cos(x), Math.sin(x)];
  let [chiBefore, chi] = [-Math.sin(x), Math.cos(x)];
  const make = (): [Float64Array, Float64Array] => [new Float64Array(terms), new Float64Array(terms)];
  const [sums, gaps] = [make(), make()];
  for (let n = 1; n <= terms; n++) {
    const psiNext = ((2 * n - 1) / x) * psi - psiBefore;
    const chiNext = ((2 * n - 1) / x) * chi - chiBefore;
    const part = (ratio: number): [number, number] => {
      const p = ratio * psiNext - psi;
      const q = ratio * chiNext - chi;
      return [(p * p) / (p * p + q * q), (p * q) / (p * p + q * q)];
    };
    const a = part(slope[n] / index + n / x);
    const b = part(slope[n] * index + n / x);
    for (const i of [0, 1]) {
      sums[i][n - 1] = a[i] + b[i];
      gaps[i][n - 1] = a[i] - b[i];
    }
    [psiBefore, psi, chiBefore, chi] = [psi, psiNext, chi, chiNext];
  }
  return { terms, sums, gaps };
}

type Angular = [Float64Array, Float64Array][];

function angularOf(side: Side): Angular {
  const towards = side === "corona" ? 1 : -1;
  return Array.from({ length: ANGLES }, (_, k) => {
    const mu = towards * Math.cos(radians(k * STEP_DEG));
    let [before, pi] = [0, 1];
    const plus = new Float64Array(MOST_TERMS);
    const minus = new Float64Array(MOST_TERMS);
    for (let n = 1; n <= MOST_TERMS; n++) {
      const tau = n * mu * pi - (n + 1) * before;
      const weight = (2 * n + 1) / (n * (n + 1)) / Math.SQRT2;
      plus[n - 1] = weight * (pi + tau);
      minus[n - 1] = weight * (pi - tau);
      [before, pi] = [pi, ((2 * n + 1) * mu * pi - (n + 1) * before) / n];
    }
    return [plus, minus];
  });
}

const ANGULAR = new Map<Side, Angular>();

/** Worked out once a side: the angles never change. */
function angular(side: Side): Angular {
  const found = ANGULAR.get(side) ?? angularOf(side);
  ANGULAR.set(side, found);
  return found;
}

/** The light at every angle: the squares of the four sums, added up. */
function scattered(side: Side, x: number, index: number): number[] {
  const { terms, sums, gaps } = coefficients(x, index);
  const [sumRe, sumIm] = sums;
  const [gapRe, gapIm] = gaps;
  return angular(side).map(([plus, minus]) => {
    let [a, b, c, d] = [0, 0, 0, 0];
    for (let n = 0; n < terms; n++) {
      a += sumRe[n] * plus[n];
      b += sumIm[n] * plus[n];
      c += gapRe[n] * minus[n];
      d += gapIm[n] * minus[n];
    }
    return a ** 2 + b ** 2 + c ** 2 + d ** 2;
  });
}

function tint(x: number, radiusUm: number, spread: number, step: number): [Rgb, Rgb] {
  const plain: Rgb = [0, 0, 0];
  const scaled: Rgb = [0, 0, 0];
  const offs = spread > 0 ? Array.from({ length: SIZES }, (_, k) => REACH * ((2 * k) / (SIZES - 1) - 1)) : [0];
  const bells = offs.map((off) => Math.exp((-off * off) / 2));
  const all = bells.reduce((sum, bell) => sum + bell, 0);
  offs.forEach((off, k) => {
    const nm = (2 * Math.PI * radiusUm * (1 + spread * off) * 1000) / x;
    if (!within(nm, SEEN_NM)) return;
    const power = ((planck(nm, SUN_K) * bells[k]) / all) * nm * step;
    linearRgb(matching(nm).map((eye) => power * eye)).forEach((part, i) => {
      plain[i] += part;
      scaled[i] += (part * (nm / 1000) ** 2) / (8 * Math.PI ** 2);
    });
  });
  return [plain, scaled];
}

/** The Sun's disc as points of equal weight, degrees to the right and up from its middle. */
export function sunPoints(): [number, number][] {
  return SUN_POINTS.flatMap(([out, many]) =>
    Array.from({ length: many }, (_, k): [number, number] => [
      SUN_RADIUS_DEG * out * Math.cos((2 * Math.PI * k) / many),
      SUN_RADIUS_DEG * out * Math.sin((2 * Math.PI * k) / many),
    ]),
  );
}

/** The light at an angle, straight between the steps; past the last one, the last one's. */
export function lightAt(rows: readonly Rgb[], deg: number): Rgb {
  const at = Math.min(deg / STEP_DEG, ANGLES - 1);
  const j = Math.min(Math.trunc(at), ANGLES - 2);
  const part = (i: 0 | 1 | 2) => rows[j][i] + (at - j) * (rows[j + 1][i] - rows[j][i]);
  return [part(0), part(1), part(2)];
}

function smeared(rows: readonly Rgb[]): Rgb[] {
  const points = sunPoints();
  return rows.map((_, k) => {
    const total: Rgb = [0, 0, 0];
    for (const [right, up] of points) {
      lightAt(rows, Math.hypot(k * STEP_DEG + right, up)).forEach((part, i) => (total[i] += part));
    }
    return [total[0] / points.length, total[1] / points.length, total[2] / points.length];
  });
}

/** What a droplet sends at every angle: the screen's red, green and blue, square micrometres a steradian, sunlight being white. */
export function light(side: Side, radiusUm: number, spreadPct: number): Rgb[] {
  check({ side, radius_um: radiusUm, spread_pct: spreadPct, cloud_m: CLOUD_M[0], seat_pct: 0 });
  const spread = spreadPct / 100;
  const around = 2 * Math.PI * radiusUm * 1000;
  const low = (around * (1 - REACH * spread)) / SEEN_NM[1];
  const high = (around * (1 + REACH * spread)) / SEEN_NM[0];
  const step = Math.log(high / low) / STEPS;
  const white = [0, 0, 0];
  const rows = Array.from({ length: ANGLES }, (): Rgb => [0, 0, 0]);
  for (let j = 0; j < STEPS; j++) {
    const x = low * Math.exp((j + 0.5) * step);
    const [plain, scaled] = tint(x, radiusUm, spread, step);
    plain.forEach((part, i) => (white[i] += part));
    scattered(side, x, indexAt(around / x)).forEach((sent, k) => {
      for (let i = 0; i < 3; i++) rows[k][i] += scaled[i] * sent;
    });
  }
  return smeared(rows.map(([r, g, b]) => [r / white[0], g / white[1], b / white[2]]));
}

function redness(rgb: Rgb): number {
  const [r, g, b] = rgb.map((part) => Math.max(0, part));
  return r / (r + g + b);
}

/** The red rings that stand out, degrees from the middle: where red has the greatest share of the light. */
function rings(radiusUm: number, rows: readonly Rgb[]): number[] {
  const share = rows.map(redness);
  const found: number[] = [];
  for (let k = 1; k < ANGLES - 1; k++) {
    if (!(share[k] > share[k - 1] && share[k] >= share[k + 1])) continue;
    let valley = k;
    while (valley > 0 && share[valley - 1] <= share[valley]) valley--;
    // The top of the parabola through the three points.
    const top = k + (share[k - 1] - share[k + 1]) / (2 * (share[k - 1] - 2 * share[k] + share[k + 1]));
    const sought = within(top * STEP_DEG * radiusUm, SOUGHT_DEG_UM);
    if (sought && share[k] - share[valley] >= LEAST_RISE) found.push(top * STEP_DEG);
  }
  return found;
}

/** `rows` is what `light` gives for the setup's side and droplets: the page keeps it while the aeroplane climbs. */
export function figures(setup: Setup, rows: readonly Rgb[]): GloryFigures {
  check(setup);
  const found = rings(setup.radius_um, rows);
  const first = found.length > 0 ? found[0] : null;
  const glory = setup.side === "glory";
  const exposed = rows.filter((_, k) => k * STEP_DEG * setup.radius_um >= EXPOSED_DEG_UM[setup.side]);
  const ahead = (LENGTH_M * setup.seat_pct) / 100;
  return {
    rings_deg: found.slice(0, 3),
    count: found.length,
    detour_um: first === null ? null : 2 * setup.radius_um * Math.sin(radians(first)),
    ring_m: glory && first !== null ? setup.cloud_m * Math.tan(radians(first)) : null,
    nose_deg: glory ? degrees(Math.atan(ahead / setup.cloud_m)) : null,
    tail_deg: glory ? degrees(Math.atan((LENGTH_M - ahead) / setup.cloud_m)) : null,
    exposure: Math.max(...exposed.map((row) => Math.max(...row))),
  };
}
