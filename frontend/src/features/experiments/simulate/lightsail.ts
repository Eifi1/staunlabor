/**
 * Light that pushes, in the browser: the engine's sail (`light_pressure.py`), ported function for
 * function and held to it by `engine-cases.json` (`simulate.test.ts`). The page asks this file, not
 * a route. What the model is and what it leaves out stands in the engine's docstring.
 */

/** The Sun's irradiance at the Earth's distance, the speed of light, the Sun's GM, the astronomical unit, a year. */
const SUN_W_M2 = 1361;
const LIGHT_M_S = 299_792_458;
const SUN_GM = 1.32712440042e20;
const AU_M = 149_597_870_700;
const YEAR_S = 365.25 * 86_400;
const G0 = 9.80665;
export const GM_AU3_Y2 = (SUN_GM / AU_M ** 3) * YEAR_S ** 2;

/** How far from the Sun Mars and Venus are, in the Earth's distances. */
export const MARS_AU = 1.52;
export const VENUS_AU = 0.72;

/** The tilt that drives a sail most along its way: arctan(1/√2). */
export const BEST_TILT_DEG = (Math.atan(1 / Math.sqrt(2)) * 180) / Math.PI;

/** The bounds: a square sail's side, m; the whole craft, kg; the share of a perfect mirror's push; the tilt. */
export const EDGE_M = [10, 150] as const;
export const MASS_KG = [50, 500] as const;
export const SHARE = [0.4, 1] as const;
export const TILT_DEG = [-90, 90] as const;

/** The flight shown, years, its steps, and how many of them lie between two places kept. */
export const SHOWN_Y = 3;
export const STEPS = 3000;
export const KEPT_EVERY = 4;
/** Where the flight ends early, in the Earth's distances. */
export const NEAR_AU = 0.2;
export const FAR_AU = 4;

export interface Sail {
  /** The side of the square sail, m. */
  edge_m: number;
  /** The mass of the whole craft, kg. */
  mass_kg: number;
  /** How much of a perfect mirror's push it gets. */
  share: number;
  /** How far the sail is tilted from facing the Sun: above naught the light pushes it on, below it brakes. */
  tilt_deg: number;
}

/** Years since the start and the place, in the Earth's distances, the Sun at naught. */
export interface Place {
  t_y: number;
  x_au: number;
  y_au: number;
}

export interface Flight {
  places: Place[];
  mars_y: number | null;
  venus_y: number | null;
  nearest_au: number;
  furthest_au: number;
  /** What ended it: `time`, `near` or `far`. */
  end: string;
}

export interface SailFigures {
  loading_g_m2: number;
  lightness: number;
  push_n: number;
  weight_g: number;
  gain_mm_s2: number;
  day_m_s: number;
}

const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi;

/** Throws what the engine's `Sail` refuses. */
function check(s: Sail): void {
  if (!within(s.edge_m, ...EDGE_M)) throw new RangeError("the sail is 10 to 150 m a side");
  if (!within(s.mass_kg, ...MASS_KG)) throw new RangeError("the craft has 50 to 500 kg");
  if (!within(s.share, ...SHARE)) throw new RangeError("the sail gets 40 to 100 % of a perfect mirror's push");
  if (!within(s.tilt_deg, ...TILT_DEG)) throw new RangeError("the sail is tilted by at most 90 degrees");
}

const radians = (deg: number) => (deg * Math.PI) / 180;

/** The push on a square metre facing the Sun, Pa. */
export function pressurePa(share: number, distanceAu: number): number {
  if (!(Number.isFinite(distanceAu) && distanceAu > 0)) throw new RangeError("the sail is some way from the Sun");
  return (share * 2 * SUN_W_M2) / LIGHT_M_S / distanceAu ** 2;
}

const facingN = (s: Sail) => pressurePa(s.share, 1) * s.edge_m ** 2;
/** The push on the sail facing the Sun over the Sun's pull on the craft, the same everywhere. */
const lightness = (s: Sail) => facingN(s) / ((s.mass_kg * SUN_GM) / AU_M ** 2);

/** The push along the way over the full push; below naught it brakes. */
export function alongShare(tiltDeg: number): number {
  const a = radians(tiltDeg);
  return Math.cos(a) ** 2 * Math.sin(a);
}

/** The push straight away from the Sun over the full push; never below naught. */
export function outShare(tiltDeg: number): number {
  return Math.cos(radians(tiltDeg)) ** 3;
}

type State = readonly [number, number, number, number];

const moved = (s: State, k: State, h: number): State => [
  s[0] + h * k[0],
  s[1] + h * k[1],
  s[2] + h * k[2],
  s[3] + h * k[3],
];

/** Speed and acceleration: `out` and `along` are the two parts of the push and pull at 1, times `R²`. */
function rate(s: State, out: number, along: number): State {
  const [x, y, u, v] = s;
  const cube = Math.hypot(x, y) ** 3;
  return [u, v, (out * x - along * y) / cube, (out * y + along * x) / cube];
}

function step(s: State, out: number, along: number, h: number): State {
  const k1 = rate(s, out, along);
  const k2 = rate(moved(s, k1, h / 2), out, along);
  const k3 = rate(moved(s, k2, h / 2), out, along);
  const k4 = rate(moved(s, k3, h), out, along);
  const next = (i: 0 | 1 | 2 | 3) => s[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return [next(0), next(1), next(2), next(3)];
}

/** The sail's way for three years from the Earth's distance and with the Earth's speed. */
export function fly(sail: Sail): Flight {
  check(sail);
  const beta = lightness(sail);
  const out = GM_AU3_Y2 * (beta * outShare(sail.tilt_deg) - 1);
  const along = GM_AU3_Y2 * beta * alongShare(sail.tilt_deg);
  const h = SHOWN_Y / STEPS;
  let state: State = [1, 0, 0, Math.sqrt(GM_AU3_Y2)];
  const flight: Flight = {
    places: [{ t_y: 0, x_au: 1, y_au: 0 }],
    mars_y: null,
    venus_y: null,
    nearest_au: 1,
    furthest_au: 1,
    end: "time",
  };
  for (let i = 1; i <= STEPS && flight.end === "time"; i++) {
    state = step(state, out, along, h);
    const distance = Math.hypot(state[0], state[1]);
    flight.nearest_au = Math.min(flight.nearest_au, distance);
    flight.furthest_au = Math.max(flight.furthest_au, distance);
    if (flight.mars_y === null && distance >= MARS_AU) flight.mars_y = i * h;
    if (flight.venus_y === null && distance <= VENUS_AU) flight.venus_y = i * h;
    if (distance <= NEAR_AU) flight.end = "near";
    else if (distance >= FAR_AU) flight.end = "far";
    if (i % KEPT_EVERY === 0 || flight.end !== "time") {
      flight.places.push({ t_y: i * h, x_au: state[0], y_au: state[1] });
    }
  }
  return flight;
}

/** The page's numbers for one sail, at the Earth's distance. */
export function figures(sail: Sail): SailFigures {
  check(sail);
  const push = facingN(sail) * Math.cos(radians(sail.tilt_deg)) ** 2;
  const gain = push / sail.mass_kg;
  return {
    loading_g_m2: (1000 * sail.mass_kg) / sail.edge_m ** 2,
    lightness: lightness(sail),
    push_n: push,
    weight_g: (1000 * push) / G0,
    gain_mm_s2: 1000 * gain,
    day_m_s: gain * 86_400,
  };
}
