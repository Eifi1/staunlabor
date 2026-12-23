/**
 * The island drifts away, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hotspot_track.py` — the volcanoes of
 * the Hawaiian-Emperor chain, the plate that carries them off, how far that
 * misses the real ones, the line through their ages, and the satellites'
 * speeds — held to it by `simulate.test.ts`.
 *
 * Why here: the volcanoes ride through the drawing at sixty frames a second,
 * and the row of them follows the hand. A change to the model is made in
 * Python first.
 */

import type { HawaiiRequest } from "@/shared/types/experiments";

export const EARTH_KM = 6371;
export const TURN_MA = 43.1;

/** The engine's `Volcano`, in its order; `null` where no place is known. */
export type Volcano = readonly [
  name: string,
  along_km: number,
  age_ma: number,
  error_ma: number,
  lat: number | null,
  lon: number | null,
];

export const VOLCANOES: readonly Volcano[] = [
  ["Kilauea", 0, 0, 0.4, 19.4167, -155.2833],
  ["Mauna Kea", 54, 0.375, 0.05, 19.8206, -155.4681],
  ["Kohala", 100, 0.43, 0.02, 20.0861, -155.7172],
  ["Haleakala", 182, 0.75, 0.04, 20.7097, -156.2533],
  ["Kahoolawe", 185, 1.03, 0.18, 20.55, -156.6],
  ["West Maui", 221, 1.32, 0.04, 20.9, -156.6167],
  ["Lanai", 226, 1.28, 0.04, 20.8333, -156.9333],
  ["East Molokai", 256, 1.76, 0.07, 21.1167, -156.85],
  ["West Molokai", 280, 1.9, 0.06, 21.15, -157.2333],
  ["Koolau", 339, 2.6, 0.1, 21.3167, -157.7667],
  ["Waianae", 374, 3.7, 0.1, 21.5, -158.15],
  ["Kauai", 519, 5.1, 0.2, 22.0833, -159.5],
  ["Niihau", 565, 4.89, 0.11, 21.9, -160.1667],
  ["Kaula", 600, 4, 0.2, 21.65, -160.5333],
  ["Nihoa", 780, 7.2, 0.3, 23.05, -161.9167],
  ["20", 913, 9.2, 0.8, null, null],
  ["Necker", 1058, 10.3, 0.4, 23.5764, -164.7],
  ["La Perouse", 1209, 12, 0.4, 23.8689, -166.286],
  ["Brooks", 1256, 13, 0.6, 24.1167, -166.8167],
  ["Gardner", 1435, 12.3, 1, 25.0167, -167.9833],
  ["Laysan", 1818, 19.9, 0.3, 25.7675, -171.7334],
  ["Northampton", 1841, 26.6, 2.7, 25.5, -172.4],
  ["Pearl and Hermes", 2281, 20.6, 0.5, 27.8, -175.85],
  ["Midway", 2432, 27.7, 0.6, 28.2, -177.35],
  ["57", 2600, 28, 0.4, null, null],
  ["63", 2825, 27.4, 0.5, null, null],
  ["Colahan", 3128, 38.6, 0.3, 31.25, 176],
  ["Abbott", 3280, 38.7, 0.9, 31.8, 174.3],
  ["Daikakuji", 3493, 42.4, 2.3, 32.0833, 172.3],
  ["Yuryaku", 3520, 43.4, 1.6, 32.67, 172.27],
  ["Kimmei", 3668, 39.9, 1.2, 33.6833, 171.6333],
  ["Koko", 3758, 48.1, 0.8, 35.25, 171.5833],
  ["Ojin", 4102, 55.2, 0.7, 37.97, 170.38],
  ["Jingu", 4175, 55.4, 0.9, 38.8333, 171.25],
  ["Nintoku", 4452, 56.2, 0.6, 41.08, 170.57],
  ["South Suiko", 4794, 59.6, 0.6, null, null],
  ["Suiko", 4860, 64.7, 1.1, 44.5833, 170.3333],
];

export const REACHES = {
  islands: [0, 600],
  hawaiian: [0, 3280],
  whole: [0, 4860],
  emperor: [3493, 4860],
} as const;
export const VIEWS = ["islands", "hawaiian", "whole"] as const;
type Reach = keyof typeof REACHES;

export const SLOWEST = 20;
export const FASTEST = 160;
export const LEAST_AZIMUTH = 270;
export const MOST_AZIMUTH = 360;
export const MOST_TURN = 90;
export const LIFE_YR = 80;
export const NAIL_MM_YR = 12 * 3.47;
export const STATIONS = {
  MKEA: [-62.696, 35.177, 0.17, 0.146],
  ZIMM: [19.729, 16.352, 0.103, 0.099],
} as const;
export const SUMMITS = [
  [0, 0],
  [0.375, 4207],
  [0.75, 3055],
  [5.1, 1598],
  [10.3, 84],
  [12.3, 52],
  [27.7, 13],
  [64.7, -951],
] as const;

/** The engine's `Slide`: the plate's speed, where it goes, how far it turned, and the stretch looked at. */
export type Slide = HawaiiRequest;

/** The engine's `Line`. */
interface Line {
  speed_mm_yr: number;
  error_mm_yr: number;
  start_km: number;
  r: number;
  volcanoes: number;
  through_mm_yr: number;
}

/** The engine's `Figures`. */
export interface HawaiiFigures {
  miss_km: number;
  least_km: number;
  life_m: number;
  nails: number;
}

export type Verdict = "turn" | "slow" | "fast" | "south" | "north" | "fits";
/** Kilometres east and north of the hot spot. */
export type Km = readonly [east: number, north: number];
type Vec = readonly [number, number, number];

const radians = (deg: number) => (deg * Math.PI) / 180;
const within = (v: number, lo: number, hi: number) => v >= lo && v <= hi;

/** The bounds of the engine's `Slide`. */
function checkSlide(s: Slide): void {
  if (!VIEWS.includes(s.reach)) throw new Error(`a view is one of ${VIEWS.join(", ")}`);
  if (!within(s.speed_mm_yr, SLOWEST, FASTEST)) throw new Error("a plate goes 20 to 160 mm a year");
  if (!within(s.azimuth_deg, LEAST_AZIMUTH, MOST_AZIMUTH)) {
    throw new Error("a direction lies 270 to 360 degrees from north");
  }
  if (!within(s.turn_deg, 0, MOST_TURN)) throw new Error("a turn is 0 to 90 degrees");
}

function vector(lat: number, lon: number): Vec {
  const [a, b] = [radians(lat), radians(lon)];
  return [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)];
}
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const [LAT, LON] = [19.4167, -155.2833];
const HOT = vector(LAT, LON);
const EAST: Vec = [-Math.sin(radians(LON)), Math.cos(radians(LON)), 0];
const NORTH = cross(HOT, EAST);

/** `p` after the plate has moved `way` km over the hot spot towards `azimuth`. */
function carried(p: Vec, azimuth: number, way: number): Vec {
  const a = radians(azimuth);
  const ahead = NORTH.map((n, i) => Math.cos(a) * n + Math.sin(a) * EAST[i]) as unknown as Vec;
  const k = cross(HOT, ahead);
  const [c, s] = [Math.cos(way / EARTH_KM), Math.sin(way / EARTH_KM)];
  const kp = dot(k, p) * (1 - c);
  const kxp = cross(k, p);
  return p.map((v, i) => v * c + kxp[i] * s + k[i] * kp) as unknown as Vec;
}

function apartKm(a: Vec, b: Vec): number {
  const n = cross(a, b);
  return EARTH_KM * Math.atan2(Math.sqrt(dot(n, n)), dot(a, b));
}

/** A place on the map: km east and north, distance and direction from Kilauea true. */
function flat(p: Vec): Km {
  const [x, y, far] = [dot(p, EAST), dot(p, NORTH), apartKm(HOT, p)];
  const across = Math.hypot(x, y);
  return across < 1e-12 ? [0, 0] : [(far * x) / across, (far * y) / across];
}

function spot(slide: Slide, age: number, now: number): Vec {
  const older = Math.max(0, age - Math.max(now, TURN_MA));
  const newer = Math.max(0, Math.min(age, TURN_MA) - now);
  const p = carried(HOT, slide.azimuth_deg + slide.turn_deg, slide.speed_mm_yr * older);
  return carried(p, slide.azimuth_deg, slide.speed_mm_yr * newer);
}

/** Where a volcano made `age` million years ago stood `now` million years ago. */
export const place = (slide: Slide, age: number, now = 0): Km => flat(spot(slide, age, now));

/** Where a place on the globe lies today, km east and north of Kilauea. */
export const onMap = (lat: number, lon: number): Km => flat(vector(lat, lon));

/** The volcanoes of a stretch of the chain. */
export function inside(reach: Reach): Volcano[] {
  const [near, far] = REACHES[reach];
  return VOLCANOES.filter(([, along]) => within(along, near, far));
}

/** The oldest volcano's age in a stretch: how far back its clock goes. */
export const oldestMa = (reach: Reach): number => Math.max(...inside(reach).map((v) => v[2]));

function missKm(slide: Slide): number {
  const pairs = inside(slide.reach).flatMap(([, , age, , lat, lon]) =>
    lat === null || lon === null ? [] : [apartKm(spot(slide, age, 0), vector(lat, lon)) ** 2],
  );
  return Math.sqrt(pairs.reduce((sum, v) => sum + v, 0) / pairs.length);
}

const STEPS = [8, 4, 2, 1];
const ASIDE = [-1, 0, 1];
const known = new Map<Slide["reach"], Slide>();

/** The whole numbers of speed, direction and turn that miss least; sought once for a stretch. */
export function best(reach: Slide["reach"]): Slide {
  const found = known.get(reach);
  if (found) return found;
  const turns = reach === "whole" ? ASIDE : [0];
  let slide: Slide = { speed_mm_yr: 80, azimuth_deg: 300, turn_deg: reach === "whole" ? 60 : 0, reach };
  let least = missKm(slide);
  for (const step of STEPS) {
    for (let better = true; better;) {
      better = false;
      const middle = slide;
      for (const [i, j, k] of ASIDE.flatMap((a) => ASIDE.flatMap((b) => turns.map((c) => [a, b, c])))) {
        const tried: Slide = {
          speed_mm_yr: middle.speed_mm_yr + i * step,
          azimuth_deg: middle.azimuth_deg + j * step,
          turn_deg: Math.min(MOST_TURN, Math.max(0, middle.turn_deg + k * step)),
          reach,
        };
        const missed = missKm(tried);
        if (missed < least - 1e-9) [slide, least, better] = [tried, missed, true];
      }
    }
  }
  known.set(reach, slide);
  return slide;
}

export const SPEED_OFF = 0.1;
export const AZIMUTH_OFF = 5;
export const TURN_OFF = 20;

/** What to change first, or that the slide fits. */
export function verdict(slide: Slide): Verdict {
  checkSlide(slide);
  const aim = best(slide.reach);
  if (slide.reach === "whole" && Math.abs(slide.turn_deg - aim.turn_deg) > TURN_OFF) return "turn";
  if (slide.speed_mm_yr < (1 - SPEED_OFF) * aim.speed_mm_yr) return "slow";
  if (slide.speed_mm_yr > (1 + SPEED_OFF) * aim.speed_mm_yr) return "fast";
  if (Math.abs(slide.azimuth_deg - aim.azimuth_deg) > AZIMUTH_OFF) {
    return slide.azimuth_deg > aim.azimuth_deg ? "north" : "south";
  }
  return "fits";
}

/** The page's figures for a slide. */
export function figures(slide: Slide): HawaiiFigures {
  checkSlide(slide);
  return {
    miss_km: missKm(slide),
    least_km: missKm(best(slide.reach)),
    life_m: (slide.speed_mm_yr * LIFE_YR) / 1000,
    nails: slide.speed_mm_yr / NAIL_MM_YR,
  };
}

/** The line of age over distance through a stretch's volcanoes, and the speed it means. */
export function line(reach: Reach): Line {
  const rows = inside(reach).map(([, d, a]) => [d, a] as const);
  const n = rows.length;
  const sum = (of: (d: number, a: number) => number) => rows.reduce((s, [d, a]) => s + of(d, a), 0);
  const [dMean, aMean] = [sum((d) => d) / n, sum((_, a) => a) / n];
  const sdd = sum((d) => (d - dMean) ** 2);
  const saa = sum((_, a) => (a - aMean) ** 2);
  const sda = sum((d, a) => (d - dMean) * (a - aMean));
  const [speed, r] = [sdd / sda, sda / Math.sqrt(sdd * saa)];
  return {
    speed_mm_yr: speed,
    error_mm_yr: speed * Math.sqrt((1 / r ** 2 - 1) / (n - 2)),
    start_km: dMean - aMean * speed,
    r,
    volcanoes: n,
    through_mm_yr: sum((d) => d * d) / sum((d, a) => d * a),
  };
}

/** A station's speed over the ground today, its error, mm a year, and its direction, degrees. */
export function satellite(station: keyof typeof STATIONS): [speed: number, error: number, azimuth: number] {
  const [east, north, de, dn] = STATIONS[station];
  const speed = Math.hypot(east, north);
  const azimuth = (Math.atan2(east, north) * 180) / Math.PI;
  return [speed, Math.hypot(east * de, north * dn) / speed, (azimuth + 360) % 360];
}

/** How high a volcano of an age stands over the sea in the drawing, m, below it where negative. */
export function summitM(age: number): number {
  const i = SUMMITS.findIndex(([a]) => a > age);
  if (i < 0) return SUMMITS[SUMMITS.length - 1][1];
  const [[a, low], [b, high]] = [SUMMITS[i - 1], SUMMITS[i]];
  return low + ((high - low) * (Math.max(age, 0) - a)) / (b - a);
}
