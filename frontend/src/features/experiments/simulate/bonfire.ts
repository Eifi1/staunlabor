/**
 * Hot in front, cold behind, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/stove_radiation.py` — a fire's flame as a cylinder, how much of its radiation reaches skin
 * that faces it or is turned away, and what the skin loses at the same time — held to it by `simulate.test.ts`.
 *
 * Why here: every slider changes the picture, the curves and the figures at once. Sums and closed forms, no time loop. A change to
 * the model is made in Python first.
 */

const SIGMA = 5.670374419e-8;
const ZERO_C = 273.15;
const BURN_KW_M2 = 1270.0;
const RADIATED = 0.35;
const FLAME_WIDTH = 1.02;
const FLAME_HEAT = 0.0148;
const SKIN_K = 307.0;
const SKIN_EMISSIVITY = 0.98;
const STILL_W_M2_K = 3.4;
const WIND_W_M2_K = 10.3;
const WIND_POWER = 0.6;

export const WIDTH_M: readonly [number, number] = [0.3, 3.0];
export const DISTANCE_M: readonly [number, number] = [1.0, 20.0];
export const HEIGHT_M: readonly [number, number] = [0.0, 1.7];
export const AIR_C: readonly [number, number] = [-20.0, 25.0];
export const WIND_M_S: readonly [number, number] = [0.0, 5.0];

const FLAME_STEPS = 64;
const ROUND_STEPS = 60;
const HALVINGS = 50;
const FARTHEST_M = 100.0;
const STEP_IN = 0.95;

/** The engine's `Setup`: the fire's width, the way from its edge, the spot's height, the air, the wind, a board between. */
export interface Setup {
  width_m: number;
  distance_m: number;
  height_m: number;
  air_c: number;
  wind_m_s: number;
  board: boolean;
}

/** The engine's `Fire`: its heat, its flame's height, what a square metre of the flame radiates. */
interface Fire {
  heat_kw: number;
  flame_m: number;
  emissive_kw_m2: number;
}

/** The engine's `Figures`; every flux is W on a square metre of upright skin. */
export interface BonfireFigures {
  fire: Fire;
  view: number;
  arrives_w_m2: number;
  taken_w_m2: number;
  air_w_m2: number;
  glow_w_m2: number;
  loss_w_m2: number;
  front_w_m2: number;
  back_w_m2: number;
  /** Up to this angle from the front the skin gains, degrees; none if even the front loses. */
  warm_to_deg: number | null;
  turning_w_m2: number;
  /** The way at which the front only just gains, m; none behind a board, or if it never does. */
  even_m: number | null;
}

function check(setup: Setup): void {
  const bounds: readonly [number, readonly [number, number], string][] = [
    [setup.width_m, WIDTH_M, "a fire 0.3 to 3 m across"],
    [setup.distance_m, DISTANCE_M, "1 to 20 m from the fire"],
    [setup.height_m, HEIGHT_M, "a spot 0 to 1.7 m above the ground"],
    [setup.air_c, AIR_C, "air of -20 to 25 °C"],
    [setup.wind_m_s, WIND_M_S, "a wind of 0 to 5 m/s"],
  ];
  for (const [value, [low, high], what] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(what);
  }
}

/** The weights of Simpson's rule. */
const weightOf = (k: number, steps: number) => (k === 0 || k === steps ? 1 : k % 2 === 1 ? 4 : 2);

function fire(widthM: number): Fire {
  const heatKw = (BURN_KW_M2 * Math.PI * widthM ** 2) / 4;
  const flameM = FLAME_HEAT * (1000 * heatKw) ** 0.4 - FLAME_WIDTH * widthM;
  const shellM2 = Math.PI * widthM * flameM + (Math.PI * widthM ** 2) / 4;
  return { heat_kw: heatKw, flame_m: flameM, emissive_kw_m2: (RADIATED * heatKw) / shellM2 };
}

/** The integral of cos² over the elevation, from the horizon up to `angle`. */
const raised = (angle: number) => angle / 2 + Math.sin(2 * angle) / 4;

/** The view factor of the flame from an upright spot turned away from it by `turned`, 0 to π. */
function viewFactor(widthM: number, flameM: number, distanceM: number, heightM: number, turned: number): number {
  const r = widthM / 2;
  const d = distanceM + r;
  const behind = (d * Math.sin(turned - Math.PI / 2)) / r;
  if (behind >= 1) return 0;
  const start = behind > -1 && turned > 0 ? Math.asin(behind) : -Math.PI / 2;
  if (turned > Math.PI / 2 + Math.asin(r / d)) return 0;
  const step = (Math.PI / 2 - start) / FLAME_STEPS;
  let total = 0;
  for (let k = 0; k <= FLAME_STEPS; k++) {
    const u = start + k * step;
    const psi = Math.asin((r * Math.sin(u)) / d);
    const near = d * Math.cos(psi) - r * Math.cos(u);
    const far = d * Math.cos(psi) + r * Math.cos(u);
    const top = Math.atan2(flameM - heightM, flameM > heightM ? near : far);
    const strip = raised(top) + raised(Math.atan2(heightM, near));
    total += (weightOf(k, FLAME_STEPS) * strip * Math.cos(psi - turned) * r * Math.cos(u)) / (d * Math.cos(psi));
  }
  return (total * step) / 3 / Math.PI;
}

/** What a square metre of skin gives to the air, and what it radiates beyond what it gets back. */
function lossesWM2(airC: number, windMS: number): [number, number] {
  const airK = airC + ZERO_C;
  const stirred = Math.max(STILL_W_M2_K, WIND_W_M2_K * windMS ** WIND_POWER);
  return [stirred * (SKIN_K - airK), SKIN_EMISSIVITY * SIGMA * (SKIN_K ** 4 - airK ** 4)];
}

/** What the skin turned away by `turned` (radians) takes in of the fire's radiation, W/m². */
export function takenWM2(setup: Setup, turned = 0): number {
  if (setup.board) return 0;
  const f = fire(setup.width_m);
  const view = viewFactor(setup.width_m, f.flame_m, setup.distance_m, setup.height_m, turned);
  return SKIN_EMISSIVITY * 1000 * f.emissive_kw_m2 * view;
}

/** The angle from the front at which gain and loss are even, degrees, by halving. */
function warmTo(setup: Setup, loss: number): number | null {
  if (takenWM2(setup) <= loss) return null;
  let low = 0;
  let high = Math.PI;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (takenWM2(setup, middle) > loss) low = middle;
    else high = middle;
  }
  return (((low + high) / 2) * 180) / Math.PI;
}

/** The farthest way at which the front still gains, m: from far to near until it does, then by halving. */
function evenM(setup: Setup, loss: number): number | null {
  if (setup.board) return null;
  let high = FARTHEST_M;
  while (takenWM2({ ...setup, distance_m: high }) <= loss) {
    high *= STEP_IN;
    if (high < DISTANCE_M[0]) return null;
  }
  let low = high;
  high = low / STEP_IN;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (takenWM2({ ...setup, distance_m: middle }) > loss) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** What the skin takes in, averaged all round the body. */
function allRound(setup: Setup): number {
  let total = 0;
  for (let k = 0; k <= ROUND_STEPS; k++) {
    total += weightOf(k, ROUND_STEPS) * takenWM2(setup, (Math.PI * k) / ROUND_STEPS);
  }
  return total / (3 * ROUND_STEPS);
}

/** What the page shows for this fire, this place and this air. */
export function figures(setup: Setup): BonfireFigures {
  check(setup);
  const f = fire(setup.width_m);
  const taken = takenWM2(setup);
  const [air, glow] = lossesWM2(setup.air_c, setup.wind_m_s);
  const loss = air + glow;
  return {
    fire: f,
    view: viewFactor(setup.width_m, f.flame_m, setup.distance_m, setup.height_m, 0),
    arrives_w_m2: taken / SKIN_EMISSIVITY,
    taken_w_m2: taken,
    air_w_m2: air,
    glow_w_m2: glow,
    loss_w_m2: loss,
    front_w_m2: taken - loss,
    back_w_m2: takenWM2(setup, Math.PI) - loss,
    warm_to_deg: warmTo(setup, loss),
    turning_w_m2: allRound(setup) - loss,
    even_m: evenM(setup, loss),
  };
}
