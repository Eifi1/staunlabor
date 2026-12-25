/**
 * The maple seed that spins as it falls, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/maple_seed.py` (the steady fall, the wing strip by strip, the start from rest,
 * the same wing flat, the wind and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and both falls follow at once. The page's start comes with the defaults. A
 * change to the model is made in Python first.
 */

export const AIR_KG_M3 = 1.22;
export const G_M_S2 = 9.81;
export const DESCENT_FACTOR = 3;
export const TIP_OVER_SINK = 2.5;
export const CENTRE = 0.285;
export const WINDAGE = 0.87;
export const PLATE_CD = 1.28;
export const STEP = 0.01;
export const END = 30;
export const SETTLED = 0.05;
export const SMALL = 0.05;
export const MASS_MG: readonly [number, number] = [30, 400];
export const AREA_CM2: readonly [number, number] = [2, 6];
export const LENGTH_CM: readonly [number, number] = [4.5, 8];
export const HEIGHT_M: readonly [number, number] = [1, 40];
export const WIND_M_S: readonly [number, number] = [0, 10];

/** The engine's `Seed`. */
export interface Seed {
  mass_mg: number;
  area_cm2: number;
  length_cm: number;
  height_m: number;
  wind_m_s: number;
}

/** The engine's `SeedMoment`: how far it has fallen and drifted, how fast it sinks and turns. */
export interface SeedMoment {
  t_s: number;
  fallen_m: number;
  drift_m: number;
  sink_m_s: number;
  turns_s: number;
}

/** The engine's `MapleseedFigures`. */
export interface MapleseedFigures {
  loading_n_m2: number;
  sink_m_s: number;
  flat_m_s: number;
  turns_s: number;
  tip_m_s: number;
  peak_m_s: number;
  settled_m: number;
  settled_s: number;
  time_s: number;
  flat_time_s: number;
  drift_m: number;
  flat_drift_m: number;
  lift: number;
  drag: number;
  drives_to: number;
  outer_half: number;
  as_plate: number;
  of_circle: number;
}

function checked(seed: Seed): void {
  const within = (value: number, [low, high]: readonly [number, number], what: string) => {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(what);
  };
  within(seed.mass_mg, MASS_MG, "the seed weighs 30 to 400 mg");
  within(seed.area_cm2, AREA_CM2, "its area is 2 to 6 square centimetres");
  within(seed.length_cm, LENGTH_CM, "it is 4.5 to 8 cm long");
  within(seed.height_m, HEIGHT_M, "it falls from 1 to 40 m");
  within(seed.wind_m_s, WIND_M_S, "the wind blows at 0 to 10 m/s");
}

/** The air's speed along the wing, summed with the place to the power 0, 1 and 2; `a` is the tip's over the sink speed. */
function sums(a: number): [number, number, number] {
  if (a < SMALL)
    return [1 + a ** 2 / 6 - a ** 4 / 40, 1 / 2 + a ** 2 / 8 - a ** 4 / 48, 1 / 3 + a ** 2 / 10 - a ** 4 / 56];
  const root = Math.sqrt(1 + a ** 2);
  const arc = Math.asinh(a);
  return [(root + arc / a) / 2, (root ** 3 - 1) / (3 * a ** 2), (a * (1 + 2 * a ** 2) * root - arc) / (8 * a ** 3)];
}

/** `C_L` and `C_D` of the model wing: no torque at the found tip speed, and the found descent factor. */
function coefficients(): [number, number] {
  const a = TIP_OVER_SINK;
  const [s0, s1, s2] = sums(a);
  const glide = (a * s2) / s1;
  const drag = DESCENT_FACTOR / (glide * a * s1 + s0);
  return [glide * drag, drag];
}

/** The two never change: worked out once. */
const [LIFT, DRAG] = coefficients();

/** At `share` of the way from the axis to the tip: the braking there over its mean along the wing, and the turning force
 *  times its arm in the same unit (above naught it drives, below it holds back). */
export function along(share: number): [number, number] {
  if (!(Number.isFinite(share) && share >= 0 && share <= 1)) throw new Error("a place on the wing is 0 to 1");
  const a = TIP_OVER_SINK * share;
  const air = Math.sqrt(1 + a ** 2) / DESCENT_FACTOR;
  return [air * (LIFT * a + DRAG), share * air * (LIFT - DRAG * a)];
}

function outerHalf(): number {
  const [s0, s1] = sums(TIP_OVER_SINK / 2);
  return 1 - ((LIFT * TIP_OVER_SINK * s1) / 4 + (DRAG * s0) / 2) / DESCENT_FACTOR;
}

/** The start's right-hand side in its own units: `v` in steady sink speeds, `w` the tip's speed in the same. */
function rates(v: number, w: number): [number, number] {
  if (v <= 0) return [1, 0];
  const [s0, s1, s2] = sums(w / v);
  const inertia = ((2 * CENTRE) / 3 - CENTRE ** 2) / (1 - CENTRE) ** 2;
  const brake = (v * (LIFT * w * s1 + DRAG * v * s0)) / DESCENT_FACTOR;
  const turn = (v * (LIFT * v * s1 - DRAG * w * s2)) / DESCENT_FACTOR;
  return [1 - brake, turn / inertia];
}

type Row = readonly [way: number, sink: number, tip: number];
let kept: readonly Row[] | null = null;

/** The fall from rest, one row every `STEP`: the way, the sink speed and the tip's, in the seed's own units. Once. */
export function startCurve(): readonly Row[] {
  if (kept) return kept;
  let [z, v, w] = [0, 0, 0];
  const rows: Row[] = [[z, v, w]];
  const h = STEP;
  for (let i = 0; i < Math.round(END / STEP); i++) {
    const [a1, b1] = rates(v, w);
    const [a2, b2] = rates(v + (h * a1) / 2, w + (h * b1) / 2);
    const [a3, b3] = rates(v + (h * a2) / 2, w + (h * b2) / 2);
    const [a4, b4] = rates(v + h * a3, w + h * b3);
    z += h * v + (h ** 2 * (a1 + a2 + a3)) / 6;
    v += (h * (a1 + 2 * a2 + 2 * a3 + a4)) / 6;
    w += (h * (b1 + 2 * b2 + 2 * b3 + b4)) / 6;
    rows.push([z, v, w]);
  }
  kept = rows;
  return rows;
}

function settledRow(): number {
  const rows = startCurve();
  let row = rows.length - 1;
  while (Math.abs(rows[row][1] - 1) <= SETTLED && Math.abs(rows[row][2] / TIP_OVER_SINK - 1) <= SETTLED) row -= 1;
  return row + 1;
}

const loading = (seed: Seed) => (seed.mass_mg * 1e-6 * G_M_S2) / (seed.area_cm2 * 1e-4);

/** The speed at which the air carries the weight. */
const steady = (seed: Seed, factor: number) => Math.sqrt(loading(seed) / ((AIR_KG_M3 / 2) * factor));

const radiusM = (seed: Seed) => ((1 - CENTRE) * seed.length_cm) / 100;

/** When the turning seed reaches the ground: along the start's curve, past its end at the steady speed. */
function fallTime(seed: Seed): number {
  const rows = startCurve();
  const sink = steady(seed, DESCENT_FACTOR);
  const way = (seed.height_m * G_M_S2) / sink ** 2;
  let low = 0;
  let high = rows.length - 1;
  if (way >= rows[high][0]) return ((high * STEP + way - rows[high][0]) * sink) / G_M_S2;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (rows[middle][0] <= way) low = middle;
    else high = middle;
  }
  const share = (way - rows[low][0]) / (rows[high][0] - rows[low][0]);
  return ((low + share) * STEP * sink) / G_M_S2;
}

/** The flat wing's fall, `z = (v²/g)·ln cosh(g·t/v)` turned round, written so that a long one does not overflow. */
function flatTime(seed: Seed): number {
  const speed = steady(seed, PLATE_CD);
  const x = (seed.height_m * G_M_S2) / speed ** 2;
  return (speed / G_M_S2) * (x + Math.log1p(Math.sqrt(-Math.expm1(-2 * x))));
}

function since(t: number): void {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("a time is naught or more");
}

/** The turning seed `tS` after it was let go; from the ground on, as it arrived. */
export function spinningAt(seed: Seed, tS: number): SeedMoment {
  checked(seed);
  since(tS);
  const rows = startCurve();
  const sink = steady(seed, DESCENT_FACTOR);
  const t = Math.min(tS, fallTime(seed));
  const at = (t * G_M_S2) / sink / STEP;
  const row = Math.min(Math.floor(at), rows.length - 2);
  const share = Math.min(at - row, 1);
  const mix = (column: 0 | 1 | 2) => rows[row][column] + share * (rows[row + 1][column] - rows[row][column]);
  const z = mix(0) + (at - row - share) * STEP;
  return {
    t_s: t,
    fallen_m: Math.min(seed.height_m, (z * sink ** 2) / G_M_S2),
    drift_m: WINDAGE * seed.wind_m_s * t,
    sink_m_s: mix(1) * sink,
    turns_s: (mix(2) * sink) / radiusM(seed) / (2 * Math.PI),
  };
}

/** The same wing flat and without turning, `tS` after it was let go. */
export function flatAt(seed: Seed, tS: number): SeedMoment {
  checked(seed);
  since(tS);
  const speed = steady(seed, PLATE_CD);
  const t = Math.min(tS, flatTime(seed));
  const y = (G_M_S2 * t) / speed;
  const fallen = (speed ** 2 / G_M_S2) * (y + Math.log1p(Math.exp(-2 * y)) - Math.log(2));
  return {
    t_s: t,
    fallen_m: Math.min(seed.height_m, Math.max(0, fallen)),
    drift_m: WINDAGE * seed.wind_m_s * t,
    sink_m_s: speed * Math.tanh(y),
    turns_s: 0,
  };
}

/** The page's numbers for one seed. */
export function figures(seed: Seed): MapleseedFigures {
  checked(seed);
  const rows = startCurve();
  const sink = steady(seed, DESCENT_FACTOR);
  const radius = radiusM(seed);
  const settled = settledRow();
  const [time, flat] = [fallTime(seed), flatTime(seed)];
  return {
    loading_n_m2: loading(seed),
    sink_m_s: sink,
    flat_m_s: steady(seed, PLATE_CD),
    turns_s: (TIP_OVER_SINK * sink) / radius / (2 * Math.PI),
    tip_m_s: TIP_OVER_SINK * sink,
    peak_m_s: rows.reduce((most, [, v]) => Math.max(most, v), 0) * sink,
    settled_m: (rows[settled][0] * sink ** 2) / G_M_S2,
    settled_s: (settled * STEP * sink) / G_M_S2,
    time_s: time,
    flat_time_s: flat,
    drift_m: WINDAGE * seed.wind_m_s * time,
    flat_drift_m: WINDAGE * seed.wind_m_s * flat,
    lift: LIFT,
    drag: DRAG,
    drives_to: LIFT / DRAG / TIP_OVER_SINK,
    outer_half: outerHalf(),
    as_plate: DESCENT_FACTOR / PLATE_CD,
    of_circle: (seed.area_cm2 * 1e-4) / (Math.PI * radius ** 2),
  };
}
