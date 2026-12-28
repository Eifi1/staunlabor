/**
 * The wire that remembers, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/shape_memory.py`: a wire of nickel and
 * titanium bent, let go and warmed, by Brinson's model of its two crystal forms; held to it by `simulate.test.ts`.
 *
 * Why here: the wire, its layers and the curve move while they are watched and follow the sliders at once. A change to the model is made in Python
 * first.
 */

const UPRIGHT_MPA = 67_000;
const LEANING_MPA = 26_300;
const COOL_START_C = 18.4;
const COOL_END_C = 9;
const WARM_START_C = 34.5;
const WARM_END_C = 49;
const TURN_START_MPA = 100;
const TURN_END_MPA = 170;
const BEND_MPA_K = 8;
const WARM_MPA_K = 13.8;
const STRAIN_MOST = 0.067;
const LENGTH_MM = 40;
const THICK_MM = 1;
const HALVINGS = 60;

export const ANGLE_DEG: readonly [number, number] = [5, 270];
export const BEND_C: readonly [number, number] = [0, 40];
export const BATH_C: readonly [number, number] = [20, 80];
export const SHIFT_K: readonly [number, number] = [-32, 0];
export const STEPS = 3;

/** The engine's `Setup`. */
export interface Setup {
  angle_deg: number;
  bend_c: number;
  bath_c: number;
  shift_k: number;
}

/** The engine's `Moment`. */
export interface Moment {
  angle_deg: number;
  strain: number;
  stress_mpa: number;
  celsius: number;
  turned: number;
  twinned: number;
}

/** The engine's `WireFigures`. */
export interface WireFigures {
  strain: number;
  radius_mm: number;
  start_mpa: number;
  stress_mpa: number;
  turned: number;
  freed_deg: number;
  left_deg: number;
  warm_start_c: number;
  warm_end_c: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the bend, degrees,", s.angle_deg, ANGLE_DEG],
    ["the wire's temperature, °C,", s.bend_c, BEND_C],
    ["the water's temperature, °C,", s.bath_c, BATH_C],
    ["the alloy's shift, K,", s.shift_k, SHIFT_K],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is from ${least} to ${most}`);
  }
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** From 1 at `start` to 0 at `end` along half a cosine, and level outside. */
function fall(value: number, start: number, end: number): number {
  const along = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return (1 + Math.cos(Math.PI * along)) / 2;
}

const twinnedAt = (celsius: number) => fall(celsius, COOL_END_C, COOL_START_C);

const startMpa = (celsius: number) => TURN_START_MPA + BEND_MPA_K * Math.max(0, celsius - COOL_START_C);

const strainUnder = (stress: number, turned: number, twinned: number) =>
  stress / (UPRIGHT_MPA + (turned + twinned) * (LEANING_MPA - UPRIGHT_MPA)) + STRAIN_MOST * turned;

/** The stress that bends the outermost fibre by `strain`, and the shares then turned one way and still leaning to and fro. */
function bend(strain: number, celsius: number): [number, number, number] {
  const start = startMpa(celsius);
  const end = start + TURN_END_MPA - TURN_START_MPA;
  const before = twinnedAt(celsius);
  const shares = (stress: number): [number, number] => {
    const turned = 1 - fall(stress, start, end);
    return [turned, before * (1 - turned)];
  };
  let low = 0;
  let high = end;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (strainUnder(middle, ...shares(middle)) < strain) low = middle;
    else high = middle;
  }
  const stress = (low + high) / 2;
  return [stress, ...shares(stress)];
}

const strainOf = (angleDeg: number) => (radians(angleDeg) * THICK_MM) / (2 * LENGTH_MM);

/** The wire at `step`: bent from 0 to 1, let go from 1 to 2, warmed from 2 to 3. */
export function moment(s: Setup, step: number): Moment {
  checkSetup(s);
  if (!(step >= 0 && step <= STEPS)) throw new Error(`the step is from 0 to ${STEPS}`);
  const whole = strainOf(s.angle_deg);
  const own = s.bend_c - s.shift_k;
  let [stress, turned, twinned] = bend(whole * Math.min(1, step), own);
  const celsius = s.bend_c + (s.bath_c - s.bend_c) * Math.max(0, step - 2);
  if (step > 1) {
    stress *= Math.max(0, 2 - step);
    // A stress keeps the leaning form alive, as if the wire were colder; cooler water changes nothing any more.
    const kept = fall(Math.max(own, celsius - s.shift_k) - stress / WARM_MPA_K, WARM_START_C, WARM_END_C);
    turned *= kept;
    twinned *= kept;
  }
  const strain = strainUnder(stress, turned, twinned);
  return { angle_deg: (s.angle_deg * strain) / whole, strain, stress_mpa: stress, celsius, turned, twinned };
}

export function figures(s: Setup): WireFigures {
  const bent = moment(s, 1);
  return {
    strain: strainOf(s.angle_deg),
    radius_mm: LENGTH_MM / radians(s.angle_deg),
    start_mpa: startMpa(s.bend_c - s.shift_k),
    stress_mpa: bent.stress_mpa,
    turned: bent.turned,
    freed_deg: moment(s, 2).angle_deg,
    left_deg: moment(s, STEPS).angle_deg,
    warm_start_c: WARM_START_C + s.shift_k,
    warm_end_c: WARM_END_C + s.shift_k,
  };
}
