/**
 * A telescope as large as the earth, in the browser: a port of
 * `backend/staunlabor/domain/experiments/aperture_synthesis.py` — where the
 * dishes stand as M87 sees them, the wave of the picture each pair measures, the
 * waves laid over one another and CLEAN — held to it by `simulate.test.ts`.
 *
 * Why here: the picture grows while the earth turns under the reader's dishes,
 * four measurements a second. A change to the model is made in Python first.
 */

/** Paper II, Table 2, km: X to the Greenwich meridian, Y to 90° east, Z to the north pole. */
const PLACES_KM = {
  chile: [2225.061, -5440.062, -2481.681],
  hawaii: [-5464.585, -2493.001, 2150.654],
  mexico: [-768.716, -5988.507, 2063.355],
  arizona: [-1828.796, -5054.407, 3427.865],
  spain: [5088.968, -301.681, 3825.012],
  greenland: [541.547, -1387.979, 6180.982],
  france: [4524.0, 468.042, 4460.31],
  pole: [0.81, -0.817, -6359.569],
} as const;
export type Place = keyof typeof PLACES_KM;
export const PLACES = Object.keys(PLACES_KM) as readonly Place[];
const DECLINATION_DEG = 12.39;
export const LOWEST_DEG = 10;
const BEGIN_H = -0.3;
const TURN_DEG_H = 360 / 23.9345;
export const STEP_H = 0.25;
export const HOURS: readonly [number, number] = [0, 12];
export const WAVES_MM: readonly [number, number] = [0.8, 4];
export type Scene = "ring" | "spots";
export const SCENES: readonly Scene[] = ["ring", "spots"];
const MICROARCSEC = Math.PI / (180 * 3600 * 1e6);
export const RING_UAS = 42;
const RING_SPOTS = 24;
const SPOT_UAS = 10;
const SOUTHERLY = 0.4;
const TWO_SPOTS: readonly Spot[] = [
  [-20, 12, 1],
  [20, -12, 0.6],
];
const HALF = 20;
const PIXEL_UAS = 3;
const GAIN = 0.1;
const ROUNDS = 300;
const STOP = 0.03;
const SOFT = 0.8;
const SEEN = 0.1;
const DARKER = 0.9;
const ALIKE = 0.55;
const FWHM = 2 * Math.sqrt(2 * Math.log(2));

/** The picture is so many points wide and high, and so many µas. */
export const SIDE_POINTS = 2 * HALF + 1;
export const SIDE_UAS = SIDE_POINTS * PIXEL_UAS;

type Pair = readonly [number, number];
/** East and north, µas, and brightness. */
type Spot = readonly [number, number, number];

/** The engine's `Watch`. */
export interface Watch {
  places: readonly Place[];
  hours: number;
  wave_mm: number;
  scene: Scene;
  clean: boolean;
}

/** The engine's `View`. */
interface View {
  east_km: number;
  north_km: number;
  height_deg: number;
}

/** The engine's `Figures`. */
export interface DishFigures {
  seeing: number;
  pairs: number;
  measured: number;
  longest_km: number;
  finest_uas: number | null;
  likeness: number;
  middle: number;
  faintest: number;
  ring: boolean;
}

/** The engine's `Watch.__post_init__`: the same bounds, the same refusals. */
function checkWatch(watch: Watch): void {
  if (!watch.places.every((p) => p in PLACES_KM) || new Set(watch.places).size !== watch.places.length) {
    throw new Error(`the places are some of ${PLACES.join(", ")}, each once`);
  }
  const bounds: [string, number, Pair][] = [
    ["time, h,", watch.hours, HOURS],
    ["wavelength, mm,", watch.wave_mm, WAVES_MM],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new Error(`the ${name} is ${low} to ${high}`);
    }
  }
  if (!SCENES.includes(watch.scene)) throw new Error(`the sky shows one of ${SCENES.join(", ")}`);
}

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Where a point of the earth, km from its middle, stands seen from M87, so many hours into the watch. */
export function viewOf([x, y, z]: readonly [number, number, number], hours: number): View {
  const angle = rad(BEGIN_H * 15 + hours * TURN_DEG_H);
  const dec = rad(DECLINATION_DEG);
  const towards = Math.cos(angle) * x - Math.sin(angle) * y;
  const near = Math.sin(dec) * z + Math.cos(dec) * towards;
  return {
    east_km: Math.sin(angle) * x + Math.cos(angle) * y,
    north_km: Math.cos(dec) * z - Math.sin(dec) * towards,
    height_deg: (Math.asin(near / Math.sqrt(x * x + y * y + z * z)) * 180) / Math.PI,
  };
}

/** The engine's `view`. */
export const view = (place: Place, hours: number): View => viewOf(PLACES_KM[place], hours);

/** How far apart, km east and north, each pair stood at each measurement, seen from M87. */
export function tracksKm(watch: Watch): Pair[] {
  checkWatch(watch);
  const out: Pair[] = [];
  const last = Math.floor(watch.hours / STEP_H + 1e-9);
  for (let k = 0; k <= last; k++) {
    const up = watch.places.map((p) => view(p, k * STEP_H)).filter((v) => v.height_deg >= LOWEST_DEG);
    up.forEach((a, i) => {
      for (const b of up.slice(i + 1)) out.push([b.east_km - a.east_km, b.north_km - a.north_km]);
    });
  }
  return out;
}

/** The sky's spots, all together 1 bright. */
function spots(scene: Scene): Spot[] {
  const parts: readonly Spot[] =
    scene === "ring"
      ? Array.from({ length: RING_SPOTS }, (_, i) => {
          const a = (2 * Math.PI * i) / RING_SPOTS;
          return [(RING_UAS / 2) * Math.sin(a), (RING_UAS / 2) * Math.cos(a), 1 - SOUTHERLY * Math.cos(a)];
        })
      : TWO_SPOTS;
  const total = parts.reduce((sum, p) => sum + p[2], 0);
  return parts.map(([x, y, b]) => [x, y, b / total]);
}

/** How many crests a µas the wave has that a pair so far apart measures. */
const perUas = (km: number, waveMm: number) => ((km * 1e6) / waveMm) * MICROARCSEC;

/** The wave `u` crests a µas east and `v` north in the sky: its share in step with the middle and out of step. */
function strength(u: number, v: number, scene: Scene): Pair {
  const fade = Math.exp(-2 * ((Math.PI * SPOT_UAS) / FWHM) ** 2 * (u * u + v * v));
  let even = 0;
  let odd = 0;
  for (const [x, y, b] of spots(scene)) {
    const a = 2 * Math.PI * (u * x + v * y);
    even += b * Math.cos(a);
    odd += b * Math.sin(a);
  }
  return [fade * even, -fade * odd];
}

/** Each wave's weight: one for every cell of the plane of waves, shared by the waves that fall into it. */
function countedOnce(waves: readonly Pair[]): number[] {
  const cell = 1 / SIDE_UAS;
  const cells = waves.map(([u, v]) => {
    const a = Math.floor(u / cell + 0.5);
    const b = Math.floor(v / cell + 0.5);
    // A wave and its mirror image are one and the same.
    return a > 0 || (a === 0 && b >= 0) ? `${a} ${b}` : `${0 - a} ${0 - b}`;
  });
  const count = new Map<string, number>();
  for (const c of cells) count.set(c, (count.get(c) ?? 0) + 1);
  return cells.map((c) => 1 / ((count.get(c) ?? 1) * count.size));
}

/** The waves laid over one another, row by row from north to south, each from east (left) to west. */
function laidOver(waves: readonly Pair[], shares: readonly Pair[], half: number): Float64Array {
  const side = 2 * half + 1;
  const out = new Float64Array(side * side);
  const cos = new Float64Array(side);
  const sin = new Float64Array(side);
  waves.forEach(([u, v], k) => {
    const [even, odd] = shares[k];
    for (let i = 0; i < side; i++) {
      const a = 2 * Math.PI * u * (half - i) * PIXEL_UAS;
      cos[i] = Math.cos(a);
      sin[i] = Math.sin(a);
    }
    for (let j = 0; j < side; j++) {
      const a = 2 * Math.PI * v * (half - j) * PIXEL_UAS;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const p = even * c - odd * s;
      const q = -even * s - odd * c;
      for (let i = 0; i < side; i++) out[j * side + i] += p * cos[i] + q * sin[i];
    }
  });
  return out;
}

/** Round spots of this width at half height, drawn onto the picture's points. */
function drawn(parts: readonly Spot[], widthUas: number): Float64Array {
  const spread = -((FWHM / widthUas) ** 2) / 2;
  const axis = Array.from({ length: SIDE_POINTS }, (_, i) => (HALF - i) * PIXEL_UAS);
  const out = new Float64Array(SIDE_POINTS * SIDE_POINTS);
  for (const [x, y, b] of parts) {
    const across = axis.map((a) => Math.exp(spread * (a - x) ** 2));
    axis.forEach((a, j) => {
      const here = b * Math.exp(spread * (a - y) ** 2);
      for (let i = 0; i < SIDE_POINTS; i++) out[j * SIDE_POINTS + i] += here * across[i];
    });
  }
  return out;
}

const largest = (values: Float64Array) => values.reduce((a, b) => Math.max(a, b), -Infinity);

/** CLEAN: the raw picture as a list of points, drawn as spots as wide as the array resolves. */
function cleaned(raw: Float64Array, beam: Float64Array, widthUas: number): Float64Array {
  const side = SIDE_POINTS;
  const wide = 4 * HALF + 1;
  const rest = raw.slice();
  const found = new Float64Array(raw.length);
  const first = largest(raw);
  for (let round = 0; round < ROUNDS; round++) {
    const top = largest(rest);
    if (top <= STOP * first) break;
    // The first of the brightest, as good as equal ones included: both sides then pick the same.
    const at = rest.findIndex((v) => v >= top * (1 - 1e-9));
    found[at] += GAIN * top;
    const row = Math.floor(at / side);
    const column = at % side;
    for (let j = 0; j < side; j++) {
      const start = (j - row + 2 * HALF) * wide + 2 * HALF - column;
      for (let i = 0; i < side; i++) rest[j * side + i] -= GAIN * top * beam[start + i];
    }
  }
  const parts: Spot[] = [];
  found.forEach((b, at) => {
    if (b > 0) parts.push([(HALF - (at % side)) * PIXEL_UAS, (HALF - Math.floor(at / side)) * PIXEL_UAS, b]);
  });
  return drawn(parts, widthUas);
}

/** The wavelength over the longest distance: how fine the array can see. */
const finestUas = (tracks: readonly Pair[], waveMm: number) =>
  1 / perUas(Math.max(...tracks.map(([e, n]) => Math.hypot(e, n))), waveMm);

/** The picture so far, brightest point 1, raw with its troughs below naught; all naught while no pair has measured. */
export function picture(watch: Watch): Float64Array {
  const tracks = tracksKm(watch);
  if (tracks.length === 0) return new Float64Array(SIDE_POINTS * SIDE_POINTS);
  const waves = tracks.map(([e, n]): Pair => [perUas(e, watch.wave_mm), perUas(n, watch.wave_mm)]);
  const weights = countedOnce(waves);
  const shares = waves.map(([u, v], k): Pair => {
    const [even, odd] = strength(u, v, watch.scene);
    return [weights[k] * even, weights[k] * odd];
  });
  let out = laidOver(waves, shares, HALF);
  if (watch.clean) {
    const points = weights.map((w): Pair => [w, 0]);
    out = cleaned(out, laidOver(waves, points, 2 * HALF), SOFT * finestUas(tracks, watch.wave_mm));
  }
  const top = largest(out);
  return out.map((v) => v / top);
}

/** What stands in the sky, on the picture's points, brightest 1. */
export function sky(scene: Scene): Float64Array {
  const out = drawn(spots(scene), SPOT_UAS);
  const top = largest(out);
  return out.map((v) => v / top);
}

/** How alike two pictures are: 1 the same but for brightness and contrast, 0 nothing in common. */
function likenessOf(a: Float64Array, b: Float64Array): number {
  const mean = (v: Float64Array) => v.reduce((x, y) => x + y, 0) / v.length;
  const [ma, mb] = [mean(a), mean(b)];
  let [ab, aa, bb] = [0, 0, 0];
  a.forEach((x, k) => {
    ab += (x - ma) * (b[k] - mb);
    aa += (x - ma) ** 2;
    bb += (b[k] - mb) ** 2;
  });
  return aa > 0 ? ab / Math.sqrt(aa * bb) : 0;
}

/** The figures beside the picture `points`, which is `picture`'s for this watch. */
export function figures(watch: Watch, points: Float64Array): DishFigures {
  const tracks = tracksKm(watch);
  const along = spots("ring").map(([x, y]) => {
    const i = Math.floor(HALF - x / PIXEL_UAS + 0.5);
    const j = Math.floor(HALF - y / PIXEL_UAS + 0.5);
    return points[j * SIDE_POINTS + i];
  });
  const middle = points[HALF * SIDE_POINTS + HALF];
  const faintest = Math.min(...along);
  const likeness = Math.max(0, likenessOf(points, sky(watch.scene)));
  const seeing = watch.places.filter((p) => view(p, watch.hours).height_deg >= LOWEST_DEG).length;
  return {
    seeing,
    pairs: (seeing * (seeing - 1)) / 2,
    measured: tracks.length,
    longest_km: tracks.reduce((most, [e, n]) => Math.max(most, Math.hypot(e, n)), 0),
    finest_uas: tracks.length ? finestUas(tracks, watch.wave_mm) : null,
    likeness,
    middle,
    faintest,
    ring: watch.scene === "ring" && likeness > ALIKE && faintest > SEEN && middle < DARKER * faintest,
  };
}
