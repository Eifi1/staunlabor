/**
 * The winter on a low flame, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/hibernation.py` — a
 * marmot's loss of heat to its burrow, in torpor, warming up and awake, in grams of fat — held to it by `simulate.test.ts`.
 *
 * Why here: every slider changes the winter at once, and it runs at 60 frames a second. Closed forms, no time loop. The page's
 * start comes with the defaults. A change to the model is made in Python first.
 */

export const CONDUCTANCE = 7.65;
export const TORPID = 13.6;
export const BASAL = 190;
export const COLD_C = 5;
export const HOLD_C = COLD_C + TORPID / CONDUCTANCE;
export const AWAKE_C = 34;
export const WARMING_C_H = 8.1;
export const OXYGEN_ML_G = 2000;
export const FAT_KJ_G = 37;
export const HEAT_KJ_KG = 3.5;
export const TAU_H = (HEAT_KJ_KG * OXYGEN_ML_G) / (CONDUCTANCE * FAT_KJ_G);
export const MASS_G = 4466;
export const WINTER_D = 200;
export const BURROW_C: readonly [number, number] = [0, 15];
export const TORPOR_D: readonly [number, number] = [3, 30];
export const AWAKE_H: readonly [number, number] = [1, 120];
export const FAT_G: readonly [number, number] = [300, 2000];

/** The engine's `Den`: the burrow, °C, the days in torpor, the hours awake, the fat, g, and whether the marmot hibernates. */
export interface Den {
  burrow_c: number;
  torpor_d: number;
  awake_h: number;
  fat_g: number;
  hibernates: boolean;
}

export type WinterKey = "quiet" | "cold" | "restless" | "awake";
const QUIET: Den = { burrow_c: 5, torpor_d: 11, awake_h: 27.8, fat_g: 1551, hibernates: true };
export const WINTERS: Record<WinterKey, Den> = {
  quiet: QUIET,
  cold: { ...QUIET, burrow_c: 0 },
  restless: { ...QUIET, torpor_d: 8, awake_h: 110 },
  awake: { ...QUIET, hibernates: false },
};

/** The engine's `Den.__post_init__`: the same bounds, the same refusals. */
function checkDen(den: Den): void {
  const bounds: [number, readonly [number, number], string][] = [
    [den.burrow_c, BURROW_C, "the burrow is 0 to 15 °C"],
    [den.torpor_d, TORPOR_D, "the torpor lasts 3 to 30 days"],
    [den.awake_h, AWAKE_H, "the marmot is awake 1 to 120 hours"],
    [den.fat_g, FAT_G, "the fat is 300 to 2000 g"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(message);
  }
}

/** What a warm marmot burns, ml O2 per kg and hour. */
const awakeMl = (burrowC: number) => Math.max(BASAL, CONDUCTANCE * (AWAKE_C - burrowC));

/** The hours after which a cooling body reaches the temperature it is held at; never in a burrow of 5 °C or more. */
function holdH(burrowC: number): number {
  if (burrowC >= COLD_C) return Infinity;
  const rest = burrowC + TORPID / CONDUCTANCE;
  return TAU_H * Math.log((AWAKE_C - rest) / (HOLD_C - rest));
}

/** The body's temperature, °C, so many hours into the torpor, and the fat burnt since its beginning, g per kg. */
function torpid(burrowC: number, hours: number): [number, number] {
  const held = holdH(burrowC);
  if (hours >= held) {
    const burnt = TORPID * held + CONDUCTANCE * (HOLD_C - burrowC) * (hours - held);
    return [HOLD_C, burnt / OXYGEN_ML_G];
  }
  const rest = burrowC + TORPID / CONDUCTANCE;
  return [rest + (AWAKE_C - rest) * Math.exp(-hours / TAU_H), (TORPID * hours) / OXYGEN_ML_G];
}

/** The fat burnt in so many hours of warming up from `startC`, g per kg: the heat stored and the heat lost meanwhile. */
function warming(burrowC: number, startC: number, hours: number): number {
  const gained = WARMING_C_H * hours;
  return (HEAT_KJ_KG * gained) / FAT_KJ_G + (CONDUCTANCE * (startC - burrowC + gained / 2) * hours) / OXYGEN_ML_G;
}

type Phase = "torpid" | "warming" | "awake";

/** The engine's `Moment`. */
export interface Moment {
  body_c: number;
  burnt_g: number;
  phase: Phase;
}

/** The body's temperature, the fat burnt, g per kg of the marmot at each time, and the phase, so many hours into the winter. */
function reached(den: Den, hours: number): [number, number, Phase] {
  const awake = awakeMl(den.burrow_c) / OXYGEN_ML_G;
  if (!den.hibernates) return [AWAKE_C, awake * hours, "awake"];
  const asleepH = 24 * den.torpor_d;
  const [coldest, asleep] = torpid(den.burrow_c, asleepH);
  const warmH = (AWAKE_C - coldest) / WARMING_C_H;
  const warm = warming(den.burrow_c, coldest, warmH);
  const cycleH = asleepH + warmH + den.awake_h;
  const cycles = Math.floor(hours / cycleH);
  const before = cycles * (asleep + warm + awake * den.awake_h);
  let rest = hours - cycles * cycleH;
  if (rest <= asleepH) {
    const [body, burnt] = torpid(den.burrow_c, rest);
    return [body, before + burnt, "torpid"];
  }
  rest -= asleepH;
  if (rest <= warmH) {
    return [coldest + WARMING_C_H * rest, before + asleep + warming(den.burrow_c, coldest, rest), "warming"];
  }
  return [AWAKE_C, before + asleep + warm + awake * (rest - warmH), "awake"];
}

/** The marmot on a day of its winter, as long as it has fat: nobody asks afterwards. */
export function moment(den: Den, day: number): Moment {
  checkDen(den);
  if (!(Number.isFinite(day) && day >= 0)) throw new Error("the day is naught or more");
  const [body, burnt, phase] = reached(den, 24 * day);
  return { body_c: body, burnt_g: MASS_G * -Math.expm1(-burnt / 1000), phase };
}

/** The day on which the fat is gone: halved in on, for what is burnt never falls. */
function lastsD(den: Den): number {
  const need = -1000 * Math.log1p(-den.fat_g / MASS_G);
  let low = 0;
  let high = 1;
  while (reached(den, 24 * high)[1] < need) high *= 2;
  for (let i = 0; i < 50; i++) {
    const middle = (low + high) / 2;
    if (reached(den, 24 * middle)[1] < need) low = middle;
    else high = middle;
  }
  return high;
}

/** The engine's `WinterFigures`. */
export interface WinterFigures {
  coldest_c: number;
  cycle_d: number;
  awake_g_d: number;
  torpid_g_d: number;
  waking_g: number;
  waking_days: number;
  waking_share: number;
  saving: number;
  unbroken_g: number;
  burnt_g: number;
  lasts_d: number;
  verdict: "spring" | "short";
}

/** The page's numbers for one winter. For a marmot that stays awake, those of the torpor are what it forgoes. */
export function figures(den: Den): WinterFigures {
  checkDen(den);
  const asleepH = 24 * den.torpor_d;
  const [coldest, asleep] = torpid(den.burrow_c, asleepH);
  const warmH = (AWAKE_C - coldest) / WARMING_C_H;
  const awake = awakeMl(den.burrow_c) / OXYGEN_ML_G;
  const waking = warming(den.burrow_c, coldest, warmH) + awake * den.awake_h;
  const cycleH = asleepH + warmH + den.awake_h;
  const deep = Math.max(TORPID, CONDUCTANCE * (HOLD_C - den.burrow_c)) / OXYGEN_ML_G;
  const lasts = lastsD(den);
  const kg = MASS_G / 1000;
  return {
    coldest_c: coldest,
    cycle_d: cycleH / 24,
    awake_g_d: 24 * kg * awake,
    torpid_g_d: 24 * kg * deep,
    waking_g: kg * waking,
    waking_days: waking / (24 * deep),
    waking_share: waking / (waking + asleep),
    saving: 1 - (waking + asleep) / (awake * cycleH),
    unbroken_g: MASS_G * -Math.expm1((-24 * WINTER_D * deep) / 1000),
    burnt_g: moment(den, WINTER_D).burnt_g,
    lasts_d: lasts,
    verdict: lasts >= WINTER_D ? "spring" : "short",
  };
}
