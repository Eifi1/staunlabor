/**
 * The shot that came back, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rutherford_scattering.py` — where a head-on
 * alpha stops, the hill at the middle of a ball of charge, the angle by which a shot is
 * turned and its nearest point, the path stepped by Runge–Kutta, the shares of a leaf's
 * shots turned by an angle and more, the bursts drawn from a seed (Mulberry32), Geiger and
 * Marsden's counts with Rutherford's law, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the aim, the energy and the ball of charge, and the path
 * follows at once; a hundred thousand shots are drawn in a few milliseconds. Not ported:
 * the share on Geiger and Marsden's own screen, which only the check compares, and the
 * page's start, which comes with the defaults. A change to the model is made in Python first.
 */

export const COULOMB_MEV_FM = (1.602176634e-19 / (4 * Math.PI * 8.8541878128e-12)) * 1e9;
export const AVOGADRO = 6.02214076e23;
export const ALPHA_MEV = 4.001506179 * 931.49410242;
export const LIGHT_M_S = 299_792_458.0;
export const NUCLEON_FM = 1.25;

export type Metal = "gold" | "silver" | "copper";
export type Charge = "nucleus" | "ball" | "atom";

/** The engine's `Element`. */
interface Element {
  charge: number;
  mass_number: number;
  weight: number;
  density: number;
  radius_pm: number;
}

export const ELEMENTS: Record<Metal, Element> = {
  gold: { charge: 79, mass_number: 197, weight: 196.96657, density: 19.283, radius_pm: 144.0 },
  silver: { charge: 47, mass_number: 107, weight: 107.8682, density: 10.503, radius_pm: 144.0 },
  copper: { charge: 29, mass_number: 63, weight: 63.546, density: 8.935, radius_pm: 128.0 },
};
export const CHARGES: readonly Charge[] = ["nucleus", "ball", "atom"];

/** Geiger and Marsden 1913: the angle, the scintillations from silver and from gold. */
export const MEASURED: readonly (readonly [number, number, number])[] = [
  [150.0, 22.2, 33.1],
  [135.0, 27.4, 43.0],
  [120.0, 33.0, 51.9],
  [105.0, 47.3, 69.5],
  [75.0, 136.0, 211.0],
  [60.0, 320.0, 477.0],
  [45.0, 989.0, 1435.0],
  [37.5, 1760.0, 3300.0],
  [30.0, 5260.0, 7800.0],
  [22.5, 20_300.0, 27_300.0],
  [15.0, 105_400.0, 132_000.0],
];

export const LEAST_MEV = 4.0;
export const MOST_MEV = 9.0;
export const MOST_AIM_FM = 200.0;
export const LEAST_BALL_FM = 10.0;
export const MOST_BALL_FM = 200.0;
export const LEAST_LEAF_UM = 0.05;
export const MOST_LEAF_UM = 1.0;
export const START_FM = 400.0;
export const STEP = 0.5;
export const MOST_STEPS = 6000;
export const COUNTED_DEG = 10.0;
export const BACK_DEG = 90.0;
export const MOST_SHOTS = 1_000_000;
export const BURST = 100_000;

/** The engine's `Shot`. */
export interface Shot {
  element: Metal;
  energy_mev: number;
  aim_fm: number;
  charge: Charge;
  ball_fm: number;
  leaf_um: number;
}

/** The engine's `GoldfoilFigures`. */
export interface GoldfoilFigures {
  head_on_fm: number;
  radius_fm: number;
  largest_fm: number;
  angle_deg: number;
  nearest_fm: number;
  hill_mev: number;
  most_deg: number;
  turned_share: number;
  back_share: number;
  emptiness: number;
  speed_m_s: number;
}

type Place = readonly [number, number];

/** The engine's `Track`. */
export interface Track {
  points: Place[];
  nearest_fm: number;
  deflection_deg: number;
}

const degrees = (radians: number) => (radians * 180) / Math.PI;
const radians = (angle: number) => (angle * Math.PI) / 180;

/** The engine's `Shot.__post_init__`: the same bounds, the same refusals. */
function checkShot(s: Shot): void {
  if (!(s.element in ELEMENTS)) throw new Error("the leaf is of gold, silver or copper");
  if (!CHARGES.includes(s.charge)) throw new Error("the charge sits in the nucleus, a ball or the whole atom");
  if (!(s.energy_mev >= LEAST_MEV && s.energy_mev <= MOST_MEV)) {
    throw new Error(`an alpha has ${LEAST_MEV} to ${MOST_MEV} MeV`);
  }
  if (!(Math.abs(s.aim_fm) <= MOST_AIM_FM)) throw new Error(`the aim is up to ${MOST_AIM_FM} fm beside the middle`);
  if (!(s.ball_fm >= LEAST_BALL_FM && s.ball_fm <= MOST_BALL_FM)) {
    throw new Error(`the ball has a radius of ${LEAST_BALL_FM} to ${MOST_BALL_FM} fm`);
  }
  if (!(s.leaf_um >= LEAST_LEAF_UM && s.leaf_um <= MOST_LEAF_UM)) {
    throw new Error(`the leaf is ${LEAST_LEAF_UM} to ${MOST_LEAF_UM} µm thick`);
  }
}

const nucleusFm = (element: Metal) => NUCLEON_FM * ELEMENTS[element].mass_number ** (1 / 3);
const atomFm = (element: Metal) => ELEMENTS[element].radius_pm * 1000;

function radiusFm(s: Shot): number {
  if (s.charge === "ball") return s.ball_fm;
  return s.charge === "nucleus" ? nucleusFm(s.element) : atomFm(s.element);
}

const headOnFm = (charge: number, energyMev: number) => (2 * charge * COULOMB_MEV_FM) / energyMev;

const hillMev = (charge: number, radius: number) => (3 * charge * COULOMB_MEV_FM) / radius;

export function potentialMev(r: number, charge: number, radius: number): number {
  if (!(r >= 0 && radius > 0)) throw new Error("a place is naught or more from the middle of a ball with a radius");
  return potential(r, 2 * charge * COULOMB_MEV_FM, radius);
}

const speedMs = (energyMev: number) => LIGHT_M_S * Math.sqrt((2 * energyMev) / ALPHA_MEV);

function potential(r: number, d: number, radius: number): number {
  return r >= radius ? d / r : (d * (3 - (r * r) / (radius * radius))) / (2 * radius);
}

function sweep(r: number, p: number, d: number, radius: number): number {
  const out = Math.max(r, radius);
  const u = 1 / out;
  const left = Math.max(0, 1 - d * u - p * p * u * u);
  const turned = Math.atan2(2 * p * p * u + d, 2 * p * Math.sqrt(left)) - Math.atan2(d, 2 * p);
  if (r >= radius) return turned;
  const a = d / (2 * radius ** 3);
  const b = 1 - (3 * d) / (2 * radius);
  return turned + (inside(radius, p, a, b) - inside(r, p, a, b)) / 2;
}

function inside(r: number, p: number, a: number, b: number): number {
  const w = r * r;
  return Math.atan2(b * w - 2 * p * p, 2 * p * Math.sqrt(Math.max(0, a * w * w + b * w - p * p)));
}

function nearestFm(p: number, d: number, radius: number): number {
  const outside = (d + Math.sqrt(d * d + 4 * p * p)) / 2;
  if (outside >= radius) return outside;
  const a = d / (2 * radius ** 3);
  const b = 1 - (3 * d) / (2 * radius);
  if (p === 0) return b >= 0 ? 0 : Math.sqrt(-b / a);
  const root = Math.sqrt(b * b + 4 * a * p * p);
  return Math.sqrt(b > 0 ? (2 * p * p) / (b + root) : (root - b) / (2 * a));
}

function deflectionDeg(p: number, d: number, radius: number): number {
  if (nearestFm(p, d, radius) >= radius) return degrees(2 * Math.atan2(d, 2 * p));
  if (p === 0) return radius > 1.5 * d ? 0 : 180;
  const a = d / (2 * radius ** 3);
  const b = 1 - (3 * d) / (2 * radius);
  const swept = sweep(radius, p, d, radius) + (inside(radius, p, a, b) + Math.PI / 2) / 2;
  return degrees(Math.PI - 2 * swept);
}

const aimFm = (angleDeg: number, d: number) => d / 2 / Math.tan(radians(angleDeg) / 2);

function steepest(d: number, radius: number): [number, number] {
  if (radius < 1.5 * d) return [0, 180];
  const share = (Math.sqrt(5) - 1) / 2;
  let [low, high] = [0, radius];
  let left = high - share * (high - low);
  let right = low + share * (high - low);
  let atLeft = deflectionDeg(left, d, radius);
  let atRight = deflectionDeg(right, d, radius);
  for (let k = 0; k < 80; k += 1) {
    if (atLeft >= atRight) {
      [high, right, atRight] = [right, left, atLeft];
      left = high - share * (high - low);
      atLeft = deflectionDeg(left, d, radius);
    } else {
      [low, left, atLeft] = [left, right, atRight];
      right = low + share * (high - low);
      atRight = deflectionDeg(right, d, radius);
    }
  }
  const p = (low + high) / 2;
  return [p, deflectionDeg(p, d, radius)];
}

function crossing(angleDeg: number, d: number, radius: number, from: number, to: number): number {
  let [steep, flat] = [from, to];
  for (let k = 0; k < 60; k += 1) {
    const mid = (steep + flat) / 2;
    if (deflectionDeg(mid, d, radius) >= angleDeg) steep = mid;
    else flat = mid;
  }
  return (steep + flat) / 2;
}

function atomsPerFm2(element: Metal, leafUm: number): number {
  const e = ELEMENTS[element];
  return ((AVOGADRO * e.density) / e.weight) * 1e6 * leafUm * 1e-6 * 1e-30;
}

function shareBeyond(angleDeg: number, s: Shot): number {
  const d = headOnFm(ELEMENTS[s.element].charge, s.energy_mev);
  const radius = radiusFm(s);
  const [top, most] = steepest(d, radius);
  if (most < angleDeg) return 0;
  const outer = crossing(angleDeg, d, radius, top, Math.max(aimFm(angleDeg, d), top) + 1);
  const inner = top > 0 ? crossing(angleDeg, d, radius, top, 0) : 0;
  const n = Math.PI * atomsPerFm2(s.element, s.leaf_um);
  return -Math.expm1(-n * outer * outer) + Math.expm1(-n * inner * inner);
}

export function law(angleDeg: number): number {
  return 1 / Math.sin(radians(angleDeg) / 2) ** 4;
}

/** What the counts for silver (1) or gold (2) are to {@link law}: the geometric mean. */
export function measuredScale(metal: 1 | 2): number {
  const logs = MEASURED.map((row) => Math.log(row[metal] / law(row[0])));
  return Math.exp(logs.reduce((sum, v) => sum + v, 0) / logs.length);
}

type State = readonly [number, number, number, number];

export function track(s: Shot): Track {
  checkShot(s);
  const d = headOnFm(ELEMENTS[s.element].charge, s.energy_mev);
  const radius = radiusFm(s);
  const p = Math.abs(s.aim_fm);
  const side = s.aim_fm < 0 ? -1 : 1;
  const angle = Math.PI - sweep(START_FM, p, d, radius);
  const fall = -Math.sqrt(1 - potential(START_FM, d, radius) - (p / START_FM) ** 2);
  const turn = -p / START_FM;
  const [c, sn] = [Math.cos(angle), Math.sin(angle)];
  let state: State = [START_FM * c, START_FM * sn, fall * c - turn * sn, fall * sn + turn * c];
  const points: Place[] = [[state[0], side * state[1]]];
  let nearest = START_FM;
  for (let k = 0; k < MOST_STEPS; k += 1) {
    state = advance(state, d, radius);
    const [x, y, vx, vy] = state;
    const r = Math.hypot(x, y);
    nearest = Math.min(nearest, r);
    points.push([x, side * y]);
    if (r >= START_FM && x * vx + y * vy > 0) break;
  }
  const [x, y] = state;
  const swept = Math.atan2(y, x) - sweep(Math.max(START_FM, Math.hypot(x, y)), p, d, radius);
  return { points, nearest_fm: nearest, deflection_deg: degrees(swept) };
}

function slope([x, y, vx, vy]: State, d: number, radius: number): State {
  const pull = d / (2 * Math.max(Math.hypot(x, y), radius) ** 3);
  return [vx, vy, pull * x, pull * y];
}

function advance(state: State, d: number, radius: number): State {
  const along = (k: State, h: number): State => [
    state[0] + h * k[0],
    state[1] + h * k[1],
    state[2] + h * k[2],
    state[3] + h * k[3],
  ];
  const k1 = slope(state, d, radius);
  const k2 = slope(along(k1, STEP / 2), d, radius);
  const k3 = slope(along(k2, STEP / 2), d, radius);
  const k4 = slope(along(k3, STEP), d, radius);
  const sum = (i: 0 | 1 | 2 | 3) => state[i] + (STEP / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return [sum(0), sum(1), sum(2), sum(3)];
}

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function burst(s: Shot, shots: number, seed: number): number[] {
  checkShot(s);
  if (!Number.isInteger(shots) || shots < 1 || shots > MOST_SHOTS) {
    throw new Error(`a burst has 1 to ${MOST_SHOTS} shots`);
  }
  if (!Number.isInteger(seed) || seed < 0 || seed >= 2 ** 32) throw new Error("a seed is a whole number of 32 bits");
  const d = headOnFm(ELEMENTS[s.element].charge, s.energy_mev);
  const radius = radiusFm(s);
  const n = Math.PI * atomsPerFm2(s.element, s.leaf_um);
  const near = -Math.expm1(-n * aimFm(COUNTED_DEG, d) ** 2);
  const next = draws(seed);
  const turned: number[] = [];
  for (let k = 0; k < shots; k += 1) {
    const u = next();
    if (u >= near) continue;
    const side = next() < 0.5 ? 1 : -1;
    const angle = deflectionDeg(Math.sqrt(-Math.log1p(-u) / n), d, radius);
    if (angle >= COUNTED_DEG) turned.push(side * angle);
  }
  return turned;
}

export function figures(s: Shot): GoldfoilFigures {
  checkShot(s);
  const z = ELEMENTS[s.element].charge;
  const d = headOnFm(z, s.energy_mev);
  const radius = radiusFm(s);
  const p = Math.abs(s.aim_fm);
  return {
    head_on_fm: d,
    radius_fm: radius,
    largest_fm: 1.5 * d,
    angle_deg: deflectionDeg(p, d, radius),
    nearest_fm: nearestFm(p, d, radius),
    hill_mev: hillMev(z, radius),
    most_deg: steepest(d, radius)[1],
    turned_share: shareBeyond(COUNTED_DEG, s),
    back_share: shareBeyond(BACK_DEG, s),
    emptiness: atomFm(s.element) / nucleusFm(s.element),
    speed_m_s: speedMs(s.energy_mev),
  };
}
