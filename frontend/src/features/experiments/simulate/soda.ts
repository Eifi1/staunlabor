/**
 * Why the bottle fizzes, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/henry_soda.py` — Henry's law with its
 * temperature, the shut bottle's pressure, the smallest hollow a bubble grows
 * from, the gas on its way out in closed form, the turn of the cap and the
 * page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the cap and moves the sliders, and the bottle, its
 * gauge and the chart follow at once. A change to the model is made in Python
 * first.
 */

export const R_BAR = 0.0831446261815324;
export const ZERO_C = 273.15;
export const AIR_BAR = 1.01325;
export const AIR_CO2_BAR = 0.0004;
export const MOLAR_G = 44.01;
export const HENRY = [14.0, -0.013341, -558.98, -422577.0] as const;
export const SKIN_N_M = 0.072;
export const TASTE_G_L = 1.2;

export const FULL_L = 1.0;
export const BOTTLE_L = 1.04;

export const FLUTE_G_L = [7.4, 3.0] as const;
export const FLUTE_S = 900.0;
export const FLUTE_C = 20.0;
export const MINT_MOST = 0.087;
export const MINT_READY = 0.32;
export const SURFACE_HALF_S = 14400.0;
export const SURFACE_PACE = Math.log(2) / SURFACE_HALF_S;

export const CELSIUS = [0.0, 45.0] as const;
export const GRAMS_L = [0.0, 9.0] as const;
export const LITRES = [0.1, FULL_L] as const;
export const TIME_S = [0.0, 43200.0] as const;
export const CAPS = ["new", "open", "again"] as const;

export type Cap = (typeof CAPS)[number];
export type GermKind = "scratch" | "mint" | "still";
export type Outcome = "shut" | "again" | "flat" | "still" | "bubbles" | "silent";

/** The engine's `Germ`: its hollows' size, its pace, how long a run of it lasts. */
export interface Germ {
  size_um: number | null;
  pace: number;
  span_s: number;
}

/** The engine's `Bottle`: how warm, the gas for each litre at the cap's last turn, the drink, the germs, the cap, the time. */
export interface Bottle {
  celsius: number;
  grams_l: number;
  litres: number;
  germs: GermKind;
  cap: Cap;
  time_s: number;
}

/** The engine's `SodaFigures`. */
export interface SodaFigures {
  gauge_bar: number;
  dissolved_g_l: number;
  holds_g_l: number;
  stops_g_l: number | null;
  needs_bar: number;
  neck_share: number;
  critical_um: number | null;
  gas_l: number;
  stops_s: number | null;
  outcome: Outcome;
}

const kelvin = (celsius: number) => ZERO_C + celsius;

function henry(celsius: number): number {
  const [a1, a2, a3, a4] = HENRY;
  const t = kelvin(celsius);
  return Math.exp(-(a1 + a2 * t + a3 / t + a4 / (t * t)));
}

/** Henry's law in grams: what a litre holds under so many bar of carbon dioxide. */
export function holdsGL(celsius: number, bar: number): number {
  return MOLAR_G * henry(celsius) * bar;
}

function stopsGL(celsius: number, germUm: number): number {
  return holdsGL(celsius, AIR_BAR + (2 * SKIN_N_M) / (germUm * 1e-6) / 1e5);
}

function criticalUm(celsius: number, gramsL: number): number | null {
  const push = gramsL / holdsGL(celsius, 1) - AIR_BAR;
  return push > 0 ? ((2 * SKIN_N_M) / (push * 1e5)) * 1e6 : null;
}

function flutePace(): number {
  const [start, end] = FLUTE_G_L;
  const stop = stopsGL(FLUTE_C, 5);
  return Math.log((start - stop) / (end - stop)) / FLUTE_S - SURFACE_PACE;
}

export const GERMS: Readonly<Record<GermKind, Germ>> = {
  scratch: { size_um: 5, pace: flutePace(), span_s: 3600 },
  mint: { size_um: 1.8, pace: MINT_MOST * MINT_READY, span_s: 300 },
  still: { size_um: null, pace: 0, span_s: 43200 },
};

/** The engine's `Bottle.__post_init__`: the same bounds, the same refusals. */
function checkBottle(bottle: Bottle): void {
  if (!(bottle.germs in GERMS)) throw new Error(`the germs are one of ${Object.keys(GERMS).join(", ")}`);
  if (!CAPS.includes(bottle.cap)) throw new Error(`the cap is one of ${CAPS.join(", ")}`);
  for (const [value, [low, high], what] of [
    [bottle.celsius, CELSIUS, "°C"],
    [bottle.grams_l, GRAMS_L, "grams in a litre"],
    [bottle.litres, LITRES, "litres"],
    [bottle.time_s, TIME_S, "seconds"],
  ] as const) {
    if (!(value >= low && value <= high)) throw new Error(`the bottle takes ${low} to ${high} ${what}`);
  }
  if (bottle.cap === "new" && bottle.litres !== FULL_L) throw new Error("a new bottle is full");
}

function sealedBar(bottle: Bottle): number {
  const neck = (BOTTLE_L - bottle.litres) / (bottle.litres * R_BAR * kelvin(bottle.celsius));
  return bottle.grams_l / MOLAR_G / (henry(bottle.celsius) + neck);
}

function stopsAfterS(bottle: Bottle): number | null {
  const germ = GERMS[bottle.germs];
  if (germ.size_um === null) return null;
  const stop = stopsGL(bottle.celsius, germ.size_um);
  if (bottle.grams_l <= stop) return null;
  const pace = germ.pace + SURFACE_PACE;
  const rest = (germ.pace * stop + SURFACE_PACE * holdsGL(bottle.celsius, AIR_CO2_BAR)) / pace;
  return Math.log((bottle.grams_l - rest) / (stop - rest)) / pace;
}

/** Grams in a litre of drink now: in balance under the cap, on their way out without it. */
export function dissolvedGL(bottle: Bottle): number {
  checkBottle(bottle);
  if (bottle.cap !== "open") return holdsGL(bottle.celsius, sealedBar(bottle));
  const air = holdsGL(bottle.celsius, AIR_CO2_BAR);
  const end = stopsAfterS(bottle);
  let start = bottle.grams_l;
  let since = bottle.time_s;
  if (end !== null) {
    const germ = GERMS[bottle.germs];
    const stop = stopsGL(bottle.celsius, germ.size_um ?? 1);
    const pace = germ.pace + SURFACE_PACE;
    const rest = (germ.pace * stop + SURFACE_PACE * air) / pace;
    if (bottle.time_s < end) return rest + (start - rest) * Math.exp(-pace * bottle.time_s);
    start = stop;
    since = bottle.time_s - end;
  }
  return air + (start - air) * Math.exp(-SURFACE_PACE * since);
}

/** One turn of the cap, from what the drink holds now. */
export function turned(bottle: Bottle): Bottle {
  const cap = bottle.cap === "open" ? "again" : "open";
  return { ...bottle, cap, grams_l: dissolvedGL(bottle), time_s: 0 };
}

function outcomeOf(bottle: Bottle, dissolved: number, stop: number | null): Outcome {
  if (bottle.cap !== "open") return bottle.cap === "new" ? "shut" : "again";
  if (dissolved < TASTE_G_L) return "flat";
  if (stop === null) return "still";
  return dissolved > stop ? "bubbles" : "silent";
}

/** The page's figures for a bottle and a moment. */
export function figures(bottle: Bottle): SodaFigures {
  const size = GERMS[bottle.germs]?.size_um ?? null;
  const now = dissolvedGL(bottle);
  const stop = size === null ? null : stopsGL(bottle.celsius, size);
  const shut = bottle.cap !== "open";
  const inside = shut ? sealedBar(bottle) : 0;
  const grams = bottle.litres * (shut ? bottle.grams_l : now);
  return {
    gauge_bar: bottle.cap === "new" ? inside : inside + AIR_BAR,
    dissolved_g_l: now,
    holds_g_l: holdsGL(bottle.celsius, AIR_BAR),
    stops_g_l: stop,
    needs_bar: now / holdsGL(bottle.celsius, 1),
    neck_share: shut && bottle.grams_l > 0 ? 1 - now / bottle.grams_l : 0,
    critical_um: shut ? null : criticalUm(bottle.celsius, now),
    gas_l: ((grams / MOLAR_G) * R_BAR * kelvin(bottle.celsius)) / AIR_BAR,
    stops_s: shut ? null : stopsAfterS(bottle),
    outcome: outcomeOf(bottle, now, stop),
  };
}
