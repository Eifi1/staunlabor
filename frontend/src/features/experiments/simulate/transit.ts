/**
 * The shadow of another world, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/exoplanet_transit.py` — the page's five
 * planets, the light one hides ring by ring of its star's disc, its way across,
 * the noise of many transits laid on top of one another, the star's wobble and
 * the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the light curve is drawn as the planet runs, and every slider moves
 * it at once. No time loop: each brightness follows from the hour. A change to
 * the model is made in Python first.
 */

const GM_SUN = 1.32712440018e20;
const SUN_M = 695_700_000.0;
const AU_M = 149_597_870_700.0;
const EARTH_M = 6_371_000.0;
const SUN_EARTHS = 332_946.0;
const EARTH_DENSITY = 5.513;
const JUPITER_RADIUS = 69_911_000.0 / EARTH_M;
const JUPITER_MASS = 317.83;
const SUN_DARKENING = [0.47, 0.23] as const;
/** How many star radii to either side the window reaches, and its pieces. */
export const WINDOW = 2.4;
export const BINS = 48;
const RINGS = 64;
const MOMENTS = 48;
export const THRESHOLD = 7.1;
export const LEAST_SEEN = 3;
export const LEAST_RADIUS = 0.3;
export const MOST_RADIUS = 30.0;
export const LEAST_PERIOD = 0.5;
export const MOST_PERIOD = 10_000.0;
export const LEAST_NOISE = 1.0;
export const MOST_NOISE = 10_000.0;
export const MOST_TRANSITS = 1000;
const EXHIBIT_SEED = 14;
const STEP = 0x6d2b79f5;

/** The error of an hour's mean brightness, millionths. */
export type Instrument = "camera" | "kepler" | "cheops";
export const INSTRUMENTS: Readonly<Record<Instrument, number>> = {
  camera: ((1.5e-3 * Math.log(10)) / 2.5) * 1e6 * Math.sqrt((2 * 5) / 60),
  kepler: 29 * Math.sqrt(6.5),
  cheops: 150 / Math.sqrt(60),
};

/** The engine's `Trial`. */
export interface Trial {
  star_radius: number;
  star_mass: number;
  dark_1: number;
  dark_2: number;
  radius: number;
  mass: number;
  period_days: number;
  tilt_deg: number;
  noise_ppm: number;
}

/** The engine's `TransitFigures`. */
export interface TransitFigures {
  distance_au: number;
  axis_radii: number;
  ratio: number;
  miss: number;
  depth: number;
  mean_depth: number;
  duration_h: number;
  chance: number;
  most_tilt_deg: number;
  signal: number;
  needed: number | null;
  wait_years: number | null;
  star_speed_m_s: number;
  density: number;
}

/** The page's planets. */
export type WorldName = "osiris" | "pegasi" | "trappist" | "earth" | "jupiter";
type World = readonly [number, number, number, number, number, number, number, number];
const WORLDS: Readonly<Record<WorldName, World>> = {
  osiris: [1.145, 1.1, 0.296, 0.34, (0.1207 * 1.145 * SUN_M) / EARTH_M, 0.682 * JUPITER_MASS, 3.5248, 90 - 86.591],
  pegasi: [1.152, 1.09, ...SUN_DARKENING, 1.07 * JUPITER_RADIUS, 0.61 * JUPITER_MASS, 4.2307966, 90 - 49.8],
  trappist: [0.1191, 0.0898, ...SUN_DARKENING, 0.92, 0.692, 6.101013, 90 - 89.793],
  earth: [1.0, 1.0, ...SUN_DARKENING, 1.0, 1.0, 365.256, 0.0],
  jupiter: [1.0, 1.0, ...SUN_DARKENING, JUPITER_RADIUS, JUPITER_MASS, 4332.59, 0.0],
};
export const WORLD_NAMES = Object.keys(WORLDS) as readonly WorldName[];

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;
const inside = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi;

/** The engine's `Trial.__post_init__`: the same bounds, the same refusals. */
function checkTrial(t: Trial): void {
  if (!inside(t.star_radius, 0.05, 5) || !inside(t.star_mass, 0.05, 5)) {
    throw new Error("a star has 0.05 to 5 times the sun's radius and mass");
  }
  if (!inside(t.dark_1, 0, 1) || !inside(t.dark_2, 0, 1) || t.dark_1 + t.dark_2 >= 1) {
    throw new Error("the limb darkening's two numbers are 0 to 1, together under 1");
  }
  if (!inside(t.radius, LEAST_RADIUS, MOST_RADIUS)) {
    throw new Error(`a planet has ${LEAST_RADIUS} to ${MOST_RADIUS} earth radii`);
  }
  if (!inside(t.mass, 0.01, 5000)) throw new Error("a planet has 0.01 to 5000 earth masses");
  if (!inside(t.period_days, LEAST_PERIOD, MOST_PERIOD)) {
    throw new Error(`a year lasts ${LEAST_PERIOD} to ${MOST_PERIOD} days`);
  }
  if (!inside(t.tilt_deg, 0, 90)) throw new Error("the orbit's tilt is 0 to 90°");
  if (!inside(t.noise_ppm, LEAST_NOISE, MOST_NOISE)) {
    throw new Error(`the noise is ${LEAST_NOISE} to ${MOST_NOISE} millionths`);
  }
  if (axisRadii(t) <= 1 + ratio(t)) throw new Error("so short a year would run inside the star");
}

export function world(name: WorldName, noisePpm: number): Trial {
  const [star_radius, star_mass, dark_1, dark_2, radius, mass, period_days, tilt_deg] = WORLDS[name];
  return { star_radius, star_mass, dark_1, dark_2, radius, mass, period_days, tilt_deg, noise_ppm: noisePpm };
}

export function ratio(t: Trial): number {
  return (t.radius * EARTH_M) / (t.star_radius * SUN_M);
}

function axisRadii(t: Trial): number {
  const gm = GM_SUN * (t.star_mass + t.mass / SUN_EARTHS);
  return (gm * ((t.period_days * 86_400) / (2 * Math.PI)) ** 2) ** (1 / 3) / (t.star_radius * SUN_M);
}

export function brightness(r: number, dark1: number, dark2: number): number {
  const away = 1 - Math.sqrt(Math.max(0, 1 - r * r));
  return 1 - dark1 * away - dark2 * away * away;
}

function innerLight(r: number, dark1: number, dark2: number): number {
  const mu = Math.sqrt(Math.max(0, 1 - r * r));
  return (
    (1 - dark1 - dark2) * (1 - mu ** 2) + (((dark1 + 2 * dark2) * 2) / 3) * (1 - mu ** 3) - (dark2 / 2) * (1 - mu ** 4)
  );
}

function loss(p: number, z: number, dark1: number, dark2: number): number {
  if (z >= 1 + p) return 0;
  let hidden = p > z ? innerLight(Math.min(1, p - z), dark1, dark2) : 0;
  const [low, high] = [Math.abs(z - p), Math.min(1, z + p)];
  if (high > low) {
    const [middle, half] = [(low + high) / 2, (high - low) / 2];
    for (let k = 0; k < RINGS; k++) {
      const turn = (Math.PI * (k + 0.5)) / RINGS;
      const r = middle - half * Math.cos(turn);
      const arc = Math.acos(Math.max(-1, Math.min(1, (r * r + z * z - p * p) / (2 * r * z))));
      hidden += (2 * arc * r * brightness(r, dark1, dark2) * half * Math.sin(turn)) / RINGS;
    }
  }
  return hidden / innerLight(1, dark1, dark2);
}

const turnAt = (t: Trial, hours: number) => (2 * Math.PI * hours) / (24 * t.period_days);

/** Where the planet is seen, star radii: across the sight and beside the star's middle. */
export function place(t: Trial, hours: number): readonly [number, number] {
  const far = axisRadii(t);
  return [far * Math.sin(turnAt(t, hours)), far * Math.sin(radians(t.tilt_deg)) * Math.cos(turnAt(t, hours))];
}

export function dimming(t: Trial, hours: number): number {
  if (Math.cos(turnAt(t, hours)) <= 0) return 0;
  return loss(ratio(t), Math.hypot(...place(t, hours)), t.dark_1, t.dark_2);
}

export function windowH(t: Trial): number {
  return ((24 * t.period_days) / (2 * Math.PI)) * Math.asin(Math.min(1, WINDOW / axisRadii(t)));
}

function crossingH(t: Trial, reach: number): number {
  const [far, tilt] = [axisRadii(t), radians(t.tilt_deg)];
  const miss = far * Math.sin(tilt);
  if (miss >= reach) return 0;
  const chord = Math.sqrt(reach ** 2 - miss ** 2) / (far * Math.cos(tilt));
  return ((24 * t.period_days) / Math.PI) * Math.asin(Math.min(1, chord));
}

function meanLoss(t: Trial, duration: number): number {
  let sum = 0;
  for (let k = 0; k < MOMENTS; k++) sum += dimming(t, ((duration / 2) * (k + 0.5)) / MOMENTS);
  return sum / MOMENTS;
}

export function velocityMS(t: Trial, share: number): number {
  return -starSpeedMS(t) * Math.sin(2 * Math.PI * share);
}

function starSpeedMS(t: Trial): number {
  const planet = (2 * Math.PI * axisRadii(t) * t.star_radius * SUN_M) / (t.period_days * 86_400);
  const part = t.mass / SUN_EARTHS / (t.star_mass + t.mass / SUN_EARTHS);
  return planet * Math.cos(radians(t.tilt_deg)) * part;
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
}

/** Each piece's mean error after so many transits, one transit's error as one. */
export function scatter(transits: number, seed: number = EXHIBIT_SEED): readonly number[] {
  if (!inside(transits, 1, MOST_TRANSITS)) {
    throw new Error(`1 to ${MOST_TRANSITS} transits are laid on top of one another`);
  }
  const sums = new Array<number>(BINS).fill(0);
  for (let n = 0; n < transits; n++) {
    for (let k = 0; k < BINS; k++) {
      const at = 2 * (n * BINS + k);
      sums[k] += Math.sqrt(-2 * Math.log(1 - draw(seed, at))) * Math.cos(2 * Math.PI * draw(seed, at + 1));
    }
  }
  return sums.map((total) => total / transits);
}

export function pieceError(t: Trial): number {
  return (t.noise_ppm * 1e-6) / Math.sqrt((2 * windowH(t)) / BINS);
}

export function figures(t: Trial, transits: number): TransitFigures {
  checkTrial(t);
  if (!inside(transits, 0, MOST_TRANSITS)) {
    throw new Error(`0 to ${MOST_TRANSITS} transits are laid on top of one another`);
  }
  const [p, far] = [ratio(t), axisRadii(t)];
  const duration = crossingH(t, 1 + p);
  const mean = duration > 0 ? meanLoss(t, duration) : 0;
  const once = (mean * 1e6 * Math.sqrt(duration)) / t.noise_ppm;
  const needed = once > 0 ? Math.max(LEAST_SEEN, Math.ceil((THRESHOLD / once) ** 2)) : null;
  return {
    distance_au: (far * t.star_radius * SUN_M) / AU_M,
    axis_radii: far,
    ratio: p,
    miss: Math.hypot(...place(t, 0)),
    depth: dimming(t, 0),
    mean_depth: mean,
    duration_h: duration,
    chance: Math.min(1, (1 + p) / far),
    most_tilt_deg: degrees(Math.asin(Math.min(1, (1 + p) / far))),
    signal: once * Math.sqrt(transits),
    needed,
    wait_years: needed === null ? null : (needed * t.period_days) / 365.25,
    star_speed_m_s: starSpeedMS(t),
    density: (EARTH_DENSITY * t.mass) / t.radius ** 3,
  };
}
