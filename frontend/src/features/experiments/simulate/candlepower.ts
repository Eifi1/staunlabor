/**
 * A person on a light bulb's power, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/human_power.py`,
 * held to it by `simulate.test.ts`.
 *
 * Why here: the day runs through under the reader's hand. No time loop: every stretch of the day has one power.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const DAY_S = 86_400.0;
const KCAL_J = 4184.0;
type Ages = Readonly<Record<number, readonly [number, number]>>;
const BASAL: Readonly<Record<string, Ages>> = {
  male: { 18: [0.063, 2.896], 30: [0.048, 3.653], 60: [0.049, 2.459] },
  female: { 18: [0.062, 2.036], 30: [0.034, 3.538], 60: [0.038, 2.755] },
};
const RATIO: Readonly<Record<string, Readonly<Record<Activity, number>>>> = {
  male: { sleep: 1.0, still: 1.2, desk: 1.5, house: 2.8, walk: 3.2, run: 6.34 },
  female: { sleep: 1.0, still: 1.2, desk: 1.5, house: 2.8, walk: 3.2, run: 6.55 },
};
const UP_H = 7.0;
const EVENING_H = 21.0;
const BED_H = 23.0;
export const BULB_W = 100.0;
const BREAD_KJ_G = 11.1;
const HEATER_W = 2000.0;

type Ends = readonly [number, number];
export const MASS_KG: Ends = [40.0, 120.0];
export const HOUR: Ends = [0.0, 24.0];
export const HOUSE_H: Ends = [0.0, 7.0];
export const WALK_H: Ends = [0.0, 4.0];
export const RUN_H: Ends = [0.0, 3.0];
export const PEOPLE: Ends = [1, 400];

export type Activity = "sleep" | "still" | "desk" | "house" | "walk" | "run";

/** The engine's `Setup`: sex, from which age, mass, kg; the time of day, h; hours in the house, walking, running; people in the hall. */
export interface Setup {
  sex: string;
  age_from: number;
  mass_kg: number;
  hour: number;
  house_h: number;
  walk_h: number;
  run_h: number;
  people: number;
}

/** The engine's `Block`: a stretch of the day, h, and its power, W. */
export interface Block {
  what: Activity;
  from_h: number;
  to_h: number;
  watts: number;
}

/** The engine's `CandlepowerFigures`. */
export interface CandlepowerFigures {
  basal_mj: number;
  rest_w: number;
  now: Activity;
  now_w: number;
  bulbs: number;
  so_far_mj: number;
  day_mj: number;
  day_kcal: number;
  mean_w: number;
  bread_g: number;
  hall_kw: number;
  heaters: number;
}

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  if (!BASAL[s.sex]?.[s.age_from]) throw new Error("there are equations for male and female, from 18, 30 and 60 years");
  const rows: [string, number, Ends][] = [
    ["the mass, kg,", s.mass_kg, MASS_KG],
    ["the time of day, h,", s.hour, HOUR],
    ["the household work, h,", s.house_h, HOUSE_H],
    ["the walking, h,", s.walk_h, WALK_H],
    ["the running, h,", s.run_h, RUN_H],
    ["the people", s.people, PEOPLE],
  ];
  for (const [name, value, [least, most]] of rows)
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
  if (s.people % 1 !== 0) throw new Error("people are whole numbers");
}

function basalMj(s: Setup): number {
  const [slope, base] = BASAL[s.sex][s.age_from];
  return slope * s.mass_kg + base;
}

export function blocks(s: Setup): Block[] {
  check(s);
  const restW = (basalMj(s) * 1e6) / DAY_S;
  const half = (EVENING_H - UP_H - s.house_h - s.walk_h - s.run_h) / 2;
  const walkAt = UP_H + half;
  const runAt = walkAt + s.walk_h;
  const deskAt = runAt + s.run_h;
  const houseAt = EVENING_H - s.house_h;
  const plan: [Activity, number, number][] = [
    ["sleep", 0.0, UP_H],
    ["desk", UP_H, walkAt],
    ["walk", walkAt, runAt],
    ["run", runAt, deskAt],
    ["desk", deskAt, houseAt],
    ["house", houseAt, EVENING_H],
    ["still", EVENING_H, BED_H],
    ["sleep", BED_H, HOUR[1]],
  ];
  // A stretch of naught hours, or of naught but for rounding, is none.
  return plan
    .filter(([, a, b]) => b - a > 1e-9)
    .map(([what, a, b]) => ({ what, from_h: a, to_h: b, watts: restW * RATIO[s.sex][what] }));
}

export function figures(s: Setup): CandlepowerFigures {
  const day = blocks(s);
  const now = day.find((b) => s.hour < b.to_h) ?? day[day.length - 1];
  const toMj = 3600 / 1e6;
  const soFar = day.filter((b) => b.from_h < s.hour);
  const dayMj = day.reduce((sum, b) => sum + b.watts * (b.to_h - b.from_h), 0) * toMj;
  const basal = basalMj(s);
  const restW = (basal * 1e6) / DAY_S;
  const hallW = s.people * restW * RATIO[s.sex].still;
  return {
    basal_mj: basal,
    rest_w: restW,
    now: now.what,
    now_w: now.watts,
    bulbs: now.watts / BULB_W,
    so_far_mj: soFar.reduce((sum, b) => sum + b.watts * (Math.min(s.hour, b.to_h) - b.from_h), 0) * toMj,
    day_mj: dayMj,
    day_kcal: (dayMj * 1e6) / KCAL_J,
    mean_w: (dayMj * 1e6) / DAY_S,
    bread_g: (dayMj * 1000) / BREAD_KJ_G,
    hall_kw: hallW / 1000,
    heaters: hallW / HEATER_W,
  };
}
