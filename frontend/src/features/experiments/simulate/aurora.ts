/**
 * Green below, red above, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/aurora_colours.py` — the Standard Atmosphere from 86 to 400 km, the electrons'
 * energy by height, an excited oxygen atom's wait for its light or for a hit, the two colours by height, what is left of
 * them once the electrons stop, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the height and the electrons' energy and lets the lights go out, and the drawing follows at
 * once. Closed forms, no time loop. A change to the model is made in Python first.
 */

export const AIR_TABLE = [
  [86.0, 1.13e20, 8.6e16, 3.031e19],
  [88.0, 7.915e19, 1.513e17, 2.12e19],
  [90.0, 5.547e19, 2.443e17, 1.479e19],
  [92.0, 3.886e19, 3.434e17, 1.027e19],
  [94.0, 2.715e19, 4.159e17, 7.06e18],
  [96.0, 1.894e19, 4.471e17, 4.801e18],
  [98.0, 1.32e19, 4.476e17, 3.23e18],
  [100.0, 9.21e18, 4.298e17, 2.151e18],
  [105.0, 3.883e18, 3.406e17, 7.645e17],
  [110.0, 1.641e18, 2.303e17, 2.621e17],
  [115.0, 7.254e17, 1.428e17, 9.646e16],
  [120.0, 3.726e17, 9.275e16, 4.395e16],
  [130.0, 1.326e17, 4.625e16, 1.375e16],
  [140.0, 6.009e16, 2.729e16, 5.702e15],
  [150.0, 3.124e16, 1.78e16, 2.75e15],
  [175.0, 8.452e15, 7.765e15, 6.35e14],
  [200.0, 2.925e15, 4.05e15, 1.918e14],
  [250.0, 4.826e14, 1.388e15, 2.482e13],
  [300.0, 9.593e13, 5.433e14, 3.942e12],
  [350.0, 2.069e13, 2.249e14, 6.85e11],
  [400.0, 4.669e12, 9.584e13, 1.252e11],
] as const;
export const EARTH_KM = 6356.766;
export const G0 = 9.80665;
export const UNIT_KG = 1.66053907e-27;
export const BOLTZMANN = 1.380649e-23;
export const N2_U = 28.0;
export const O_U = 16.0;
export const O2_U = 32.0;
export const FANG = [
  [1.24616, 1.45903, -2.42269e-1, 5.95459e-2],
  [2.23976, -4.22918e-7, 1.36458e-2, 2.53332e-3],
  [1.41754, 1.44597e-1, 1.70433e-2, 6.39717e-4],
  [2.48775e-1, -1.5089e-1, 6.30894e-9, 1.23707e-3],
  [-4.65119e-1, -1.05081e-1, -8.95701e-2, 1.2245e-2],
  [3.86019e-1, 1.7543e-3, -7.4296e-4, 4.60881e-4],
  [-6.45454e-1, 8.49555e-4, -4.28581e-2, -2.99302e-3],
  [9.4893e-1, 1.97385e-1, -2.5066e-3, -2.06938e-3],
] as const;
export const PAIR_KEV = 0.035;
export const GREEN_LINE = 1.26;
export const GREEN_RATE = 1.26 + 7.54e-2 + 2.42e-4;
export const RED_RATE = 5.63e-3 + 2.11e-5 + 1.82e-3 + 3.39e-6 + 8.6e-7;
export const STORE_RATE = 0.38;
export const STORE_BY_O = 2.8e-11;
export const STORE_BY_O2 = 4.2e-12;
export const GREEN_YIELD = 0.75;
export const SLOW_KEV = 0.2;
export const FAST_KEV = [1.0, 20.0] as const;
export const HEIGHT_KM = [90.0, 400.0] as const;
export const OFF_S = [0.0, 120.0] as const;
export const BEAMS = ["slow", "both", "fast"] as const;
export const STEP_KM = 1.0;

export type Beam = (typeof BEAMS)[number];

/** The engine's `Sky`: which electrons come, how fast the fast ones are, the height looked at, how long ago they stopped. */
export interface Sky {
  beam: Beam;
  fast_kev: number;
  height_km: number;
  off_s: number;
}

/** The engine's `Air`: numbers in a cubic centimetre, K, g/cm³, km. */
interface Air {
  n2: number;
  o: number;
  o2: number;
  temp_k: number;
  density: number;
  scale_km: number;
}

/** The engine's `Wait`: an excited oxygen atom at a height. */
export interface Wait {
  green_hit_s: number;
  red_hit_s: number;
  green_share: number;
  red_share: number;
  green_lasts_s: number;
  red_lasts_s: number;
  store_lasts_s: number;
}

/** The engine's `AuroraFigures`. */
export interface AuroraFigures {
  wait: Wait;
  temp_k: number;
  green_peak_km: number;
  red_peak_km: number;
  green_photons: number;
  red_photons: number;
  pairs: number;
  green_left: number;
  red_left: number;
}

const within = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;

function checkHeight(z: number): void {
  if (!within(z, HEIGHT_KM)) throw new Error("the height is 90 to 400 km");
}

/** The engine's `Sky.__post_init__`: the same bounds, the same refusals. */
function checkSky(sky: Sky): void {
  if (!BEAMS.includes(sky.beam)) throw new Error("the electrons are slow, fast or both");
  if (!within(sky.fast_kev, FAST_KEV)) throw new Error("fast electrons have 1 to 20 keV");
  checkHeight(sky.height_km);
  if (!within(sky.off_s, OFF_S)) throw new Error("the electrons stopped 0 to 120 seconds ago");
}

function temperature(z: number): number {
  if (z <= 91) return 186.8673;
  if (z <= 110) return 263.1905 - 76.3232 * Math.sqrt(1 - ((z - 91) / 19.9429) ** 2);
  if (z <= 120) return 240 + 12 * (z - 110);
  return 1000 - 640 * Math.exp((-0.01875 * (z - 120) * (EARTH_KM + 120)) / (EARTH_KM + z));
}

/** The Standard Atmosphere at `z` km. */
function air(z: number): Air {
  checkHeight(z);
  const k = AIR_TABLE.findIndex((row, i) => i > 0 && z <= row[0]);
  const [low, high] = [AIR_TABLE[k - 1], AIR_TABLE[k]];
  const f = (z - low[0]) / (high[0] - low[0]);
  const [n2, o, o2] = ([1, 2, 3] as const).map((i) => low[i] * (high[i] / low[i]) ** f);
  const temp = temperature(z);
  const mass = UNIT_KG * (N2_U * n2 + O_U * o + O2_U * o2);
  const gravity = G0 * (EARTH_KM / (EARTH_KM + z)) ** 2;
  const scale_m = (BOLTZMANN * temp * (n2 + o + o2)) / (mass * gravity);
  return { n2: n2 / 1e6, o: o / 1e6, o2: o2 / 1e6, temp_k: temp, density: mass / 1000, scale_km: scale_m / 1000 };
}

/** Ion pairs in a kilometre of height for each keV that comes in with electrons of `kev`. */
export function ionPairs(z: number, kev: number): number {
  const here = air(z);
  const log = Math.log(kev);
  const c = FANG.map((p) => Math.exp(p[0] + log * (p[1] + log * (p[2] + log * p[3]))));
  const y = (2 / kev) * ((here.density * here.scale_km * 1e5) / 6e-6) ** 0.7;
  const part = c[0] * y ** c[1] * Math.exp(-c[2] * y ** c[3]) + c[4] * y ** c[5] * Math.exp(-c[6] * y ** c[7]);
  return part / here.scale_km / PAIR_KEV;
}

const greenLoss = (a: Air) => 2.0e-14 * a.o + 4.0e-12 * Math.exp(-865 / a.temp_k) * a.o2;

function redLoss(a: Air): number {
  const byO = (3.73 + 0.11965 * Math.sqrt(a.temp_k) - 6.5898e-4 * a.temp_k) * 1e-12;
  return 2e-11 * Math.exp(107.8 / a.temp_k) * a.n2 + 2.9e-11 * Math.exp(67.5 / a.temp_k) * a.o2 + byO * a.o;
}

const storeLoss = (a: Air) => STORE_RATE + STORE_BY_O * a.o + STORE_BY_O2 * (a.temp_k / 300) ** 0.55 * a.o2;

/** An excited oxygen atom at `z` km: shine or be struck, whichever comes first. */
export function waiting(z: number): Wait {
  const here = air(z);
  const [green, red] = [greenLoss(here), redLoss(here)];
  return {
    green_hit_s: 1 / green,
    red_hit_s: 1 / red,
    green_share: GREEN_RATE / (GREEN_RATE + green),
    red_share: RED_RATE / (RED_RATE + red),
    green_lasts_s: 1 / (GREEN_RATE + green),
    red_lasts_s: 1 / (RED_RATE + red),
    store_lasts_s: 1 / storeLoss(here),
  };
}

/** Ion pairs in a kilometre at `z` for each keV of the sky's electrons, slow and fast ones by their share. */
function pairsAt(sky: Sky, z: number): number {
  if (sky.beam === "both") return 0.5 * ionPairs(z, SLOW_KEV) + 0.5 * ionPairs(z, sky.fast_kev);
  return ionPairs(z, sky.beam === "slow" ? SLOW_KEV : sky.fast_kev);
}

/** Green and red photons in a kilometre at `z` for each keV, while the electrons come. */
export function light(sky: Sky, z: number): [number, number] {
  const [here, wait] = [air(z), waiting(z)];
  const pairs = pairsAt(sky, z);
  const total = N2_U * here.n2 + O_U * here.o + O2_U * here.o2;
  const handed = GREEN_YIELD * STORE_BY_O * here.o * wait.store_lasts_s;
  const green = (((pairs * N2_U * here.n2) / total) * handed * wait.green_share * GREEN_LINE) / GREEN_RATE;
  return [green, ((pairs * O_U * here.o) / total) * wait.red_share];
}

/** What is left of the green and the red light at `z`, `off_s` seconds after the electrons stopped. */
export function left(z: number, off_s: number): [number, number] {
  const wait = waiting(z);
  const [a, g] = [1 / wait.store_lasts_s, 1 / wait.green_lasts_s];
  const green =
    Math.abs(a - g) < 1e-9
      ? (1 + g * off_s) * Math.exp(-g * off_s)
      : (a * Math.exp(-g * off_s) - g * Math.exp(-a * off_s)) / (a - g);
  return [green, Math.exp(-off_s / wait.red_lasts_s)];
}

/** The height, the green and the red light, kilometre by kilometre, while the electrons come. */
export function profile(sky: Sky): [number, number, number][] {
  checkSky(sky);
  const steps = Math.round((HEIGHT_KM[1] - HEIGHT_KM[0]) / STEP_KM);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const z = HEIGHT_KM[0] + i * STEP_KM;
    return [z, ...light(sky, z)];
  });
}

/** The lowest height from which `holds` holds on up, by halving. */
function firstKm(holds: (z: number) => boolean): number {
  let [low, high]: [number, number] = [HEIGHT_KM[0], HEIGHT_KM[1]];
  for (let i = 0; i < 60; i += 1) {
    const middle = (low + high) / 2;
    if (holds(middle)) high = middle;
    else low = middle;
  }
  return high;
}

/** Where half the red atoms shine before they are struck, and from where on more red light comes than green: the same for
 *  all electrons. */
export function landmarksKm(): [number, number] {
  const page: Sky = { beam: "both", fast_kev: 5, height_km: 110, off_s: 0 };
  const redder = (z: number) => {
    const [green, red] = light(page, z);
    return red > green;
  };
  return [firstKm((z) => waiting(z).red_share > 0.5), firstKm(redder)];
}

/** What the page says of a sky. */
export function figures(sky: Sky): AuroraFigures {
  const rows = profile(sky);
  const [green_left, red_left] = left(sky.height_km, sky.off_s);
  const peak = (at: 1 | 2) => rows.reduce((best, row) => (row[at] > best[at] ? row : best))[0];
  const total = (at: 1 | 2) => STEP_KM * rows.reduce((sum, row) => sum + row[at], 0);
  return {
    wait: waiting(sky.height_km),
    temp_k: air(sky.height_km).temp_k,
    green_peak_km: peak(1),
    red_peak_km: peak(2),
    green_photons: total(1),
    red_photons: total(2),
    pairs: STEP_KM * rows.reduce((sum, [z]) => sum + pairsAt(sky, z), 0),
    green_left,
    red_left,
  };
}
