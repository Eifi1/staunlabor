/**
 * The hall that wraps you in, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/early_reflections.py` — five walls' first reflections, what of all the sound at a seat is
 * early and what late, and which reflection stands out as an echo — held to it by `simulate.test.ts`.
 *
 * Why here: the plan and the bars follow the sliders at once. A change to the model is made in Python first.
 */

export const SOUND_M_S = 343;
export const EARLY_MS = 80;
const ECHO_MS = 100;
/** Where the players stand, from the front wall, and how far off the middle line the seat is, as a share of the width. */
export const STAGE_M = 6;
export const ASIDE = 1 / 6;
const EAR_M = 1.2;
const BEHIND_M = 2;
const REFLECTED = 31200;
const FALL_M = 0.04;
const FALL_EARLY = 1.11;
const CLEAR_DB = 2;

export const LENGTH_M: [number, number] = [15, 70];
export const WIDTH_M: [number, number] = [10, 60];
export const HEIGHT_M: [number, number] = [8, 45];
export const REVERB_S: [number, number] = [0.5, 4];
export const SEAT_M: [number, number] = [5, 62];
export const FOCUS_DB: [number, number] = [0, 20];

/** The engine's `Hall`: its size, m, how long it rings, s, the seat's distance from the players along the hall, m, and by how much
 *  the back wall's reflection is louder than a flat one's, dB. */
export interface Hall {
  length_m: number;
  width_m: number;
  height_m: number;
  reverb_s: number;
  seat_m: number;
  focus_db: number;
}

export type Wall = "front" | "near" | "far" | "back" | "ceiling";

/** The engine's `Reflection`. */
export interface Reflection {
  wall: Wall;
  path_m: number;
  delay_ms: number;
  level_db: number;
  rest_db: number;
  kind: "early" | "late" | "echo";
}

/** The engine's `HallFigures`. */
export interface HallFigures {
  distance_m: number;
  volume_m3: number;
  reflections: Reflection[];
  clarity_db: number;
  strength_db: number;
  early_share: number;
  half_long_m: number;
  half_wide_m: number;
  loner: number | null;
  loner_db: number | null;
  kind: "echo" | "blurred" | "balanced" | "clear";
}

/** How far from the players the last seat is. */
export const lastSeatM = (length: number): number => length - STAGE_M - BEHIND_M;

function checkHall(h: Hall): void {
  const bounds: [keyof Hall, [number, number]][] = [
    ["length_m", LENGTH_M],
    ["width_m", WIDTH_M],
    ["height_m", HEIGHT_M],
    ["reverb_s", REVERB_S],
    ["seat_m", SEAT_M],
    ["focus_db", FOCUS_DB],
  ];
  for (const [name, [low, high]] of bounds) {
    const value = h[name];
    if (!(value >= low && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
  if (h.seat_m > lastSeatM(h.length_m)) throw new Error("the seat must be within the hall");
}

const distanceM = (h: Hall): number => Math.hypot(h.seat_m, ASIDE * h.width_m);

/** The direct sound, the reflections up to 80 ms and all later ones, against the direct sound 10 m away. */
function energies(h: Hall): [number, number, number] {
  const r = distanceM(h);
  const volume = h.length_m * h.width_m * h.height_m;
  const reflected = ((REFLECTED * h.reverb_s) / volume) * Math.exp((-FALL_M * r) / h.reverb_s);
  const late = reflected * Math.exp(-FALL_EARLY / h.reverb_s);
  return [100 / r ** 2, reflected - late, late];
}

/** All the reverberation still to come `ms` after the direct sound, against the direct sound, dB. */
export function restDb(h: Hall, ms: number): number {
  checkHall(h);
  if (!(Number.isFinite(ms) && ms >= 0)) throw new Error("the time must be naught or more");
  const [direct, early, late] = energies(h);
  const fall = (FALL_EARLY * ms) / (EARLY_MS * h.reverb_s);
  return 10 * Math.log10((early + late) / direct) - (10 * fall) / Math.LN10;
}

function kindOf(delay: number, level: number, rest: number): Reflection["kind"] {
  if (delay <= EARLY_MS) return "early";
  return delay >= ECHO_MS && level > rest ? "echo" : "late";
}

function reflectionsOf(h: Hall): Reflection[] {
  const r = distanceM(h);
  const aside = ASIDE * h.width_m;
  const ways: [Wall, number, number][] = [
    ["front", Math.hypot(h.seat_m + 2 * STAGE_M, aside), 0],
    ["near", Math.hypot(h.seat_m, h.width_m - aside), 0],
    ["far", Math.hypot(h.seat_m, h.width_m + aside), 0],
    ["back", Math.hypot(2 * (h.length_m - STAGE_M) - h.seat_m, aside), h.focus_db],
    ["ceiling", Math.hypot(r, 2 * (h.height_m - EAR_M)), 0],
  ];
  return ways.map(([wall, path, gain]) => {
    const delay = (1000 * (path - r)) / SOUND_M_S;
    const level = 20 * Math.log10(r / path) + gain;
    const rest = restDb(h, delay);
    return {
      wall,
      path_m: path,
      delay_ms: delay,
      level_db: level,
      rest_db: rest,
      kind: kindOf(delay, level, rest),
    };
  });
}

/** The reflection after 100 ms that stands out most: its place, and how far above the reverberation still to come. */
function lonerOf(reflections: Reflection[]): [number | null, number | null] {
  let place: number | null = null;
  let above: number | null = null;
  reflections.forEach((one, i) => {
    const over = one.level_db - one.rest_db;
    if (one.delay_ms >= ECHO_MS && (above === null || over >= above)) [place, above] = [i, over];
  });
  return [place, above];
}

function hallKind(reflections: Reflection[], clarity: number): HallFigures["kind"] {
  if (reflections.some((one) => one.kind === "echo")) return "echo";
  if (clarity < -CLEAR_DB) return "blurred";
  return clarity > CLEAR_DB ? "clear" : "balanced";
}

/** What reaches the seat, and when. */
export function figures(h: Hall): HallFigures {
  checkHall(h);
  const r = distanceM(h);
  const [direct, early, late] = energies(h);
  const clarity = 10 * Math.log10((direct + early) / late);
  const reflections = reflectionsOf(h);
  const [loner, above] = lonerOf(reflections);
  const half = (r + (SOUND_M_S * EARLY_MS) / 1000) / 2;
  return {
    distance_m: r,
    volume_m3: h.length_m * h.width_m * h.height_m,
    reflections,
    clarity_db: clarity,
    strength_db: 10 * Math.log10(direct + early + late),
    early_share: (direct + early) / (direct + early + late),
    half_long_m: half,
    half_wide_m: Math.sqrt(half ** 2 - (r / 2) ** 2),
    loner,
    loner_db: above,
    kind: hallKind(reflections, clarity),
  };
}
