/**
 * The crack in the lake's ice, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/singing_ice.py` (the bending wave's speeds, the whistle and the page's figures, and
 * the ice read back from the last tone), held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the crack and the drawings and the sound follow at once. Closed forms and one bisection, no
 * time loop. A change to the model is made in Python first.
 */

const YOUNG_PA = 8.5e9;
const POISSON = 0.33;
const ICE_KG_M3 = 917;
const WATER_KG_M3 = 1000;
export const AIR_M_S = 329;
const G_M_S2 = 9.81;
const TOP_WAVELENGTH = 6;
const HALVINGS = 80;

/** The drilled thicknesses: the lake, the thickness, cm, the median landing tone, Hz, and how many events. */
export const HOLES: readonly (readonly [string, number, number, number])[] = [
  ["storvatnet", 18, 163.9, 101],
  ["langvannet", 22, 131, 152],
  ["langvannet", 22.5, 129.5, 129],
  ["kraakskarvatnet", 24.5, 131.7, 137],
  ["kraakskarvatnet", 25.5, 131, 211],
];

type Ends = [number, number];
/** The settings' ends, as the engine's `BOUNDS` and `READ_BOUNDS`. */
export const BOUNDS: Record<keyof Crack, Ends> = { distance_m: [10, 2000], thickness_cm: [4, 50] };
export const READ_BOUNDS: Record<keyof Heard, Ends> = { tone_hz: [60, 800], steady_s: [0.02, 4] };

/** The engine's `Crack`. */
export interface Crack {
  distance_m: number;
  thickness_cm: number;
}

/** What `read` takes: the last tone, Hz, and how long it stands, s. */
export interface Heard {
  tone_hz: number;
  steady_s: number;
}

/** The engine's `CrackFigures`. */
export interface CrackFigures {
  top_hz: number;
  tone_hz: number;
  top_s: number;
  tone_s: number;
  air_s: number;
  whistle_s: number;
  steady_s: number;
  top_m_s: number;
  tone_m_s: number;
}

/** The engine's `Reading`. */
interface Reading {
  thickness_cm: number;
  distance_m: number;
}

function check(name: string, value: number, [low, high]: Ends): void {
  if (!(value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
}

function checkCrack(crack: Crack): void {
  check("distance_m", crack.distance_m, BOUNDS.distance_m);
  check("thickness_cm", crack.thickness_cm, BOUNDS.thickness_cm);
}

/** The crest's and the group's speed, m/s. */
function speeds(k: number, h: number): [number, number] {
  const stiff = (((YOUNG_PA * h ** 3) / (12 * (1 - POISSON ** 2))) * k ** 4) / WATER_KG_M3;
  const ice = (k * h * ICE_KG_M3) / WATER_KG_M3;
  const crest = Math.sqrt((stiff + G_M_S2) / (k * (1 + ice)));
  return [crest, (crest / 2) * ((5 * stiff + G_M_S2) / (stiff + G_M_S2) - ice / (1 + ice))];
}

function landingK(h: number): number {
  let low = 0.1 / h;
  let high = 5 / h;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (speeds(middle, h)[0] < AIR_M_S) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** A tone of the whistle, Hz, and when it arrives, s: `share` 0 is its top, 1 the tone it ends on. */
export function whistle(crack: Crack, share: number): [number, number] {
  checkCrack(crack);
  if (!(share >= 0 && share <= 1)) throw new Error("a tone of the whistle lies between its top and its end");
  const h = crack.thickness_cm / 100;
  const top = (2 * Math.PI) / (TOP_WAVELENGTH * h);
  const k = top * (landingK(h) / top) ** share;
  const [crest, group] = speeds(k, h);
  return [(crest * k) / (2 * Math.PI), crack.distance_m / group];
}

/** The page's numbers for `crack`. */
export function figures(crack: Crack): CrackFigures {
  const [top_hz, top_s] = whistle(crack, 0);
  const [tone_hz, tone_s] = whistle(crack, 1);
  const air_s = crack.distance_m / AIR_M_S;
  return {
    top_hz,
    tone_hz,
    top_s,
    tone_s,
    air_s,
    whistle_s: tone_s - top_s,
    steady_s: air_s - tone_s,
    top_m_s: crack.distance_m / top_s,
    tone_m_s: crack.distance_m / tone_s,
  };
}

/** The ice's thickness from the last tone, and the crack's distance from how long it stands before the bang. */
export function read({ tone_hz, steady_s }: Heard): Reading {
  check("tone_hz", tone_hz, READ_BOUNDS.tone_hz);
  check("steady_s", steady_s, READ_BOUNDS.steady_s);
  const omega = 2 * Math.PI * tone_hz;
  const k = omega / AIR_M_S;
  const a = (YOUNG_PA * k ** 5) / (12 * WATER_KG_M3 * (1 - POISSON ** 2));
  const b = (omega ** 2 * k * ICE_KG_M3) / WATER_KG_M3;
  const c = G_M_S2 * k - omega ** 2;
  const h = 2 * Math.sqrt(b / (3 * a)) * Math.cosh(Math.acosh(-1.5 * Math.sqrt((3 * a) / b ** 3) * c) / 3);
  const group = speeds(k, h)[1];
  return { thickness_cm: 100 * h, distance_m: steady_s / (1 / AIR_M_S - 1 / group) };
}
