/**
 * The stars that are too fast, in the browser: the engine's rotation curve of NGC 3198
 * (`rotation_curve.py`), ported function for function and held to it by `engine-cases.json`
 * (`simulate.test.ts`). The page asks this file, not a route. What the model is, where the table comes
 * from and what is left out stands in the engine's docstring.
 */

export type Mode = "seen" | "halo" | "law";
export const MODES: readonly Mode[] = ["seen", "halo", "law"];

type Ring = readonly [r_kpc: number, measured: number, error: number, gas: number, disc: number];

/** SPARC's rows of NGC 3198: the distance, kpc; the measured speed and its random error; the gas's and the
 *  disc's own speed, km/s. */
export const RINGS: readonly Ring[] = [
  [0.32, 24.4, 35.9, 0, 63.28],
  [0.64, 43.3, 16.3, 0, 73.66],
  [0.96, 45.5, 16.1, 0, 78.98],
  [1.28, 58.5, 15.4, 0.35, 82.7],
  [1.61, 68.8, 7.61, 0.15, 84.22],
  [1.93, 76.9, 10.3, -0.05, 83.17],
  [2.24, 82, 8.09, -0.47, 87.04],
  [2.57, 86.9, 7.6, -0.95, 88.91],
  [2.89, 97.6, 3.03, -1.43, 88.98],
  [3.21, 100, 5.31, -1.14, 93.81],
  [3.54, 107, 7.51, -0.39, 101.22],
  [3.85, 113, 7.32, 0.36, 108.53],
  [4.17, 117, 5.21, 1.52, 115.51],
  [4.5, 119, 5.67, 3.07, 120.51],
  [4.82, 127, 5.39, 4.63, 125.42],
  [5.15, 132, 4.34, 6.02, 129.4],
  [5.46, 134, 2.36, 7.16, 133.15],
  [5.78, 137, 0.89, 8.31, 136.45],
  [6.1, 140, 2.84, 9.46, 139.41],
  [6.43, 142, 0.88, 10.61, 141.85],
  [6.74, 144, 1.23, 11.77, 142.32],
  [7.06, 146, 1.57, 12.87, 140.94],
  [8.04, 147, 3, 16.39, 135.68],
  [9.04, 148, 3, 20.03, 130.79],
  [10.04, 152, 2, 23.68, 128.1],
  [11.04, 155, 2, 27.08, 126.67],
  [12.05, 156, 2, 30.11, 124.98],
  [14.05, 157, 2, 34.48, 118.12],
  [16.07, 153, 2, 36.43, 108.22],
  [18.13, 153, 2, 37.76, 101.1],
  [20.05, 154, 2, 39.83, 96.4],
  [22.12, 153, 2, 40.92, 91.56],
  [24.03, 150, 2, 41.77, 87.03],
  [26.1, 149, 2, 43.71, 82.67],
  [28.16, 148, 2, 45.41, 79.06],
  [30.08, 146, 2, 45.29, 76.07],
  [32.14, 147, 2, 44.56, 73.27],
  [34.06, 148, 2, 44.81, 70.91],
  [36.12, 148, 2, 45.9, 68.62],
  [38.19, 149, 2, 46.75, 66.59],
  [40.1, 150, 2, 47.48, 64.84],
  [42.17, 150, 3, 48.93, 63.1],
  [44.08, 149, 3, 47.84, 61.63],
];

const G = 4.3009172706e-6;
const KPC_KM = 3.0856775814913673e16;
const MYR_S = 3.15576e13;
const LAW_M_S2 = 1.2e-10;
const LIGHT_GSUN = 38.279;
const HYDROGEN_GSUN = 10.869;
const HELIUM = 1.33;
export const DISC_KPC = 3.14;

/** The sliders' ends: mass per light, the halo's speed far out, km/s, and its core, kpc. */
export const STARS = [0.1, 6] as const;
export const HALO_KM_S = [0, 200] as const;
export const CORE_KPC = [0.5, 20] as const;

export interface Model {
  mode: Mode;
  /** The stars' mass per light, suns per sun at 3.6 µm. */
  stars: number;
  /** The speed the halo alone would hold far out. */
  halo_km_s: number;
  /** The core, where the halo is half as dense as in the middle; deep inside it is about evenly dense. */
  core_kpc: number;
  /** Which ring is weighed, 1 the innermost. */
  ring: number;
}

export interface RingFigures {
  r_kpc: number;
  measured_km_s: number;
  error_km_s: number;
  seen_km_s: number;
  model_km_s: number;
  pull: number;
  mass_gsun: number;
  seen_gsun: number;
  halo_gsun: number;
  miss: number;
  lap_myr: number;
}

const within = (v: number, [lo, hi]: readonly [number, number]) => v >= lo && v <= hi;

/** The engine's `Model.__post_init__`: the same bounds, the same refusals. */
function checkModel(m: Model): void {
  if (!MODES.includes(m.mode)) throw new Error("the model is what is seen, a halo or another law");
  if (!within(m.stars, STARS)) throw new Error("the stars weigh 0.1 to 6 suns per sun's light");
  if (!within(m.halo_km_s, HALO_KM_S)) throw new Error("the halo holds 0 to 200 km/s");
  if (!within(m.core_kpc, CORE_KPC)) throw new Error("the halo's core is 0.5 to 20 kpc");
  if (!(Number.isInteger(m.ring) && m.ring >= 1 && m.ring <= RINGS.length)) {
    throw new Error("a ring is one of the 43 measured");
  }
}

/** What stars and gas hold at a ring, squared, (km/s)². */
function seenSquared(ring: number, stars: number): number {
  const [, , , gas, disc] = RINGS[ring - 1];
  return Math.abs(gas) * gas + stars * Math.abs(disc) * disc;
}

/** What the halo alone holds at `r`. */
export function haloKmS(r: number, far: number, core: number): number {
  const x = r / core;
  return far * Math.sqrt(1 - Math.atan(x) / x);
}

/** The speed under the other law where stars and gas alone would hold `seen`. */
function lawKmS(r: number, seen: number): number {
  const metres = r * KPC_KM * 1000;
  const pull = (seen * 1000) ** 2 / metres;
  return Math.sqrt((pull / (1 - Math.exp(-Math.sqrt(pull / LAW_M_S2)))) * metres) / 1000;
}

/** `v²·r/G`: the mass inside `r` that holds `speed`, thousands of millions of suns. */
export function massGsun(r: number, speed: number): number {
  return (speed * speed * r) / G / 1e9;
}

/** How many laps `speed` makes at `r` in `myr` millions of years. */
export function turns(r: number, speed: number, myr: number): number {
  return (speed * myr * MYR_S) / (2 * Math.PI * r * KPC_KM);
}

/** All the galaxy's stars and gas, thousands of millions of suns. */
export function seenGsun(stars: number): number {
  return stars * LIGHT_GSUN + HELIUM * HYDROGEN_GSUN;
}

/** The mass per light at which stars and gas alone would hold a ring. */
export function starsNeeded(ring: number): number {
  const [, measured, , , disc] = RINGS[ring - 1];
  return (measured * measured - seenSquared(ring, 0)) / (disc * disc);
}

/** The model's speed at every ring, km/s. */
export function curve(m: Model): number[] {
  checkModel(m);
  return RINGS.map(([r], k) => {
    const halo = m.mode === "halo" ? haloKmS(r, m.halo_km_s, m.core_kpc) ** 2 : 0;
    const speed = Math.sqrt(seenSquared(k + 1, m.stars) + halo);
    return m.mode === "law" ? lawKmS(r, speed) : speed;
  });
}

/** How far the model lies off on average, in error bars. */
function miss(m: Model): number {
  const speeds = curve(m);
  const total = RINGS.reduce((sum, [, measured, error], k) => sum + ((speeds[k] - measured) / error) ** 2, 0);
  return Math.sqrt(total / RINGS.length);
}

const steps = (from: number, to: number, step: number, [lo, hi]: readonly [number, number]) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, k) => from + k * step).filter(
    (v) => v >= lo && v <= hi,
  );

/** The best of `speeds` (km/s) and `cores` (tenths of a kpc), the first where two are level. */
function best(stars: number, speeds: number[], cores: number[]): [number, number] {
  let found: [number, number] = [speeds[0], cores[0]];
  let least = Infinity;
  for (const core of cores) {
    for (const speed of speeds) {
      const off = miss({ mode: "halo", stars, halo_km_s: speed, core_kpc: core / 10, ring: 1 });
      if (off < least) [found, least] = [[speed, core], off];
    }
  }
  return found;
}

/** The halo that misses least: its speed far out, on whole km/s, and its core, on tenths of a kpc. */
export function fit(stars: number): [number, number] {
  const tenths = [CORE_KPC[0] * 10, CORE_KPC[1] * 10] as const;
  let [speed, core] = best(stars, steps(0, 200, 10, HALO_KM_S), steps(tenths[0], tenths[1], 10, tenths));
  for (const [reach, step] of [
    [10, 2],
    [4, 1],
  ]) {
    [speed, core] = best(
      stars,
      steps(speed - reach, speed + reach, step, HALO_KM_S),
      steps(core - reach, core + reach, step, tenths),
    );
  }
  return [speed, core / 10];
}

/** The page's numbers. */
export function figures(m: Model): RingFigures {
  const speeds = curve(m);
  const [r, measured, error] = RINGS[m.ring - 1];
  const seen = seenSquared(m.ring, m.stars);
  const halo = m.mode === "halo" ? haloKmS(r, m.halo_km_s, m.core_kpc) : 0;
  return {
    r_kpc: r,
    measured_km_s: measured,
    error_km_s: error,
    seen_km_s: Math.sqrt(seen),
    model_km_s: speeds[m.ring - 1],
    pull: (measured * measured) / seen,
    mass_gsun: massGsun(r, measured),
    seen_gsun: seenGsun(m.stars),
    halo_gsun: massGsun(r, halo),
    miss: miss(m),
    lap_myr: 1 / turns(r, measured, 1),
  };
}
