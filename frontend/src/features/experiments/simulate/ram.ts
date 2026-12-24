/**
 * The pump without a motor, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hydraulic_ram.py` — the wave's speed
 * in the steel drive pipe, Joukowsky's rise and the highest tank it reaches,
 * the water's top speed, the waves' steps while it is lifted, the rise of the
 * column in closed form, a beat, the ram at any moment from its start, and the
 * page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the ram beats frame by frame, slowed down if the reader likes, and
 * the reader moves the sliders while it does. Closed forms, no time loop. Not
 * ported: nothing; the page's ram comes with the defaults. A change to the
 * model is made in Python first.
 */

import { G } from "./constants";

export const WATER_KG_M3 = 1000.0;
export const BULK_PA = 2.02e9;
export const STEEL_PA = 2.1e11;
export const WALL_M = 0.0035;
export const FRICTION = 0.04;
export const SUPPLY_M = [0.2, 10.0] as const;
export const DELIVERY_M = [1.0, 500.0] as const;
export const LENGTH_M = [1.0, 100.0] as const;
export const DIAMETER_M = [0.01, 0.2] as const;
export const CLOSING_M_S = [0.1, 4.0] as const;
export const RISE_ABOVE_M = 0.5;
export const OPEN = "open";
export const LIFT = "lift";
export const SHUT = "shut";
export const RUN = "run";

/** What the ram is doing: the engine's `OPEN`, `LIFT`, `SHUT`, `RUN`. */
export type Phase = typeof OPEN | typeof LIFT | typeof SHUT | typeof RUN;

/** The engine's `Ram`: the source and the tank above the waste valve, the drive pipe, the valve's speed. */
export interface Ram {
  supply_m: number;
  delivery_m: number;
  length_m: number;
  diameter_m: number;
  closing_m_s: number;
}

/** The engine's `Rise`: the column's speed, m/s, and how far it moved, m. */
export interface Rise {
  speed_m_s: number;
  moved_m: number;
}

/** The engine's `Beat`. */
export interface Beat {
  rise_s: number;
  lift_s: number;
  shut_s: number;
  lifted_m3: number;
  wasted_m3: number;
  next_m_s: number;
}

/** The engine's `Moment`. */
export interface Moment {
  phase: Phase;
  speed_m_s: number;
  head_m: number;
  beats: number;
  lifted_m3: number;
  wasted_m3: number;
}

/** The engine's `RamFigures`. */
export interface RamFigures {
  wave_m_s: number;
  round_trip_s: number;
  hammer_m: number;
  ceiling_m: number;
  top_m_s: number;
  beats: boolean;
  surges: number;
  rest_m_s: number;
  shut: boolean;
  rise_s: number | null;
  lift_s: number;
  shut_s: number;
  period_s: number | null;
  per_minute: number | null;
  first_rise_s: number | null;
  lifted_l: number;
  wasted_l: number | null;
  lifted_l_day: number;
  drawn_l_min: number;
  share: number;
  efficiency: number;
}

const within = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Ram.__post_init__`: the same bounds, the same refusals. */
function checkRam(ram: Ram): void {
  if (!within(ram.supply_m, SUPPLY_M)) throw new Error("the source stands 0.2 to 10 m above the waste valve");
  if (!within(ram.delivery_m, DELIVERY_M)) throw new Error("the tank stands 1 to 500 m above the waste valve");
  if (!(ram.delivery_m >= ram.supply_m + RISE_ABOVE_M)) {
    throw new Error("the tank stands at least half a metre above the source");
  }
  if (!within(ram.length_m, LENGTH_M)) throw new Error("the drive pipe is 1 to 100 m long");
  if (!within(ram.diameter_m, DIAMETER_M)) throw new Error("the drive pipe is 1 to 20 cm wide");
  if (!within(ram.closing_m_s, CLOSING_M_S)) throw new Error("the waste valve shuts at 0.1 to 4 m/s");
}

/** `A = π·D²/4`. */
export function areaM2(ram: Ram): number {
  return (Math.PI * ram.diameter_m ** 2) / 4;
}

/** `c = 1/√(ρ/K + D·ρ/(e·E))` (Verspuy and Tijsseling's eq. 3). */
function waveMS(ram: Ram): number {
  return 1 / Math.sqrt(WATER_KG_M3 / BULK_PA + (ram.diameter_m * WATER_KG_M3) / (WALL_M * STEEL_PA));
}

/** `2L/c`. */
function roundTripS(ram: Ram): number {
  return (2 * ram.length_m) / waveMS(ram);
}

/** `c·V_c/g`. */
function hammerM(ram: Ram): number {
  return (waveMS(ram) * ram.closing_m_s) / G;
}

/** `ΔV₂ = (g/c)·(H_d − H_s)` (eq. 7b). */
function stepMS(ram: Ram): number {
  return (G * (ram.delivery_m - ram.supply_m)) / waveMS(ram);
}

/** `V_∞ = √(2·g·H_s·D/(f·L))`. */
function topMS(ram: Ram): number {
  return Math.sqrt((2 * G * ram.supply_m * ram.diameter_m) / (FRICTION * ram.length_m));
}

/** Whether the waste valve shuts at all. */
function beats(ram: Ram): boolean {
  return ram.closing_m_s / topMS(ram) < 1;
}

/** `k`: the waves that lift. */
function surges(ram: Ram): number {
  const dv = stepMS(ram);
  let k = 0;
  while (ram.closing_m_s - (2 * k + 1) * dv > 0) k += 1;
  return k;
}

/** `u = V_c − 2k·ΔV₂`. */
function restMS(ram: Ram): number {
  return ram.closing_m_s - 2 * surges(ram) * stepMS(ram);
}

/** `ln cosh y` without overflow. */
function lnCosh(y: number): number {
  const a = Math.abs(y);
  return a + Math.log1p(Math.exp(-2 * a)) - Math.log(2);
}

function checkStart(ram: Ram, startMS: number): void {
  if (!(Number.isFinite(startMS) && -ram.closing_m_s <= startMS && startMS <= 0)) {
    throw new Error("the column starts from rest or a back flow no faster than the valve's speed");
  }
}

/** `L·dV/dt = g·H_s − f·L·V·|V|/(2·D)` from `startMS`, `tS` seconds on. */
export function rise(ram: Ram, startMS: number, tS: number): Rise {
  checkStart(ram, startMS);
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("a moment is naught or more seconds on");
  const top = topMS(ram);
  const scale = (top * ram.length_m) / (G * ram.supply_m);
  const phi = Math.atan(startMS / top);
  const backS = -scale * phi;
  if (tS <= backS) {
    const angle = phi + tS / scale;
    return {
      speed_m_s: top * Math.tan(angle),
      moved_m: top * scale * (Math.log(Math.cos(phi)) - Math.log(Math.cos(angle))),
    };
  }
  const backM = top * scale * Math.log(Math.cos(phi));
  const y = (tS - backS) / scale;
  return { speed_m_s: top * Math.tanh(y), moved_m: backM + top * scale * lnCosh(y) };
}

/** The seconds from `startMS` to `V_c`. */
function riseS(ram: Ram, startMS: number): number {
  if (!beats(ram)) throw new Error("the waste valve never shuts: it is set at or above the water's top speed");
  checkStart(ram, startMS);
  const top = topMS(ram);
  const scale = (top * ram.length_m) / (G * ram.supply_m);
  return -scale * Math.atan(startMS / top) + scale * Math.atanh(ram.closing_m_s / top);
}

/** The beat that starts from `startMS`. */
export function beat(ram: Ram, startMS: number): Beat {
  const up = riseS(ram, startMS);
  const trip = roundTripS(ram);
  const dv = stepMS(ram);
  const k = surges(ram);
  const u = restMS(ram);
  const lifted = areaM2(ram) * trip * (k * ram.closing_m_s - k * k * dv);
  return {
    rise_s: up,
    lift_s: k * trip,
    shut_s: u > 0 ? trip : 0.0,
    lifted_m3: lifted,
    wasted_m3: areaM2(ram) * rise(ram, startMS, up).moved_m,
    next_m_s: -Math.abs(u),
  };
}

/** The ram `s` seconds into `one`; its volumes the beat's so far, its beats naught. */
function withinBeat(ram: Ram, one: Beat, startMS: number, s: number): Moment {
  if (s < one.rise_s) {
    const now = rise(ram, startMS, s);
    return {
      phase: OPEN,
      speed_m_s: now.speed_m_s,
      head_m: 0.0,
      beats: 0,
      lifted_m3: 0.0,
      wasted_m3: areaM2(ram) * now.moved_m,
    };
  }
  const trip = roundTripS(ram);
  const dv = stepMS(ram);
  const into = s - one.rise_s;
  if (into < one.lift_s) {
    const j = Math.min(Math.floor(into / trip), surges(ram) - 1);
    const speed = ram.closing_m_s - (2 * j + 1) * dv;
    const done = trip * (j * ram.closing_m_s - j * j * dv) + (into - j * trip) * speed;
    return {
      phase: LIFT,
      speed_m_s: speed,
      head_m: ram.delivery_m,
      beats: 0,
      lifted_m3: areaM2(ram) * done,
      wasted_m3: one.wasted_m3,
    };
  }
  const head = ram.supply_m + (waveMS(ram) * restMS(ram)) / G;
  return { phase: SHUT, speed_m_s: 0.0, head_m: head, beats: 0, lifted_m3: one.lifted_m3, wasted_m3: one.wasted_m3 };
}

/** The ram `tS` seconds after its start from rest. */
export function moment(ram: Ram, tS: number): Moment {
  checkRam(ram);
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("a moment is naught or more seconds on");
  if (!beats(ram)) {
    const now = rise(ram, 0.0, tS);
    return {
      phase: RUN,
      speed_m_s: now.speed_m_s,
      head_m: 0.0,
      beats: 0,
      lifted_m3: 0.0,
      wasted_m3: areaM2(ram) * now.moved_m,
    };
  }
  const first = beat(ram, 0.0);
  const firstS = first.rise_s + first.lift_s + first.shut_s;
  if (tS < firstS) {
    const now = withinBeat(ram, first, 0.0, tS);
    return { ...now, beats: tS >= first.rise_s ? 1 : 0 };
  }
  const later = beat(ram, first.next_m_s);
  const period = later.rise_s + later.lift_s + later.shut_s;
  const done = Math.floor((tS - firstS) / period);
  const now = withinBeat(ram, later, first.next_m_s, tS - firstS - done * period);
  return {
    phase: now.phase,
    speed_m_s: now.speed_m_s,
    head_m: now.head_m,
    beats: 1 + done + (now.phase !== OPEN ? 1 : 0),
    lifted_m3: first.lifted_m3 + done * later.lifted_m3 + now.lifted_m3,
    wasted_m3: first.wasted_m3 + done * later.wasted_m3 + now.wasted_m3,
  };
}

/** The page's numbers for `ram`, its steady beat. */
export function figures(ram: Ram): RamFigures {
  checkRam(ram);
  const k = surges(ram);
  const u = restMS(ram);
  const common = {
    wave_m_s: waveMS(ram),
    round_trip_s: roundTripS(ram),
    hammer_m: hammerM(ram),
    ceiling_m: ram.supply_m + hammerM(ram),
    top_m_s: topMS(ram),
    surges: k,
    rest_m_s: u,
    shut: u > 0,
  };
  if (!beats(ram)) {
    return {
      ...common,
      beats: false,
      rise_s: null,
      lift_s: 0.0,
      shut_s: 0.0,
      period_s: null,
      per_minute: null,
      first_rise_s: null,
      lifted_l: 0.0,
      wasted_l: null,
      lifted_l_day: 0.0,
      drawn_l_min: areaM2(ram) * topMS(ram) * 60_000,
      share: 0.0,
      efficiency: 0.0,
    };
  }
  const steady = beat(ram, beat(ram, 0.0).next_m_s);
  const period = steady.rise_s + steady.lift_s + steady.shut_s;
  const lifted = steady.lifted_m3;
  const wasted = steady.wasted_m3;
  const useful = lifted * (ram.delivery_m - ram.supply_m);
  return {
    ...common,
    beats: true,
    rise_s: steady.rise_s,
    lift_s: steady.lift_s,
    shut_s: steady.shut_s,
    period_s: period,
    per_minute: 60 / period,
    first_rise_s: riseS(ram, 0.0),
    lifted_l: lifted * 1000,
    wasted_l: wasted * 1000,
    lifted_l_day: (lifted * 1000 * 86_400) / period,
    drawn_l_min: ((lifted + wasted) * 60_000) / period,
    share: lifted / (lifted + wasted),
    efficiency: lifted > 0 && wasted > 0 ? useful / (wasted * ram.supply_m) : 0.0,
  };
}
