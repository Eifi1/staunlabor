/**
 * When the mirror fogs, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/dew_point.py` — the room's dew point, the cold glass that warms while water
 * settles on it and dries off again, and what airing leaves of the humidity — held to it by `simulate.test.ts`. The
 * vapour's formulas are the mountain's (`mountain.ts`), as in the engine.
 *
 * Why here: the glass and the air are set by hand and the drawing follows. A run takes a few thousandths of a second, so
 * the last ones are kept for the frames in between. A change to the model is made in Python first.
 */

import { C_PD, G0, KELVIN, L_V, SEA_PA, dewPointC, mixingRatio, saturationPa } from "./mountain";

export type Thing = "glasses" | "mirror";
type Stage = "clear" | "fogging" | "drying" | "dry";
type Airing = "dries" | "same" | "wets" | "drips";

const AIR_C = 20.0;
const AIR_W_MK = 0.02514;
const AIR_M2_S = 1.516e-5;
const AIR_PRANDTL = 0.7309;
const CONVECTION_K = 10.0;
const SIGMA = 5.670374419e-8;
const EMISSIVITY = 0.95;
const GLASS_J_M3K = 2.1e6;
const THINGS: Record<Thing, readonly [number, number, number]> = {
  glasses: [0.05, 0.002, 2],
  mirror: [0.6, 0.004, 1],
};
const STEP_S: Record<Thing, number> = { glasses: 1.0, mirror: 10.0 };
const LONGEST_S: Record<Thing, number> = { glasses: 3600.0, mirror: 14400.0 };
const SHOWN_TAUS = 3.0;
const SHOWN_LIVES = 1.25;
const COURSE_POINTS = 120;
export const ROOM_C = [10.0, 30.0] as const;
export const HUMIDITY_PCT = [1.0, 100.0] as const;
export const SURFACE_C = [-15.0, 30.0] as const;
export const OUTSIDE_C = [-15.0, 30.0] as const;
export const OUTSIDE_PCT = [30.0, 100.0] as const;
const SECONDS = [0.0, 14400.0] as const;
const SAME_PCT = 0.5;
/** The runs kept, as many as the engine keeps. */
const KEPT = 8;

/** The engine's `Setup`: the glass, the room, °C and %, the glass at the start, °C, the air outside, and the time, s. */
export interface Setup {
  thing: Thing;
  room_c: number;
  humidity_pct: number;
  surface_c: number;
  outside_c: number;
  outside_pct: number;
  seconds: number;
}

/** The engine's `FogmirrorFigures`. */
export interface FogmirrorFigures {
  dew_c: number;
  water_g_kg: number;
  glass_c: number;
  at_glass_pct: number;
  film_g_m2: number;
  stage: Stage;
  peak_s: number | null;
  peak_g_m2: number;
  clear_s: number | null;
  end_s: number;
  course: [number, number, number][];
  outside_g_kg: number;
  aired_pct: number;
  airing: Airing;
}

interface Glass {
  room_c: number;
  air_g_kg: number;
  convection: number;
  radiation: number;
  capacity: number;
}

interface Run {
  glass: Glass;
  step_s: number;
  wet: (readonly [number, number])[];
  peak_s: number | null;
  peak_g_m2: number;
  clear_s: number | null;
  dry_from: readonly [number, number];
  end_s: number;
}

function check(s: Setup): void {
  if (!(s.thing in THINGS)) throw new RangeError("the glass is glasses or mirror");
  const bounds: [string, number, readonly [number, number]][] = [
    ["the room, °C,", s.room_c, ROOM_C],
    ["the room's humidity, %,", s.humidity_pct, HUMIDITY_PCT],
    ["the glass, °C,", s.surface_c, SURFACE_C],
    ["the air outside, °C,", s.outside_c, OUTSIDE_C],
    ["the humidity outside, %,", s.outside_pct, OUTSIDE_PCT],
    ["the time, s,", s.seconds, SECONDS],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(least <= value && value <= most)) throw new RangeError(`${name} is ${least} to ${most}`);
  }
}

function convectionWM2K(heightM: number): number {
  const rayleigh = (((G0 / (AIR_C + KELVIN)) * CONVECTION_K * heightM ** 3) / AIR_M2_S ** 2) * AIR_PRANDTL;
  const nusselt = 0.68 + (0.67 * rayleigh ** 0.25) / (1 + (0.492 / AIR_PRANDTL) ** (9 / 16)) ** (4 / 9);
  return (AIR_W_MK / heightM) * nusselt;
}

const radiationWM2K = () => 4 * EMISSIVITY * SIGMA * (AIR_C + KELVIN) ** 3;

/** The water in air at sea level, grams per kilogram of dry air. */
export function waterGKg(tC: number, humidityPct: number): number {
  return 1000 * mixingRatio((humidityPct / 100) * saturationPa(tC), SEA_PA);
}

const tauS = (g: Glass) => g.capacity / (g.convection + g.radiation);

function glassOf(thing: Thing, roomC: number, humidityPct: number): Glass {
  const [height, thickness, faces] = THINGS[thing];
  return {
    room_c: roomC,
    air_g_kg: waterGKg(roomC, humidityPct),
    convection: convectionWM2K(height),
    radiation: radiationWM2K(),
    capacity: (GLASS_J_M3K * thickness) / faces,
  };
}

/** The wet glass at `tC`: its warming, K/s, and the water that settles on it, g/(m²·s). */
function rates(g: Glass, tC: number): [number, number] {
  const settles = (g.convection / C_PD) * (g.air_g_kg - waterGKg(tC, 100));
  const heat = (g.convection + g.radiation) * (g.room_c - tC) + (L_V * settles) / 1000;
  return [heat / g.capacity, settles];
}

/** The wet glass's temperature and film `h` seconds on: a classical Runge–Kutta step. */
function step(g: Glass, tC: number, film: number, h: number): [number, number] {
  const [k1, j1] = rates(g, tC);
  const [k2, j2] = rates(g, tC + (h / 2) * k1);
  const [k3, j3] = rates(g, tC + (h / 2) * k2);
  const [k4, j4] = rates(g, tC + h * k3);
  return [tC + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4), film + (h / 6) * (j1 + 2 * j2 + 2 * j3 + j4)];
}

/** The room's dew point, °C; in saturated air the room's own temperature. */
const roomDewC = (roomC: number, humidityPct: number) =>
  Math.min(roomC, dewPointC((humidityPct / 100) * saturationPa(roomC)));

/** The glass from the start until the fog is gone, or as long as it is followed. */
function follow(thing: Thing, roomC: number, humidityPct: number, surfaceC: number): Run {
  const g = glassOf(thing, roomC, humidityPct);
  const dew = roomDewC(roomC, humidityPct);
  const h = STEP_S[thing];
  const longest = LONGEST_S[thing];
  const shown = SHOWN_TAUS * tauS(g);
  const base = { glass: g, step_s: h };
  if (surfaceC >= dew) {
    return { ...base, wet: [], peak_s: null, peak_g_m2: 0, clear_s: null, dry_from: [0, surfaceC], end_s: shown };
  }
  const wet: (readonly [number, number])[] = [[surfaceC, 0]];
  let peakS: number | null = null;
  let peak = 0;
  while ((wet.length - 1) * h < longest) {
    const [tC, film] = wet[wet.length - 1];
    const after = step(g, tC, film, h);
    const at = (wet.length - 1) * h;
    // In saturated air the glass nears the dew point for ever: rounding alone would carry it past.
    if (peakS === null && humidityPct < 100 && after[0] >= dew) {
      const part = (h * (dew - tC)) / (after[0] - tC);
      peakS = at + part;
      peak = step(g, tC, film, part)[1];
    }
    if (after[1] <= 0) {
      const part = (h * film) / (film - after[1]);
      const clear = at + part;
      const dryC = step(g, tC, film, part)[0];
      const end = Math.min(longest, Math.max(shown, SHOWN_LIVES * clear));
      return { ...base, wet, peak_s: peakS, peak_g_m2: peak, clear_s: clear, dry_from: [clear, dryC], end_s: end };
    }
    wet.push(after);
  }
  const [lastC, lastFilm] = wet[wet.length - 1];
  const most = Math.max(peak, lastFilm);
  return { ...base, wet, peak_s: peakS, peak_g_m2: most, clear_s: null, dry_from: [longest, lastC], end_s: longest };
}

interface Kept {
  key: string;
  run: Run;
  course: FogmirrorFigures["course"];
}
let kept: Kept[] = [];

/** The run of these settings, the last few kept: the clock alone does not change it. */
function runOf(s: Setup): Kept {
  const key = [s.thing, s.room_c, s.humidity_pct, s.surface_c].join("|");
  const held = kept.find((k) => k.key === key);
  if (held) return held;
  const run = follow(s.thing, s.room_c, s.humidity_pct, s.surface_c);
  const course = Array.from({ length: COURSE_POINTS + 1 }, (_, i): [number, number, number] => {
    const t = (run.end_s * i) / COURSE_POINTS;
    return [t, ...at(run, t)];
  });
  const fresh = { key, run, course };
  kept = [fresh, ...kept].slice(0, KEPT);
  return fresh;
}

/** The glass's temperature, °C, and its film, g/m², at this moment. */
function at(r: Run, seconds: number): [number, number] {
  const [since, dryC] = r.dry_from;
  if (seconds >= since) {
    const tC = r.glass.room_c + (dryC - r.glass.room_c) * Math.exp(-(seconds - since) / tauS(r.glass));
    return [tC, r.wet.length > 0 && r.clear_s === null ? r.wet[r.wet.length - 1][1] : 0];
  }
  const i = Math.min(Math.floor(seconds / r.step_s), r.wet.length - 1);
  const [tC, film] = r.wet[i];
  return step(r.glass, tC, film, seconds - i * r.step_s);
}

function stageOf(r: Run, seconds: number): Stage {
  if (r.wet.length === 0) return "clear";
  if (r.clear_s !== null && seconds >= r.clear_s) return "dry";
  return r.peak_s === null || seconds < r.peak_s ? "fogging" : "drying";
}

function airingOf(aired: number, humidity: number): Airing {
  if (aired > 100) return "drips";
  if (Math.abs(aired - humidity) < SAME_PCT) return "same";
  return aired < humidity ? "dries" : "wets";
}

/** The dew point, the glass at this moment of its run (its end at most), and what airing would do. */
export function figures(s: Setup): FogmirrorFigures {
  check(s);
  const vapour = (s.humidity_pct / 100) * saturationPa(s.room_c);
  const { run: r, course } = runOf(s);
  const now = Math.min(s.seconds, r.end_s);
  const [glassC, film] = at(r, now);
  const aired = (s.outside_pct * saturationPa(s.outside_c)) / saturationPa(s.room_c);
  return {
    dew_c: roomDewC(s.room_c, s.humidity_pct),
    water_g_kg: waterGKg(s.room_c, s.humidity_pct),
    glass_c: glassC,
    at_glass_pct: (100 * vapour) / saturationPa(glassC),
    film_g_m2: film,
    stage: stageOf(r, now),
    peak_s: r.peak_s,
    peak_g_m2: r.peak_g_m2,
    clear_s: r.clear_s,
    end_s: r.end_s,
    course,
    outside_g_kg: waterGKg(s.outside_c, s.outside_pct),
    aired_pct: aired,
    airing: airingOf(aired, s.humidity_pct),
  };
}
