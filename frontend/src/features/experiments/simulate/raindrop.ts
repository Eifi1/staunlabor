/**
 * How fast rain falls, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/raindrop_fall.py` — van Boxel's drag
 * on a drop, its end speed by halving, the fall from rest by Runge–Kutta, the
 * same fall without air, the drop's shape and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the drop's size and its height, and the drops of
 * the drawing fall side by side at 60 frames a second. A fall is computed once
 * per setting and read off as the clock runs. Gunn and Kinzer's measured speeds
 * come along for the trick's chart. A change to the model is made in Python
 * first.
 */

export const G = 9.81;
export const WATER_KG_M3 = 1000.0;
export const AIR_KG_M3 = 1.2041;
export const AIR_PA_S = 18e-6;
export const SURFACE_N_M = 0.073;
export const STIR = 0.16;
export const FLAT_A = 0.013;
export const FLAT_B = 2.28;
export const FLAT_C = 2.12;
export const LEAST_M = 1e-5;
export const MOST_M = 6e-3;
export const LOWEST_M = 0.5;
export const HIGHEST_M = 5000.0;
export const CLOUD_DROPLET_M = 2e-5;
export const NEARLY = 0.95;
export const STEPS_PER_TAU = 50;
export const TAUS = 20;

/** Gunn and Kinzer's measurements of 1949: the diameter in mm, the speed in cm/s. */
export const MEASURED: readonly (readonly [number, number])[] = [
  [0.1, 27],
  [0.2, 72],
  [0.3, 117],
  [0.4, 162],
  [0.5, 206],
  [0.6, 247],
  [0.7, 287],
  [0.8, 327],
  [0.9, 367],
  [1.0, 403],
  [1.2, 464],
  [1.4, 517],
  [1.6, 565],
  [1.8, 609],
  [2.0, 649],
  [2.2, 690],
  [2.4, 727],
  [2.6, 757],
  [2.8, 782],
  [3.0, 806],
  [3.2, 826],
  [3.4, 844],
  [3.6, 860],
  [3.8, 872],
  [4.0, 883],
  [4.2, 892],
  [4.4, 898],
  [4.6, 903],
  [4.8, 907],
  [5.0, 909],
  [5.2, 912],
  [5.4, 914],
  [5.6, 916],
  [5.8, 917],
];

/** The engine's `Drop`: how big, as a ball of the same water, and how high it is let go. */
export interface Drop {
  diameter_m: number;
  height_m: number;
}

/** The engine's `Fall`: the speed and the depth fallen every `step_s`, then the end speed. */
export interface Fall {
  step_s: number;
  end_ms: number;
  speeds: readonly number[];
  depths: readonly number[];
}

/** The engine's `RaindropFigures`. */
export interface RaindropFigures {
  ground_ms: number;
  end_ms: number;
  fall_s: number;
  nearly_m: number;
  nearly_s: number;
  bare_ms: number;
  bare_s: number;
  axis_ratio: number;
  mass_kg: number;
  droplets: number;
}

function dropOk(d: number): void {
  if (!(Number.isFinite(d) && d >= LEAST_M && d <= MOST_M)) {
    throw new Error("a drop is 0.01 to 6 mm across");
  }
}

function checkDrop(drop: Drop): void {
  dropOk(drop.diameter_m);
  if (!(Number.isFinite(drop.height_m) && drop.height_m >= LOWEST_M && drop.height_m <= HIGHEST_M)) {
    throw new Error("the drop falls 0.5 to 5000 m");
  }
}

const reynolds = (d: number, v: number) => (AIR_KG_M3 * v * d) / AIR_PA_S;
const weber = (d: number, v: number) => (AIR_KG_M3 * v * v * d) / SURFACE_N_M;
const stirring = (re: number) => 1 + STIR * re ** (2 / 3);
const flattening = (we: number) => 1 + FLAT_A * (we + FLAT_B) ** FLAT_C - FLAT_A * FLAT_B ** FLAT_C;

/** The drag on a drop, m/s² of its own mass; without `flat` the model lacks its second factor. */
export function braking(d: number, v: number, flat = true): number {
  const shape = flat ? flattening(weber(d, v)) : 1;
  return (18 * AIR_PA_S * v * stirring(reynolds(d, v)) * shape) / (WATER_KG_M3 * d * d);
}

const stokesMs = (d: number) => (WATER_KG_M3 * G * d * d) / (18 * AIR_PA_S);

/** The speed at which the drag is the weight, by a hundred halvings under Stokes's speed. */
export function endMs(d: number, flat = true): number {
  dropOk(d);
  let low = 0;
  let high = stokesMs(d);
  for (let k = 0; k < 100; k += 1) {
    const middle = (low + high) / 2;
    if (braking(d, middle, flat) < G) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The drop let go from rest, `TAUS` times `V_end/g` long. */
export function fall(d: number): Fall {
  const end = endMs(d);
  const h = end / G / STEPS_PER_TAU;
  let v = 0;
  let z = 0;
  const speeds = [v];
  const depths = [z];
  for (let k = 0; k < STEPS_PER_TAU * TAUS; k += 1) {
    const a = G - braking(d, v);
    const b = G - braking(d, v + (h / 2) * a);
    const c = G - braking(d, v + (h / 2) * b);
    const e = G - braking(d, v + h * c);
    z += h * v + ((h * h) / 6) * (a + b + c);
    v += (h / 6) * (a + 2 * b + 2 * c + e);
    speeds.push(v);
    depths.push(z);
  }
  return { step_s: h, end_ms: end, speeds, depths };
}

/** The speed and the depth fallen `t` seconds after the start. */
export function stateAt(way: Fall, t: number): [number, number] {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("the clock starts at naught");
  const last = way.speeds.length - 1;
  const at = t / way.step_s;
  if (at >= last) return [way.end_ms, way.depths[last] + way.end_ms * (t - last * way.step_s)];
  const i = Math.floor(at);
  const f = at - i;
  const v = way.speeds[i] + f * (way.speeds[i + 1] - way.speeds[i]);
  return [v, way.depths[i] + f * (way.depths[i + 1] - way.depths[i])];
}

/** The last entry of a rising list that is not over `x` (Python's `bisect_right − 1`). */
function lastUpTo(list: readonly number[], x: number): number {
  let low = 0;
  let high = list.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (x < list[middle]) high = middle;
    else low = middle + 1;
  }
  return low - 1;
}

/** When the drop has fallen `depth` metres. */
export function timeTo(way: Fall, depth: number): number {
  if (!(Number.isFinite(depth) && depth >= 0)) throw new Error("a drop falls down, not up");
  const last = way.depths.length - 1;
  if (depth >= way.depths[last]) return last * way.step_s + (depth - way.depths[last]) / way.end_ms;
  const i = lastUpTo(way.depths, depth);
  return (i + (depth - way.depths[i]) / (way.depths[i + 1] - way.depths[i])) * way.step_s;
}

/** After how many seconds and metres the drop falls at 95 % of its end speed. */
function nearly(way: Fall): [number, number] {
  const wanted = NEARLY * way.end_ms;
  const i = lastUpTo(way.speeds, wanted);
  const t = (i + (wanted - way.speeds[i]) / (way.speeds[i + 1] - way.speeds[i])) * way.step_s;
  return [t, stateAt(way, t)[1]];
}

/** The speed after `depth` metres without any air, and the time they take. */
export const bareMs = (depth: number): number => Math.sqrt(2 * G * depth);
const bareS = (depth: number) => Math.sqrt((2 * depth) / G);

/** How high to how broad the drop is at its end speed, from Green's balance by a hundred halvings. */
export function axisRatio(d: number): number {
  dropOk(d);
  const length = Math.sqrt(SURFACE_N_M / (G * (WATER_KG_M3 - AIR_KG_M3)));
  let low = 0.1;
  let high = 1;
  for (let k = 0; k < 100; k += 1) {
    const x = (low + high) / 2;
    const under = Math.max(0, x ** -2 - 2 * x ** (-1 / 3) + 1);
    if (length * x ** (-1 / 6) * Math.sqrt(under) > d / 2) low = x;
    else high = x;
  }
  return (low + high) / 2;
}

/** The page's figures; `way` is the fall of `drop.diameter_m`, where the page has it already. */
export function figures(drop: Drop, way: Fall = fall(drop.diameter_m)): RaindropFigures {
  checkDrop(drop);
  const { diameter_m: d, height_m: h } = drop;
  const lands = timeTo(way, h);
  const ground = stateAt(way, lands)[0];
  const [soonS, soonM] = nearly(way);
  return {
    ground_ms: ground,
    end_ms: way.end_ms,
    fall_s: lands,
    nearly_m: soonM,
    nearly_s: soonS,
    bare_ms: bareMs(h),
    bare_s: bareS(h),
    axis_ratio: axisRatio(d),
    mass_kg: (WATER_KG_M3 * Math.PI * d ** 3) / 6,
    droplets: (d / CLOUD_DROPLET_M) ** 3,
  };
}
