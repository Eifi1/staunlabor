/**
 * The float that reads the sugar, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hydrometer.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the sliders move the float, and its scale is drawn mark by mark. No time loop: every place follows from the density.
 * A change to the model is made in Python first.
 */

const MASS_G = 40.0;
export const SCALE_MM = 170.0;
export const BODY_MM = 24.0;
const LAST_OE = 140.0;

const WATER = 0.998203;
/** Grape must at 20 °C: density, g/cm³; sugar, g/L; the alcohol that can come of it, % by volume. */
const MUST: readonly (readonly [number, number, number])[] = [
  [1.0391, 82.2, 4.89],
  [1.0431, 92.8, 5.52],
  [1.0472, 103.5, 6.15],
  [1.0514, 114.3, 6.79],
  [1.0556, 125.2, 7.44],
  [1.0598, 136.1, 8.09],
  [1.0641, 147.1, 8.74],
  [1.0685, 158.2, 9.4],
  [1.0729, 169.4, 10.07],
  [1.0773, 180.6, 10.73],
  [1.0818, 191.9, 11.4],
  [1.0863, 203.3, 12.08],
  [1.0908, 214.7, 12.76],
  [1.0954, 226.2, 13.44],
  [1.1001, 237.8, 14.13],
  [1.1047, 249.5, 14.83],
  [1.1095, 261.2, 15.52],
  [1.1142, 273.0, 16.22],
  [1.119, 284.9, 16.93],
  [1.1239, 296.9, 17.64],
  [1.1287, 308.9, 18.36],
  [1.1337, 321.1, 19.08],
];
const DENSITIES = MUST.map(([density]) => density);
const SUGARS = MUST.map(([, sugar]) => sugar);
const ALCOHOLS = MUST.map(([, , alcohol]) => alcohol);

const TEMPERATURES = [10.0, 15.0, 20.0, 25.0, 30.0];
const WATER_CORRECTIONS = [-1.45, -0.86, 0.0, 1.16, 2.56];
const MUST_READS = [1.05, 1.06, 1.07, 1.08, 1.09, 1.1, 1.11, 1.12, 1.13, 1.14, 1.15];
const MUST_CORRECTIONS: readonly (readonly number[])[] = [
  [-2.17, -2.34, -2.52, -2.68, -2.85, -2.99, -3.16, -3.29, -3.44, -3.58, -3.73],
  [-1.21, -1.29, -1.37, -1.45, -1.53, -1.6, -1.68, -1.75, -1.82, -1.89, -1.97],
  MUST_READS.map(() => 0),
  [1.44, 1.52, 1.59, 1.67, 1.74, 1.81, 1.88, 1.95, 2.02, 2.09, 2.16],
  [3.06, 3.21, 3.35, 3.5, 3.63, 3.77, 3.91, 4.02, 4.15, 4.28, 4.4],
];
const STEPS = 8;

const BOUNDS: readonly (readonly [keyof Dip, number, number])[] = [
  ["sugar_g_l", 120, 300],
  ["stem_mm", 4, 10],
  ["celsius", 10, 30],
];

/** The engine's `Dip`: the sugar in the juice, g/L; the stem's width, mm; the temperature of both liquids, °C. */
export interface Dip {
  sugar_g_l: number;
  stem_mm: number;
  celsius: number;
}

/** The engine's `HydrometerFigures`. */
export interface HydrometerFigures {
  density: number;
  oechsle: number;
  alcohol: number;
  reads: number;
  water_reads: number;
  sugar_read: number;
  risen_mm: number;
  water_mm: number;
  body_out_mm: number;
  body_mm: number;
  displaced_cm3: number;
  degree_mm: number;
  last_oe: number;
  on_scale: boolean;
}

/** What the engine's `Dip` refuses. */
function check(d: Dip): void {
  for (const [name, low, high] of BOUNDS) {
    if (!(d[name] >= low && d[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** The straight line between the two table rows about `x`; beyond the table, its last line goes on. */
function between(x: number, xs: readonly number[], ys: readonly number[]): number {
  let i = 1;
  while (i < xs.length - 1 && xs[i] <= x) i += 1;
  return ys[i - 1] + ((ys[i] - ys[i - 1]) * (x - xs[i - 1])) / (xs[i] - xs[i - 1]);
}

const oechsle = (density: number) => 1000 * (density / WATER - 1);

function apparent(density: number, celsius: number): number {
  const column = MUST_READS.map((_, k) =>
    between(
      celsius,
      TEMPERATURES,
      MUST_CORRECTIONS.map((row) => row[k]),
    ),
  );
  let shown = density;
  for (let step = 0; step < STEPS; step += 1) shown = density - between(shown, MUST_READS, column) / 1000;
  return shown;
}

const stemCm2 = (stem: number) => (Math.PI * (stem / 10) ** 2) / 4;

/** How far below the naught the mark for `degrees` °Oe stands on the stem, mm. */
export function markMm(stem: number, degrees: number): number {
  return (((10 * MASS_G) / stemCm2(stem)) * (1 - 1 / (1 + degrees / 1000))) / WATER;
}

export function figures(d: Dip): HydrometerFigures {
  check(d);
  const density = between(d.sugar_g_l, SUGARS, DENSITIES);
  const shown = apparent(density, d.celsius);
  const reads = oechsle(shown);
  const waterReads = oechsle(WATER - between(d.celsius, TEMPERATURES, WATER_CORRECTIONS) / 1000);
  const area = stemCm2(d.stem_mm);
  const last = Math.min(LAST_OE, 1000 * (1 / (1 - ((SCALE_MM / 10) * area * WATER) / MASS_G) - 1));
  const risen = markMm(d.stem_mm, reads);
  const bodyOut = (Math.max(0, risen - SCALE_MM) * area) / stemCm2(BODY_MM);
  return {
    density,
    oechsle: oechsle(density),
    alcohol: between(d.sugar_g_l, SUGARS, ALCOHOLS),
    reads,
    water_reads: waterReads,
    sugar_read: between(shown, DENSITIES, SUGARS),
    risen_mm: Math.min(risen, SCALE_MM) + bodyOut,
    water_mm: markMm(d.stem_mm, waterReads),
    body_out_mm: bodyOut,
    body_mm: (10 * (MASS_G / WATER - (area * SCALE_MM) / 10)) / stemCm2(BODY_MM),
    displaced_cm3: MASS_G / shown,
    degree_mm: (MASS_G * WATER) / (100 * area * shown ** 2),
    last_oe: last,
    on_scale: reads <= last,
  };
}
