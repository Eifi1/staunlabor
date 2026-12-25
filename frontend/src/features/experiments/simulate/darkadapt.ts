/**
 * Half an hour in the dark, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/dark_adaptation.py` — the opsin that fades in the dark and is made anew under a
 * lamp, the thresholds of rods and cones that follow from it, the eye at any minute of the night and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader runs the night, moves its sliders and switches the lamp on at any minute, and drawing and chart
 * follow at once. In the dark a closed form, under the lamp a step a second. A change to the model is made in Python first.
 */

export const ROD_RATE = 0.094;
export const ROD_HALF = 0.17;
const CONE_RATE = 0.5;
const CONE_HALF = 0.2;
const ROD_LIGHT = 1e7;
const CONE_HALF_TD = 20_000.0;
const CONE_LIGHT = (CONE_HALF_TD * 60 * 0.5 * (0.5 + CONE_HALF)) / (CONE_RATE * (1 + CONE_HALF) * 0.5);
const ROD_POWER = 0.9;
const ROD_WEIGHT = (10 ** (3.5 / ROD_POWER) - 1) / 0.2;
export const CONE_FLOOR = 3.7;
const CONE_TOP = 5.0;
const CONE_WEIGHT = 10 ** (CONE_TOP - CONE_FLOOR) - 1;
const BEST_CD_M2 = 1e-5;
const PUPIL_MM = 3.0;
const LAMPS = { white: 1.41, red: 1.151 / 73.081 };
export const CATS_CD_M2 = [3.0, 0.3, 0.03, 0.003, 0.0003, 0.00003] as const;
export const BLEACHED = [0.01, 1.0] as const;
export const LAMP_CD_M2 = [1.0, 10_000.0] as const;
export const LAMP_S = [1.0, 300.0] as const;
export const LAMP_MIN = [0.0, 45.0] as const;
export const NIGHT_MIN = 60.0;

export type Lamp = "white" | "red" | "none";

/** The engine's `Night`: the share bleached before, the lamp, its luminance, cd/m², its seconds and its minute. */
export interface Night {
  bleached: number;
  lamp: Lamp;
  lamp_cd_m2: number;
  lamp_s: number;
  lamp_min: number;
}

/** The engine's `Opsin`: the share still bleached. */
interface Opsin {
  rods: number;
  cones: number;
}

/** The engine's `Moment`. */
export interface Moment {
  rods: number;
  cones: number;
  lit: boolean;
  level: number;
  by_rods: boolean;
  coloured: number;
  seen: number;
}

/** The engine's `DarkadaptFigures`. */
export interface DarkadaptFigures {
  takeover_min: number;
  cats_min: number[];
  rod_td: number;
  bleached_after: number;
  back_min: number;
  white_back_min: number;
  red_back_min: number;
}

const inside = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;

/** The engine's `Night.__post_init__`: the same bounds, the same refusals. */
function checkNight(night: Night): void {
  if (!["white", "red", "none"].includes(night.lamp)) throw new Error("the lamp is white, red or none");
  const bounds: [number, readonly [number, number], string][] = [
    [night.bleached, BLEACHED, "the bleached share"],
    [night.lamp_cd_m2, LAMP_CD_M2, "the lamp's luminance, cd/m²,"],
    [night.lamp_s, LAMP_S, "the seconds of lamplight"],
    [night.lamp_min, LAMP_MIN, "the lamp's minute"],
  ];
  for (const [value, range, name] of bounds) {
    if (!inside(value, range)) throw new Error(`${name} is ${range[0]} to ${range[1]}`);
  }
}

function opsinAfter(start: number, rate: number, half: number, minutes: number): number {
  if (start <= 0) return 0;
  const x = start / half + Math.log(start / half) - ((1 + half) * rate * minutes) / half;
  let y = x < 1 ? Math.exp(x) : x;
  for (let i = 0; i < 8; i++) y *= (1 + x - Math.log(y)) / (1 + y);
  return half * y;
}

export function fallMin(start: number, end: number, rate: number, half: number): number {
  if (start <= end) return 0;
  return (start - end + half * Math.log(start / end)) / ((1 + half) * rate);
}

function lit(start: number, rate: number, half: number, strength: number, seconds: number): number {
  const slope = (o: number) => strength * (1 - o) - ((((1 + half) * rate) / 60) * o) / (o + half);
  const steps = Math.max(1, Math.ceil(seconds));
  const h = seconds / steps;
  let o = start;
  for (let i = 0; i < steps; i++) {
    const a = slope(o);
    const b = slope(o + (h * a) / 2);
    const c = slope(o + (h * b) / 2);
    o += (h * (a + 2 * b + 2 * c + slope(o + h * c))) / 6;
  }
  return o;
}

function dark(eye: Opsin, minutes: number): Opsin {
  return {
    rods: opsinAfter(eye.rods, ROD_RATE, ROD_HALF, minutes),
    cones: opsinAfter(eye.cones, CONE_RATE, CONE_HALF, minutes),
  };
}

function rodTd(night: Night): number {
  return ((night.lamp === "none" ? 0 : LAMPS[night.lamp]) * night.lamp_cd_m2 * Math.PI * PUPIL_MM ** 2) / 4;
}

function lamplight(eye: Opsin, night: Night, seconds: number): Opsin {
  if (night.lamp === "none") return dark(eye, seconds / 60);
  const coneTd = (night.lamp_cd_m2 * Math.PI * PUPIL_MM ** 2) / 4;
  return {
    rods: lit(eye.rods, ROD_RATE, ROD_HALF, rodTd(night) / ROD_LIGHT, seconds),
    cones: lit(eye.cones, CONE_RATE, CONE_HALF, coneTd / CONE_LIGHT, seconds),
  };
}

export function rodLog(opsin: number): number {
  return ROD_POWER * Math.log10(1 + ROD_WEIGHT * opsin);
}

export function coneLog(opsin: number): number {
  return CONE_FLOOR + Math.log10(1 + CONE_WEIGHT * opsin);
}

function levelLog(eye: Opsin): number {
  const rods = rodLog(eye.rods);
  return rods <= CONE_FLOOR ? rods : coneLog(eye.cones);
}

function untilMin(eye: Opsin, level: number): number {
  const rodShare = (10 ** (Math.min(level, CONE_FLOOR) / ROD_POWER) - 1) / ROD_WEIGHT;
  const rods = fallMin(eye.rods, rodShare, ROD_RATE, ROD_HALF);
  if (level <= CONE_FLOOR) return rods;
  const coneShare = (10 ** (level - CONE_FLOOR) - 1) / CONE_WEIGHT;
  return Math.min(rods, fallMin(eye.cones, coneShare, CONE_RATE, CONE_HALF));
}

export function catLog(luminance: number): number {
  return Math.log10(luminance / BEST_CD_M2);
}

export function moment(night: Night, minute: number): Moment {
  checkNight(night);
  if (!inside(minute, [0, NIGHT_MIN])) throw new Error(`the night's minute is 0 to ${NIGHT_MIN}`);
  let eye: Opsin = { rods: night.bleached, cones: night.bleached };
  const shone = night.lamp !== "none" && minute >= night.lamp_min;
  const since = 60 * (minute - night.lamp_min);
  if (!shone) {
    eye = dark(eye, minute);
  } else {
    eye = lamplight(dark(eye, night.lamp_min), night, Math.min(since, night.lamp_s));
    eye = dark(eye, Math.max(0, (since - night.lamp_s) / 60));
  }
  const level = levelLog(eye);
  const cones = coneLog(eye.cones);
  return {
    rods: eye.rods,
    cones: eye.cones,
    lit: shone && since < night.lamp_s,
    level,
    by_rods: rodLog(eye.rods) <= CONE_FLOOR,
    coloured: CATS_CD_M2.filter((c) => catLog(c) >= cones).length,
    seen: CATS_CD_M2.filter((c) => catLog(c) >= level).length,
  };
}

function afterLamp(night: Night): Opsin {
  const start = { rods: night.bleached, cones: night.bleached };
  return lamplight(dark(start, night.lamp_min), night, night.lamp_s);
}

export function figures(night: Night): DarkadaptFigures {
  checkNight(night);
  const start = { rods: night.bleached, cones: night.bleached };
  const faintest = catLog(CATS_CD_M2[CATS_CD_M2.length - 1]);
  const after = afterLamp(night);
  return {
    takeover_min: untilMin(start, CONE_FLOOR),
    cats_min: CATS_CD_M2.map((c) => untilMin(start, catLog(c))),
    rod_td: rodTd(night),
    bleached_after: after.rods,
    back_min: untilMin(after, faintest),
    white_back_min: untilMin(afterLamp({ ...night, lamp: "white" }), faintest),
    red_back_min: untilMin(afterLamp({ ...night, lamp: "red" }), faintest),
  };
}
