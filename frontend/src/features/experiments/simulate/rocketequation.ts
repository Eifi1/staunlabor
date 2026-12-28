/**
 * The fuel that carries the fuel, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/rocket_equation.py`,
 * held to it by `simulate.test.ts`.
 *
 * Why here: the rocket burns down at sixty frames a second and answers the sliders at once. No time loop: everything is closed form.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const LAUNCH_T = 100.0;
export const ESCAPE_KM_S = 11.186;
export const GOALS = { moon: 2.4, mars: 5.0, orbit: 9.7, earth: 11.2 } as const;
export const LEAST_LEFT_PCT = 4.0;

type Ends = readonly [number, number];
export const SPEED_KM_S: Ends = [0.5, 20.0];
export const EXHAUST_KM_S: Ends = [2.0, 9.0];

/** The engine's `Setup`: the speed the rocket is to gain and its exhaust's, km/s. */
export interface Setup {
  speed_km_s: number;
  exhaust_km_s: number;
}

/** The engine's `RocketequationFigures`. */
export interface RocketequationFigures {
  fuel_t: number;
  left_t: number;
  launch_t: number;
  more_pct: number;
  half_km_s: number;
  jet_mj_kg: number;
  fastest_km_s: number;
  widest_radii: number;
}

/** The engine's `Slice`: the fuel that brings the rocket up to `to_km_s`, and the mass left then. */
export interface Slice {
  to_km_s: number;
  fuel_t: number;
  left_t: number;
}

/** The engine's `Moment`. */
export interface Moment {
  left_t: number;
  speed_km_s: number;
}

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  const rows: [string, number, Ends][] = [
    ["the speed", s.speed_km_s, SPEED_KM_S],
    ["the exhaust speed", s.exhaust_km_s, EXHAUST_KM_S],
  ];
  for (const [name, value, [least, most]] of rows)
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most} km/s`);
}

/** The launch mass for each tonne that arrives. */
export function launchRatio(speedKmS: number, exhaustKmS: number): number {
  return Math.exp(speedKmS / exhaustKmS);
}

export function figures(s: Setup): RocketequationFigures {
  check(s);
  const ratio = launchRatio(s.speed_km_s, s.exhaust_km_s);
  const left = LAUNCH_T / ratio;
  const fastest = s.exhaust_km_s * Math.log(100 / LEAST_LEFT_PCT);
  return {
    fuel_t: LAUNCH_T - left,
    left_t: left,
    launch_t: ratio,
    more_pct: 100 * (launchRatio(1.0, s.exhaust_km_s) - 1),
    half_km_s: moment(s, 0.5).speed_km_s,
    jet_mj_kg: s.exhaust_km_s ** 2 / 2,
    fastest_km_s: fastest,
    widest_radii: fastest / ESCAPE_KM_S,
  };
}

export function slices(s: Setup): Slice[] {
  check(s);
  const out: Slice[] = [];
  let before = LAUNCH_T;
  for (let k = 1; k <= Math.ceil(s.speed_km_s); k += 1) {
    const to = Math.min(k, s.speed_km_s);
    const left = LAUNCH_T / launchRatio(to, s.exhaust_km_s);
    out.push({ to_km_s: to, fuel_t: before - left, left_t: left });
    before = left;
  }
  return out;
}

/** The rocket once the share `used` (0 to 1) of its fuel is gone. */
export function moment(s: Setup, used: number): Moment {
  check(s);
  if (!(used >= 0 && used <= 1)) throw new Error("the fuel used up is a share from 0 to 1");
  const left = LAUNCH_T - used * (LAUNCH_T - LAUNCH_T / launchRatio(s.speed_km_s, s.exhaust_km_s));
  return { left_t: left, speed_km_s: s.exhaust_km_s * Math.log(LAUNCH_T / left) };
}
