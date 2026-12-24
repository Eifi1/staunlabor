/**
 * Hot and cold on one plate, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/microwave_oven.py` — the box's own
 * waves, the field the feed drives at the food's height, the heat on the plate,
 * what a turntable makes of it, the spots and the speed of light between them,
 * and the depth the waves reach — held to it by `simulate.test.ts`.
 *
 * Why here: the reader heats and turns the plate and moves the oven's walls, and
 * the picture follows at once. Sums in closed form, no time loop. The heat map is
 * kept by the caller (`heatMap` once per oven), since every frame asks it again.
 */

export const LIGHT = 299_792_458.0;
export const MOUTH_WIDE = 0.078;
export const MOUTH_HIGH = 0.018;
export const RIM = 0.02;
export const MOST = 16;
export const RINGS = 30;
export const ANGLES = 72;
export const STEPS = 45;
export const MOST_SPOTS = 8;
export const TURNS = 3;
export const COLD = 0.5;
export const BAND = [2.4, 2.5] as const;
export const DEPTHS_CM = { water: 1.4, potato: 0.9, ice: 1100.0 } as const;

export type Food = keyof typeof DEPTHS_CM;

/** The engine's `Oven`: the box in cm, the food's height, the frequency in GHz, the quality. */
export interface Oven {
  width_cm: number;
  depth_cm: number;
  height_cm: number;
  food_cm: number;
  ghz: number;
  quality: number;
}

/** The engine's `HeatMap`: ring by ring from the middle, angle by angle, against the plate's mean. */
export interface HeatMap {
  radius_m: number;
  rings: number[][];
  mean: number;
}

export interface Spot {
  x_cm: number;
  y_cm: number;
  heat: number;
}

export interface Gap {
  first: number;
  second: number;
  cm: number;
  light: number;
  off: number;
}

/** One of the box's own waves: its frequency in GHz, its half waves across, along and up. */
export type Pattern = [number, number, number, number];

/** The engine's `MicrowaveFigures`. */
export interface MicrowaveFigures {
  wavelength_cm: number;
  half_cm: number;
  radius_cm: number;
  least: number;
  most: number;
  turned_least: number;
  turned_most: number;
  cold: number;
  turned_cold: number;
  uneven: number;
  turned_uneven: number;
  melted: number;
  least_dose: number;
  most_dose: number;
  patterns: number;
  nearest: Pattern;
  spots: Spot[];
  gaps: Gap[];
}

function within(x: number, low: number, high: number, what: string): void {
  if (!(Number.isFinite(x) && x >= low && x <= high)) throw new Error(`${what} is ${low} to ${high}`);
}

/** The engine's `Oven.__post_init__`: the same bounds, the same refusals. */
export function checkOven(o: Oven): void {
  within(o.width_cm, 20, 45, "the oven's width in cm");
  within(o.depth_cm, 20, 45, "the oven's depth in cm");
  within(o.height_cm, 12, 30, "the oven's height in cm");
  within(o.food_cm, 0.5, 10, "the food's height in cm");
  within(o.ghz, 2.4, 2.5, "the frequency in GHz");
  within(o.quality, 5, 200, "the quality");
}

export function wavelengthCm(ghz: number): number {
  return (LIGHT / (ghz * 1e9)) * 100;
}

export function lightFrom(gapCm: number, ghz: number): number {
  if (!(Number.isFinite(gapCm) && gapCm > 0)) throw new Error("a distance is more than naught");
  return ((2 * gapCm) / 100) * ghz * 1e9;
}

export function patternGhz(o: Oven, m: number, n: number, l: number): number {
  const [across, along, up] = [m / o.width_cm, n / o.depth_cm, l / o.height_cm];
  return ((LIGHT / 2) * 100 * Math.sqrt(across * across + along * along + up * up)) / 1e9;
}

/** By frequency, those of one frequency by their numbers: two roots may differ in the last bit. */
function byFrequency(p: Pattern, q: Pattern): number {
  const apart = Math.round(p[0] * 1e9) - Math.round(q[0] * 1e9);
  return apart || p[1] - q[1] || p[2] - q[2] || p[3] - q[3];
}

export function patternsBetween(o: Oven, low: number, high: number): Pattern[] {
  const out: Pattern[] = [];
  for (let m = 0; m <= MOST; m += 1) {
    for (let n = 0; n <= MOST; n += 1) {
      for (let l = 0; l <= MOST; l += 1) {
        if ([m, n, l].filter((i) => i === 0).length > 1) continue;
        const ghz = patternGhz(o, m, n, l);
        if (ghz >= low && ghz <= high) out.push([ghz, m, n, l]);
      }
    }
  }
  return out.sort(byFrequency);
}

export function nearestPattern(o: Oven): Pattern {
  const off = (p: Pattern) => Math.round(Math.abs(p[0] - o.ghz) * 1e9);
  return patternsBetween(o, 1.5, 3.5).reduce((best, p) => (off(p) < off(best) ? p : best));
}

function mouthAlong(ky: number): number {
  const u = (ky * MOUTH_WIDE) / Math.PI;
  return Math.abs(u - 1) < 1e-9 ? Math.PI / 4 : Math.cos((ky * MOUTH_WIDE) / 2) / (1 - u * u);
}

function mouthUp(kz: number, height: number): number {
  const half = (kz * MOUTH_HIGH) / 2;
  return (Math.cos(kz * (height - MOUTH_HIGH / 2)) * Math.sin(half)) / half;
}

/** The engine's `field_table`, its complex strengths as real and imaginary parts in turn. */
export type FieldTable = number[][];

export function fieldTable(o: Oven): FieldTable {
  checkOven(o);
  const [a, b, h, z] = [o.width_cm / 100, o.depth_cm / 100, o.height_cm / 100, o.food_cm / 100];
  const k0 = (2 * Math.PI * o.ghz * 1e9) / LIGHT;
  const loss = (k0 * k0) / o.quality;
  const upright = Array.from({ length: MOST }, (_, i) => {
    const kz = ((i + 1) * Math.PI) / h;
    return [kz * kz, kz * mouthUp(kz, h) * Math.sin(kz * z)];
  });
  const table: FieldTable = [];
  for (let m = 0; m <= MOST; m += 1) {
    const row: number[] = [];
    for (let n = 1; n <= MOST; n += 2) {
      const level = ((m * Math.PI) / a) ** 2 + ((n * Math.PI) / b) ** 2 - k0 * k0;
      let [re, im] = [0, 0];
      for (const [kz2, g] of upright) {
        const near = level + kz2;
        const size = near * near + loss * loss;
        re += (g * near) / size;
        im -= (g * loss) / size;
      }
      const sign = ((m + Math.floor(n / 2)) % 2 === 0 ? 1 : -1) * (m === 0 ? 1 : 2);
      const strength = sign * mouthAlong((n * Math.PI) / b);
      row.push(strength * re, strength * im);
    }
    table.push(row);
  }
  return table;
}

export function heatAt(o: Oven, table: FieldTable, xM: number, yM: number): number {
  const [a, b] = [o.width_cm / 100, o.depth_cm / 100];
  const [x, y] = [a / 2 + xM, b / 2 + yM];
  const along: number[] = [];
  for (let n = 1; n <= MOST; n += 2) along.push(Math.sin((n * Math.PI * y) / b));
  let [re, im] = [0, 0];
  for (let m = 0; m <= MOST; m += 1) {
    const row = table[m];
    let [r, i] = [0, 0];
    for (let n = 0; n < along.length; n += 1) {
      r += row[2 * n] * along[n];
      i += row[2 * n + 1] * along[n];
    }
    const across = Math.cos((m * Math.PI * x) / a);
    re += across * r;
    im += across * i;
  }
  return re * re + im * im;
}

export function plateRadiusM(o: Oven): number {
  return Math.min(o.width_cm, o.depth_cm) / 200 - RIM;
}

const sum = (values: readonly number[]) => values.reduce((s, v) => s + v, 0);
const PLACES = RINGS * RINGS * ANGLES;

export function heatMap(o: Oven): HeatMap {
  const table = fieldTable(o);
  const radius = plateRadiusM(o);
  const raw = Array.from({ length: RINGS }, (_, ring) => {
    const r = ((ring + 0.5) * radius) / RINGS;
    return Array.from({ length: ANGLES }, (_, j) => {
      const t = (2 * Math.PI * j) / ANGLES;
      return heatAt(o, table, r * Math.cos(t), r * Math.sin(t));
    });
  });
  const mean = sum(raw.map((ring, i) => (2 * i + 1) * sum(ring))) / PLACES;
  return { radius_m: radius, rings: raw.map((ring) => ring.map((q) => q / mean)), mean };
}

export function ringMeans(heat: HeatMap): number[] {
  return heat.rings.map((ring) => sum(ring) / ANGLES);
}

/** What every bite has taken after `time`: 1 has just melted. */
export function doses(heat: HeatMap, time: number, turning: boolean): number[][] {
  within(time, 0, 10, "the time in even times");
  if (!turning) return heat.rings.map((ring) => ring.map((q) => q * time));
  const passed = TURNS * ANGLES * time;
  const whole = Math.floor(passed);
  const rounds = Math.floor(whole / ANGLES);
  const rest = whole % ANGLES;
  const part = passed - whole;
  return heat.rings.map((ring) => {
    const full = rounds * sum(ring);
    let done = sum(ring.slice(0, rest));
    return ring.map((q, j) => {
      const next = ring[(j + rest) % ANGLES];
      const dose = (full + done + part * next) / (TURNS * ANGLES);
      done += next - q;
      return dose;
    });
  });
}

const share = (rings: number[][], least: number) =>
  sum(rings.map((ring, i) => (2 * i + 1) * ring.filter((q) => q >= least).length)) / PLACES;

const spread = (rings: number[][]) =>
  Math.sqrt(sum(rings.map((ring, i) => (2 * i + 1) * sum(ring.map((q) => (q - 1) ** 2)))) / PLACES);

const sixth = (v: number) => Math.floor(v * 1e6 + 0.5) / 1e6;

function middle(before: number, here: number, after: number): number {
  const bend = before - 2 * here + after;
  return bend === 0 ? 0 : (0.5 * (before - after)) / bend;
}

const AROUND = [-1, 0, 1].flatMap((u) => [-1, 0, 1].map((v) => [u, v])).filter(([u, v]) => u !== 0 || v !== 0);

export function spots(o: Oven, heat: HeatMap): Spot[] {
  const table = fieldTable(o);
  const step = heat.radius_m / STEPS;
  const side = Array.from({ length: 2 * STEPS + 3 }, (_, i) => i - STEPS - 1);
  const grid = side.map((i) => side.map((j) => heatAt(o, table, i * step, j * step) / heat.mean));
  const at = (i: number, j: number) => grid[i + STEPS + 1][j + STEPS + 1];
  const found: Spot[] = [];
  for (let i = -STEPS; i <= STEPS; i += 1) {
    for (let j = -STEPS; j <= STEPS; j += 1) {
      const q = at(i, j);
      if (i * i + j * j > STEPS * STEPS || q < 1) continue;
      if (AROUND.some(([u, v]) => at(i + u, j + v) > q)) continue;
      const x = i + middle(at(i - 1, j), q, at(i + 1, j));
      const y = j + middle(at(i, j - 1), q, at(i, j + 1));
      found.push({ x_cm: sixth(x * step * 100), y_cm: sixth(y * step * 100), heat: sixth(q) });
    }
  }
  return found.sort((p, q) => q.heat - p.heat || p.x_cm - q.x_cm || p.y_cm - q.y_cm).slice(0, MOST_SPOTS);
}

export function gaps(o: Oven, found: readonly Spot[]): Gap[] {
  const out: Gap[] = [];
  found.forEach((q, second) => {
    found.slice(0, second).forEach((p, first) => {
      const cm = sixth(Math.hypot(p.x_cm - q.x_cm, p.y_cm - q.y_cm));
      const light = lightFrom(cm, o.ghz);
      out.push({ first, second, cm, light, off: light / LIGHT - 1 });
    });
  });
  const near = (g: Gap) => Math.round(g.cm * 1e5);
  return out.sort((g, h) => near(g) - near(h) || g.first - h.first || g.second - h.second);
}

export function powerLeft(food: Food, cm: number): number {
  if (!(food in DEPTHS_CM)) throw new Error("the food is water, potato or ice");
  if (!(Number.isFinite(cm) && cm >= 0)) throw new Error("a depth is naught or more");
  return Math.exp(-cm / DEPTHS_CM[food]);
}

/** What of the figures hangs on the oven alone, worked out once per oven. */
export type OvenFigures = Omit<MicrowaveFigures, "melted" | "least_dose" | "most_dose">;

const least = (rings: number[][]) => Math.min(...rings.map((ring) => Math.min(...ring)));
const most = (rings: number[][]) => Math.max(...rings.map((ring) => Math.max(...ring)));

export function ovenFigures(o: Oven, heat: HeatMap): OvenFigures {
  const means = ringMeans(heat);
  const turned = means.map((q) => Array.from({ length: ANGLES }, () => q));
  const wave = wavelengthCm(o.ghz);
  const found = spots(o, heat);
  return {
    wavelength_cm: wave,
    half_cm: wave / 2,
    radius_cm: heat.radius_m * 100,
    least: least(heat.rings),
    most: most(heat.rings),
    turned_least: Math.min(...means),
    turned_most: Math.max(...means),
    cold: 1 - share(heat.rings, COLD),
    turned_cold: 1 - share(turned, COLD),
    uneven: spread(heat.rings),
    turned_uneven: spread(turned),
    patterns: patternsBetween(o, ...BAND).length,
    nearest: nearestPattern(o),
    spots: found,
    gaps: gaps(o, found),
  };
}

/** The three figures that change as the plate heats. */
export function doseFigures(taken: number[][]): Pick<MicrowaveFigures, "melted" | "least_dose" | "most_dose"> {
  return { melted: share(taken, 1), least_dose: least(taken), most_dose: most(taken) };
}
