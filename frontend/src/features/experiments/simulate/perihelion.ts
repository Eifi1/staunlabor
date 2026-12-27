/**
 * Mercury's orbit turns, in the browser: the engine's shares of the turning (`mercury_perihelion.py`), ported function for
 * function and held to it by `simulate/cases` (`simulate.test.ts`). The page asks this file, not a route. What the model is
 * and what it leaves out stands in the engine's docstring.
 */

import { helperAngle } from "./areas";

/** JPL's "Astrodynamic Parameters": the sun's pull, m³/s², the speed of light, m/s; the astronomical unit, m; a century, s. */
const GM_SUN = 1.3271244004127942e20;
const LIGHT_M_S = 299_792_458;
const AU_M = 149_597_870_700;
const CENTURY_S = 36_525 * 86_400;
const TAU = 2 * Math.PI;

/** What pulls, km³/s²; half the long axis, au; the eccentricity; and, degrees: the tilt, the nearest point's direction and the
 *  rising node's. */
interface Orbit {
  gm_km3_s2: number;
  a_au: number;
  e: number;
  tilt_deg: number;
  near_deg: number;
  node_deg: number;
}

const orbit = (
  gm_km3_s2: number,
  a_au: number,
  e: number,
  tilt_deg: number,
  near_deg: number,
  node_deg: number,
): Orbit => ({ gm_km3_s2, a_au, e, tilt_deg, near_deg, node_deg });

const MERCURY = orbit(22031.868551, 0.38709927, 0.20563593, 7.00497902, 77.45779628, 48.33076593);
/** The earth with its moon. */
const PLANETS = {
  venus: orbit(324858.592, 0.72333566, 0.00677672, 3.39467605, 131.60246718, 76.67984255),
  earth: orbit(403503.235625, 1.00000261, 0.01671123, -0.00001531, 102.93768193, 0),
  mars: orbit(42828.375816, 1.52371034, 0.0933941, 1.84969142, -23.94362959, 49.55953891),
  jupiter: orbit(126712764.1, 5.202887, 0.04838624, 1.30439695, 14.72847983, 100.47390909),
  saturn: orbit(37940584.8418, 9.53667594, 0.05386179, 2.48599187, 92.59887831, 113.66242448),
  uranus: orbit(5794556.4, 19.18916464, 0.04725744, 0.77263783, 170.9542763, 74.01692503),
  neptune: orbit(6836527.10058, 30.06992276, 0.00859048, 1.77004347, 44.96476227, 131.78422574),
};
const OTHERS = ["mars", "saturn", "uranus", "neptune"] as const;
/** Vulcan's distance from the sun, m, and how many Mercuries it weighs at most. */
const VULCAN_M = 21e9;
export const MOST_VULCAN = 6;

/** The measured turning, arcseconds a century, and how near to it a sum counts as fitting. */
export const MEASURED = 575.31;
const FITS = 0.5;
/** Points on each orbit. */
const POINTS = 48;
const ARCSEC = (180 * 3600) / Math.PI;

/** What pulls at Mercury beside the sun: the planets, switched one by one, Vulcan with so many Mercury masses, Einstein. */
export interface Causes {
  venus: boolean;
  jupiter: boolean;
  earth: boolean;
  others: boolean;
  vulcan: number;
  einstein: boolean;
}

type Outcome = "still" | "short" | "over" | "einstein" | "vulcan";

/** The shares, their sum and what is left of the measured turning, arcseconds a century; the sum for one lap; the years to
 *  a full turn, `null` if nothing turns; and how the sum stands to the measured turning. */
export interface PerihelionFigures {
  venus: number;
  jupiter: number;
  earth: number;
  others: number;
  vulcan: number;
  einstein: number;
  total: number;
  left: number;
  lap_arcsec: number;
  round_years: number | null;
  outcome: Outcome;
}

/** Mercury from the sun, in half long axes, how far the ellipse has turned, degrees, and the years gone. */
export interface Place {
  x: number;
  y: number;
  turn_deg: number;
  years: number;
}

type Vector = readonly [number, number, number];
type Ring = readonly (readonly [number, Vector])[];

const rad = (deg: number) => (deg * Math.PI) / 180;
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const along2 = (x: number, a: Vector, y: number, b: Vector): Vector => [
  x * a[0] + y * b[0],
  x * a[1] + y * b[1],
  x * a[2] + y * b[2],
];

/** Two directions in the orbit's plane: to the nearest point, and at right angles to it, the way the planet goes. */
function axes(o: Orbit): readonly [Vector, Vector] {
  const node = rad(o.node_deg);
  const tilt = rad(o.tilt_deg);
  const near = rad(o.near_deg) - node;
  const [cn, sn, ct, st] = [Math.cos(node), Math.sin(node), Math.cos(tilt), Math.sin(tilt)];
  const [cw, sw] = [Math.cos(near), Math.sin(near)];
  return [
    [cn * cw - sn * sw * ct, sn * cw + cn * sw * ct, sw * st],
    [-cn * sw - sn * cw * ct, -sn * sw + cn * cw * ct, cw * st],
  ];
}

/** The planet spread over its orbit: at each point the share of the time it spends there, and where that is, m. */
function ringOf(o: Orbit): Ring {
  const [along, across] = axes(o);
  return Array.from({ length: POINTS }, (_, k) => {
    const angle = (TAU * (k + 0.5)) / POINTS;
    const x = o.a_au * AU_M * (Math.cos(angle) - o.e);
    const y = o.a_au * AU_M * Math.sqrt(1 - o.e ** 2) * Math.sin(angle);
    return [(1 - o.e * Math.cos(angle)) / POINTS, along2(x, along, y, across)] as const;
  });
}

const MERCURY_AXES = axes(MERCURY);

/** Mercury's distance from the sun in the direction `nu` from its nearest point. */
const reachM = (nu: number) => (MERCURY.a_au * AU_M * (1 - MERCURY.e ** 2)) / (1 + MERCURY.e * Math.cos(nu));

/** The ring's pull on Mercury, away from the sun and along its way, as shares of the sun's pull there. */
function pull(ring: Ring, gm: number, nu: number): readonly [number, number] {
  const [along, across] = MERCURY_AXES;
  const [r, c, s] = [reachM(nu), Math.cos(nu), Math.sin(nu)];
  const here = along2(r * c, along, r * s, across);
  let fx = 0;
  let fy = 0;
  for (const [part, there] of ring) {
    const gap: Vector = [there[0] - here[0], there[1] - here[1], there[2] - here[2]];
    const weight = part / dot(gap, gap) ** 1.5;
    fx += weight * dot(gap, along);
    fy += weight * dot(gap, across);
  }
  const share = (gm * 1e9 * r * r) / GM_SUN;
  return [share * (fx * c + fy * s), share * (fy * c - fx * s)];
}

const LAPS_A_CENTURY = CENTURY_S / (TAU * Math.sqrt((MERCURY.a_au * AU_M) ** 3 / GM_SUN));

/** How far the ring on `o` turns Mercury's ellipse, arcseconds a century. */
function turning(o: Orbit): number {
  const ring = ringOf(o);
  let total = 0;
  for (let k = 0; k < POINTS; k += 1) {
    const nu = (TAU * (k + 0.5)) / POINTS;
    const [out, on] = pull(ring, o.gm_km3_s2, nu);
    const lean = 1 + 1 / (1 + MERCURY.e * Math.cos(nu));
    total += -out * Math.cos(nu) + on * lean * Math.sin(nu);
  }
  return ((total * TAU) / POINTS / MERCURY.e) * LAPS_A_CENTURY * ARCSEC;
}

/** What each cause adds, arcseconds a century; `vulcan` for one as heavy as Mercury. */
type Shares = Record<keyof Causes, number>;

function workOut(): Shares {
  const circle: Orbit = { ...MERCURY, a_au: VULCAN_M / AU_M, e: 0 };
  const lap = (6 * Math.PI * GM_SUN) / (LIGHT_M_S ** 2 * reachM(Math.PI / 2));
  return {
    venus: turning(PLANETS.venus),
    jupiter: turning(PLANETS.jupiter),
    earth: turning(PLANETS.earth),
    others: OTHERS.reduce((sum, name) => sum + turning(PLANETS[name]), 0),
    vulcan: turning(circle),
    einstein: lap * LAPS_A_CENTURY * ARCSEC,
  };
}

/** Worked out once, when the page first asks: every step of the slider would sum the rings again. */
let known: Shares | null = null;
const shares = (): Shares => (known ??= workOut());

function outcomeOf(causes: Causes, total: number): Outcome {
  const left = MEASURED - total;
  if (total === 0) return "still";
  if (Math.abs(left) <= FITS) return causes.vulcan > 0 ? "vulcan" : "einstein";
  return left > 0 ? "short" : "over";
}

/** The shares of the causes that are switched on, and what their sum leaves of the measured turning. */
export function figures(causes: Causes): PerihelionFigures {
  if (!(causes.vulcan >= 0 && causes.vulcan <= MOST_VULCAN)) throw new Error("Vulcan weighs 0 to 6 Mercuries");
  const full = shares();
  const on = {
    venus: causes.venus ? full.venus : 0,
    jupiter: causes.jupiter ? full.jupiter : 0,
    earth: causes.earth ? full.earth : 0,
    others: causes.others ? full.others : 0,
    vulcan: causes.vulcan * full.vulcan,
    einstein: causes.einstein ? full.einstein : 0,
  };
  const total = Object.values(on).reduce((sum, share) => sum + share, 0);
  return {
    ...on,
    total,
    left: MEASURED - total,
    lap_arcsec: total / LAPS_A_CENTURY,
    round_years: total === 0 ? null : (100 * 360 * 3600) / total,
    outcome: outcomeOf(causes, total),
  };
}

/** From the nearest point to the farthest: the distance, million km, and the extra pull towards the sun by all planets and
 *  by Einstein's term, in billionths of the sun's own; the mean of both sides of the orbit. */
export function extraPulls(count: number): (readonly [number, number, number])[] {
  if (!(count >= 2)) throw new Error("at least the nearest and the farthest point");
  const rings = Object.values(PLANETS).map((o) => [ringOf(o), o.gm_km3_s2] as const);
  return Array.from({ length: count }, (_, k) => {
    const nu = (Math.PI * k) / (count - 1);
    const r = reachM(nu);
    const out = rings.reduce((sum, [ring, gm]) => sum + (pull(ring, gm, nu)[0] + pull(ring, gm, -nu)[0]) / 2, 0);
    const einstein = (3 * GM_SUN * reachM(Math.PI / 2)) / (LIGHT_M_S * r) ** 2;
    return [r / 1e9, -1e9 * out, 1e9 * einstein] as const;
  });
}

/** Mercury `laps` laps after the nearest point, on an ellipse that turns evenly by `lapDeg` a lap. */
export function place(lapDeg: number, laps: number): Place {
  if (!Number.isFinite(lapDeg)) throw new Error("the turn of a lap is a number");
  if (!(Number.isFinite(laps) && laps >= 0)) throw new Error("the laps are counted from naught");
  const angle = helperAngle(MERCURY.e, laps - Math.floor(laps));
  const x = Math.cos(angle) - MERCURY.e;
  const y = Math.sqrt(1 - MERCURY.e ** 2) * Math.sin(angle);
  const turn = lapDeg * laps;
  const [c, s] = [Math.cos(rad(turn)), Math.sin(rad(turn))];
  return { x: x * c - y * s, y: x * s + y * c, turn_deg: turn, years: (100 * laps) / LAPS_A_CENTURY };
}
