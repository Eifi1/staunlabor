/**
 * The wheel in the wind, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/betz_limit.py`: Betz's shares of the
 * wind (gone round, still moving, caught), the reference machine's power, its
 * year in Rayleigh's winds, and the drawing's tube of air with its dots, held
 * to it by `simulate.test.ts`.
 *
 * Why here: the reader brakes the wheel with a slider while the air flows, and
 * the drawing, the bar and the charts follow at once. Not ported: the page's
 * start, which comes with the defaults, and Haldenstein's yield, which only
 * the text names. A change to the model is made in Python first.
 */

export const AIR_KG_M3 = 1.225;
export const BEST_REST = 1 / 3;
export const BETZ = 16 / 27;
export const MACHINE_KW = 5000;
export const MACHINE_M = 126;
export const MACHINE_SHARE = 0.482;
export const GENERATOR = 0.944;
export const CUT_IN = 3;
export const CUT_OUT = 25;
export const HOURS = 8760;
export const STEPS = 200;
export const WIND_M_S = [0, 40] as const;
export const MEAN_M_S = [1, 15] as const;
export const DIAMETER_M = [1, 300] as const;
export const REACH = 5.6;
export const GAP = 0.7;
export const STEP = 0.1;

/** The engine's `Wheel`: the wind, the wheel across, what is left of the wind behind, the year's mean wind. */
export interface Wheel {
  wind_m_s: number;
  diameter_m: number;
  rest: number;
  mean_m_s: number;
}

/** The engine's `WindturbineFigures`. */
export interface WindturbineFigures {
  circle_m2: number;
  wheel_m_s: number;
  behind_m_s: number;
  round_share: number;
  left_share: number;
  caught_share: number;
  ahead_m: number;
  behind_m: number | null;
  wind_kw: number;
  caught_kw: number;
  best_kw: number;
  machine_kw: number;
  rated_kw: number;
  rated_m_s: number;
  year_mwh: number;
  capacity: number;
  even_mwh: number;
}

function restOk(rest: number): void {
  if (!(rest >= 0 && rest <= 1)) throw new Error("what is left of the wind is naught to all of it");
}

/** The engine's `Wheel.__post_init__`: the same bounds, the same refusals. */
function checkWheel(w: Wheel): void {
  const bounded = [
    ["the wind in m/s", w.wind_m_s, WIND_M_S],
    ["the wheel in metres", w.diameter_m, DIAMETER_M],
    ["the year's wind in m/s", w.mean_m_s, MEAN_M_S],
  ] as const;
  for (const [name, value, [low, high]] of bounded) {
    if (!(value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
  restOk(w.rest);
}

export function throughShare(rest: number): number {
  restOk(rest);
  return (1 + rest) / 2;
}

export function givenShare(rest: number): number {
  restOk(rest);
  return 1 - rest * rest;
}

export function caughtShare(rest: number): number {
  return throughShare(rest) * givenShare(rest);
}

export function windWM2(wind: number): number {
  return 0.5 * AIR_KG_M3 * wind ** 3;
}

export function ratedWM2(): number {
  return (1000 * MACHINE_KW) / ((Math.PI * MACHINE_M ** 2) / 4);
}

function ratedMS(): number {
  return (ratedWM2() / (MACHINE_SHARE * GENERATOR * windWM2(1))) ** (1 / 3);
}

export function machineWM2(wind: number): number {
  if (!(wind >= CUT_IN && wind <= CUT_OUT)) return 0;
  return Math.min(ratedWM2(), MACHINE_SHARE * GENERATOR * windWM2(wind));
}

function often(wind: number, mean: number): number {
  const s = (Math.PI / 4) * (wind / mean) ** 2;
  return ((Math.PI / 2) * wind * Math.exp(-s)) / mean ** 2;
}

function above(wind: number, mean: number): number {
  return Math.exp((-Math.PI / 4) * (wind / mean) ** 2);
}

function capacity(mean: number): number {
  const full = ratedMS();
  const h = (full - CUT_IN) / STEPS;
  let total = 0;
  for (let i = 0; i <= STEPS; i += 1) {
    const v = CUT_IN + i * h;
    const weight = i === 0 || i === STEPS ? 1 : i % 2 ? 4 : 2;
    total += weight * (v / full) ** 3 * often(v, mean);
  }
  return (total * h) / 3 + above(full, mean) - above(CUT_OUT, mean);
}

export function figures(w: Wheel): WindturbineFigures {
  checkWheel(w);
  const circle = (Math.PI * w.diameter_m ** 2) / 4;
  const through = throughShare(w.rest);
  const windKw = (windWM2(w.wind_m_s) * circle) / 1000;
  const rated = (ratedWM2() * circle) / 1000;
  const share = capacity(w.mean_m_s);
  return {
    circle_m2: circle,
    wheel_m_s: w.wind_m_s * through,
    behind_m_s: w.wind_m_s * w.rest,
    round_share: 1 - through,
    left_share: through * w.rest * w.rest,
    caught_share: caughtShare(w.rest),
    ahead_m: w.diameter_m * Math.sqrt(through),
    behind_m: w.rest > 0 ? w.diameter_m * Math.sqrt(through / w.rest) : null,
    wind_kw: windKw,
    caught_kw: windKw * caughtShare(w.rest),
    best_kw: windKw * BETZ,
    machine_kw: (machineWM2(w.wind_m_s) * circle) / 1000,
    rated_kw: rated,
    rated_m_s: ratedMS(),
    year_mwh: (rated * HOURS * share) / 1000,
    capacity: share,
    even_mwh: (((machineWM2(w.mean_m_s) * circle) / 1000) * HOURS) / 1000,
  };
}

/** The air's speed in the tube, of the free wind, `x` radii behind the wheel. */
export function speedShare(rest: number, x: number): number {
  restOk(rest);
  return 1 - ((1 - rest) / 2) * (1 + x / Math.sqrt(1 + x * x));
}

/** The tube's radius there, in the wheel's. */
export function radiusShare(rest: number, x: number): number {
  return Math.sqrt(throughShare(rest) / speedShare(rest, x));
}

/** Where the dots in the tube are, in radii behind the wheel, `shift` of a gap on. */
export function marks(rest: number, shift: number): number[] {
  if (!(shift >= 0 && shift < 1)) throw new Error("the shift is naught to less than a whole gap");
  const places: number[] = [];
  let due = shift * GAP;
  let time = 0;
  let x = -REACH;
  let slow = 1 / speedShare(rest, x);
  for (let i = 1; i <= Math.round((2 * REACH) / STEP); i += 1) {
    const ahead = -REACH + i * STEP;
    const slowAhead = 1 / speedShare(rest, ahead);
    const took = ((slow + slowAhead) / 2) * STEP;
    while (due <= time + took) {
      places.push(x + ((due - time) / took) * STEP);
      due += GAP;
    }
    time += took;
    x = ahead;
    slow = slowAhead;
  }
  return places;
}
