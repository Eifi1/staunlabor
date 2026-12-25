/**
 * The boat that weighs nothing, in the browser: a port of `backend/staunlabor/domain/experiments/boat_lift.py` (what a
 * trough weighs with its boat, what a heavier trough gives over the half-turn, and what is left for the motors), held
 * to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the troughs, the figures and the curve follow at once. Closed forms, no
 * time loop. A change to the model is made in Python first.
 */

const WATER_KG_M3 = 1000.0;
const G0 = 9.80665;
export const EMPTY_T = 50.0;
export const DEPTH_M = 1.25;
export const DRIVE_KW = 22.5;
const HALF_TURN_KWH = 1.5;
export const HALF_TURN_S = (HALF_TURN_KWH * 3600) / DRIVE_KW;
const BOAT_M2 = 80.0;
export const BOATS_T: readonly [number, number] = [0.0, 60.0];
export const EXTRAS_CM: readonly [number, number] = [-35.0, 35.0];
export const AREAS_M2: readonly [number, number] = [150.0, 450.0];
export const HEIGHTS_M: readonly [number, number] = [10.0, 75.0];
const J_PER_KWH = 3.6e6;

/** How a boat gets in: through the open gates, or from a crane with the gates shut. */
export type Gates = "open" | "shut";

/** The engine's `Lift`: the boats in the rising and the sinking trough, the gates, the extra water, a trough's water
 *  surface and the rise. */
export interface Lift {
  rising_t: number;
  sinking_t: number;
  gates: Gates;
  extra_cm: number;
  area_m2: number;
  height_m: number;
}

/** The engine's `Trough`: its boat, its water, all it weighs, how deep the water stands and the boat sits. */
export interface Trough {
  boat_t: number;
  water_t: number;
  load_t: number;
  level_m: number;
  draught_m: number;
}

/** The engine's `LiftFigures`. */
export interface LiftFigures {
  rising: Trough;
  sinking: Trough;
  excess_t: number;
  given_kwh: number;
  motor_kwh: number;
  mean_kw: number;
  middle_kw: number;
  lone_kwh: number;
  boat_kwh: number;
  free_cm: number;
}

const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;

/** Refuses what the engine's `Lift` refuses. */
function check(lift: Lift): void {
  if (!within(lift.rising_t, BOATS_T) || !within(lift.sinking_t, BOATS_T)) throw new Error("a boat weighs 0 to 60 t");
  if (lift.gates !== "open" && lift.gates !== "shut") throw new Error("the gates are open or shut");
  if (!within(lift.extra_cm, EXTRAS_CM)) throw new Error("the levels differ by at most 35 cm");
  if (!within(lift.area_m2, AREAS_M2)) throw new Error("a trough's water covers 150 to 450 m²");
  if (!within(lift.height_m, HEIGHTS_M)) throw new Error("the lift rises 10 to 75 m");
}

const raiseKwh = (massT: number, heightM: number) => (massT * 1000 * G0 * heightM) / J_PER_KWH;

/** One of the two troughs as it rides: its boat, its water and what it weighs. */
function troughOf(lift: Lift, sinking: boolean): Trough {
  const boat = sinking ? lift.sinking_t : lift.rising_t;
  const depth = DEPTH_M + (sinking ? lift.extra_cm / 100 : 0);
  const perM = (WATER_KG_M3 * lift.area_m2) / 1000;
  const open = lift.gates === "open";
  const water = perM * depth - (open ? boat : 0);
  return {
    boat_t: boat,
    water_t: water,
    load_t: EMPTY_T + water + boat,
    level_m: open ? depth : depth + boat / perM,
    draught_m: (boat * 1000) / (WATER_KG_M3 * BOAT_M2),
  };
}

const givenKwh = (lift: Lift) => raiseKwh(troughOf(lift, true).load_t - troughOf(lift, false).load_t, lift.height_m);

/** The motors' power that share of the half-turn in, kW; under naught they brake. */
export function powerKw(lift: Lift, share: number): number {
  check(lift);
  if (!within(share, [0, 1])) throw new Error("a share of the half-turn is 0 to 1");
  const mean = (givenKwh(lift) * 3600) / HALF_TURN_S;
  return DRIVE_KW - ((mean * Math.PI) / 2) * Math.sin(Math.PI * share);
}

/** What the page shows of this lift. */
export function figures(lift: Lift): LiftFigures {
  check(lift);
  const [rising, sinking] = [troughOf(lift, false), troughOf(lift, true)];
  const given = givenKwh(lift);
  const motor = HALF_TURN_KWH - given;
  const centimetreT = (WATER_KG_M3 * lift.area_m2) / 1000 / 100;
  return {
    rising,
    sinking,
    excess_t: sinking.load_t - rising.load_t,
    given_kwh: given,
    motor_kwh: motor,
    mean_kw: (motor * 3600) / HALF_TURN_S,
    middle_kw: powerKw(lift, 0.5),
    lone_kwh: raiseKwh(rising.load_t, lift.height_m),
    boat_kwh: raiseKwh(rising.boat_t, lift.height_m),
    free_cm: HALF_TURN_KWH / raiseKwh(centimetreT, lift.height_m),
  };
}
