/**
 * Power from the legs, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/pedal_generator.py` — the loads in
 * parallel, the generator's point at a cadence (`dc-machine.ts`), the cadence
 * a rider's power takes, the one at which the lamps see their 12 V, who keeps
 * a power up, the cup's heat, its temperature and when it boils, the food and
 * the socket, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the cadence and switches the loads, and the
 * pedals' force, the lamps and the cup follow at once; the cup's temperature is
 * stepped frame by frame by its own closed form. Not ported: the page's start
 * (`START_RIDER`), which comes with the defaults. A change to the model is made
 * in Python first.
 */

import { currentA, emfV, shaftNm, speedFor, terminalV, type DcMachine } from "./dc-machine";

export const WATER_J_KG_K = 4184.0;
export const KCAL_J = 4184.0;
export const KWH_J = 3.6e6;
export const PRICE_RP_KWH = 26.5;
export const HOUSEHOLD_KWH = 4500.0;
export const YEAR_H = 8766.0;
export const MUSCLE = 0.25;

export type Rider = "labourer" | "fit" | "cyclist";
/** The riders: their power at the pedals and how many hours they keep it up. */
export const RIDERS: Record<Rider, [number, number]> = {
  labourer: [75.0, 8.0],
  fit: [100.0, 1.0],
  cyclist: [440.0, 1.0],
};
export const FIT_MOST_W = 150.0;

export const DRIVE = 0.95;
export const GEAR = 30.0;
export const CRANK_M = 0.17;
export const MOST_RPM = 130.0;

export const GENERATOR: DcMachine = { k_v_s: 0.06, resistance_ohm: 0.15, friction_nm: 0.02 };
export const LAMP_V = 12.0;
export const BULB_W = 60.0;
export const LED_W = 9.0;
export const HEATER_OHM = 1.2;

export const ROOM_C = 20.0;
export const BOIL_C = 100.0;
export const LOSS_W_K = 0.5;
export const KETTLE_W = 2000.0;

/** The engine's `Cup`: the water in it, kg, and how warm it is poured, °C. */
export interface Cup {
  water_kg: number;
  start_c: number;
}

/** The engine's `Loads`: what is switched on at the generator's terminals. */
export interface Loads {
  heater: boolean;
  bulb: boolean;
  led: boolean;
}

export type Load = keyof Loads;

/** The engine's `PedalPoint`. */
export interface PedalPoint {
  cadence_rpm: number;
  emf_v: number;
  volts: number;
  current_a: number;
  heater_w: number;
  bulb_w: number;
  led_w: number;
  loads_w: number;
  copper_w: number;
  friction_w: number;
  drive_w: number;
  crank_w: number;
  crank_nm: number;
  pedal_n: number;
  efficiency: number;
  lamp_share: number;
}

/** The engine's `PedalFigures`. */
export interface PedalFigures {
  point: PedalPoint;
  keeps_up: Rider | "nobody";
  heat_j: number;
  tau_s: number;
  hottest_c: number | null;
  boil_s: number | null;
  food_kcal: number | null;
  heater_j: number | null;
  socket_rp: number;
  kettle_s: number;
  riders_boil_s: Record<Rider, number | null>;
  rated_rpm: number | null;
  hour_kcal: number;
  kwh_hours: number | null;
  hour_rp: number;
  household_riders: number | null;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Cup.__post_init__`. */
export function checkCup(cup: Cup): void {
  if (!(finite(cup.water_kg) && cup.water_kg >= 0.05 && cup.water_kg <= 2))
    throw new Error("the cup holds 0.05 to 2 kg of water");
  if (!(finite(cup.start_c) && cup.start_c >= 0 && cup.start_c <= BOIL_C))
    throw new Error(`the water is poured at 0 to ${BOIL_C} °C`);
}

/** Each load switched on and its resistance; a lamp's from its rating at 12 V. */
export function loadOhms(loads: Loads): Partial<Record<Load, number>> {
  const every: Record<Load, number> = { heater: HEATER_OHM, bulb: LAMP_V ** 2 / BULB_W, led: LAMP_V ** 2 / LED_W };
  const out: Partial<Record<Load, number>> = {};
  for (const name of ["heater", "bulb", "led"] as const) if (loads[name]) out[name] = every[name];
  return out;
}

/** The loads in parallel, `1/R_L = Σ 1/R_i`; `null` with none switched on. */
export function loadOhm(loads: Loads): number | null {
  const ohms = Object.values(loadOhms(loads));
  return ohms.length ? 1 / ohms.reduce((sum, r) => sum + 1 / r, 0) : null;
}

function checkCadence(rpm: number): void {
  if (!(finite(rpm) && rpm >= 0 && rpm <= MOST_RPM)) throw new Error(`the pedals turn at 0 to ${MOST_RPM} rpm`);
}

/** The pedals' angular speed: `2π·n/60`. */
export function crankRadS(rpm: number): number {
  return (rpm * 2 * Math.PI) / 60;
}

/** `F = P/(ω·L)`: the force along the pedal's circle; naught at rest. */
export function pedalForceN(crankW: number, rpm: number): number {
  if (!(finite(crankW) && crankW >= 0)) throw new Error("a rider's power is naught or more");
  checkCadence(rpm);
  return rpm === 0 ? 0 : crankW / crankRadS(rpm) / CRANK_M;
}

/** Everything at the pedals' cadence `rpm` with `loads` switched on. */
export function point(loads: Loads, rpm: number): PedalPoint {
  checkCadence(rpm);
  const speed = crankRadS(rpm) * GEAR;
  const current = currentA(GENERATOR, speed, loadOhm(loads));
  const volts = terminalV(GENERATOR, speed, current);
  const each: Partial<Record<Load, number>> = {};
  for (const [name, ohm] of Object.entries(loadOhms(loads)) as [Load, number][]) each[name] = volts ** 2 / ohm;
  const shaftW = shaftNm(GENERATOR, speed, current) * speed;
  const crankW = shaftW / DRIVE;
  const loadsW = Object.values(each).reduce((sum, w) => sum + w, 0);
  return {
    cadence_rpm: rpm,
    emf_v: emfV(GENERATOR, speed),
    volts,
    current_a: current,
    heater_w: each.heater ?? 0,
    bulb_w: each.bulb ?? 0,
    led_w: each.led ?? 0,
    loads_w: loadsW,
    copper_w: current ** 2 * GENERATOR.resistance_ohm,
    friction_w: speed > 0 ? GENERATOR.friction_nm * speed : 0,
    drive_w: crankW - shaftW,
    crank_w: crankW,
    crank_nm: rpm === 0 ? 0 : crankW / crankRadS(rpm),
    pedal_n: pedalForceN(crankW, rpm),
    efficiency: crankW > 0 ? loadsW / crankW : 0,
    lamp_share: (volts / LAMP_V) ** 2,
  };
}

/** The cadence at which a rider giving `crankW` turns the pedals, at most `MOST_RPM`. */
export function cadenceFor(loads: Loads, crankW: number): number {
  const speed = speedFor(GENERATOR, loadOhm(loads), crankW * DRIVE);
  return Math.min(MOST_RPM, ((speed / GEAR) * 60) / (2 * Math.PI));
}

/** The cadence at which the terminals stand at `volts`; `null` with nothing on or past `MOST_RPM`. */
export function cadenceAtVolts(loads: Loads, volts: number): number | null {
  if (!(finite(volts) && volts >= 0)) throw new Error("a voltage is naught or more");
  const ohm = loadOhm(loads);
  if (ohm === null) return null;
  const speed = (volts * (1 + GENERATOR.resistance_ohm / ohm)) / GENERATOR.k_v_s;
  const rpm = ((speed / GEAR) * 60) / (2 * Math.PI);
  return rpm <= MOST_RPM ? rpm : null;
}

/** Who keeps `crankW` up: the labourer a shift, the fit adult or the cyclist an hour, or nobody for long. */
export function keepsUp(crankW: number): Rider | "nobody" {
  const within = crankW * (1 - 1e-9);
  if (within <= RIDERS.labourer[0]) return "labourer";
  if (within <= FIT_MOST_W) return "fit";
  return within <= RIDERS.cyclist[0] ? "cyclist" : "nobody";
}

/** `C = m·c`. */
export function heatCapacityJK(cup: Cup): number {
  return cup.water_kg * WATER_J_KG_K;
}

/** `Q = m·c·(100 °C − T₀)`. */
export function heatJ(cup: Cup): number {
  return heatCapacityJK(cup) * (BOIL_C - cup.start_c);
}

/** `τ = m·c/hA`. */
export function tauS(cup: Cup): number {
  return heatCapacityJK(cup) / LOSS_W_K;
}

function checkHeat(heatW: number): void {
  if (!(finite(heatW) && heatW >= 0)) throw new Error("a heater's power is naught or more");
}

function checkWater(c: number): void {
  if (!(finite(c) && c >= 0 && c <= BOIL_C)) throw new Error(`the water is at 0 to ${BOIL_C} °C`);
}

/** `T_∞ = T_R + P/hA`. */
export function hottestC(heatW: number): number {
  checkHeat(heatW);
  return ROOM_C + heatW / LOSS_W_K;
}

/** `T(t) = T_∞ + (T − T_∞)·e^(−t/τ)`, held at the boil once it gets there. */
export function temperatureC(cup: Cup, fromC: number, heatW: number, tS: number): number {
  checkWater(fromC);
  if (!(finite(tS) && tS >= 0)) throw new Error("a time is naught or more");
  if (fromC >= BOIL_C) return BOIL_C;
  const settle = hottestC(heatW);
  return Math.min(BOIL_C, settle + (fromC - settle) * Math.exp(-tS / tauS(cup)));
}

/** `t = τ·ln((T_∞ − T)/(T_∞ − 100 °C))`; `null` where it never boils. */
export function boilS(cup: Cup, fromC: number, heatW: number): number | null {
  checkWater(fromC);
  if (fromC >= BOIL_C) return 0;
  const settle = hottestC(heatW);
  if (settle <= BOIL_C) return null;
  return tauS(cup) * Math.log((settle - fromC) / (settle - BOIL_C));
}

/** The food for `crankW` at the pedals over `tS`, in kilocalories. */
export function foodKcal(crankW: number, tS: number): number {
  if (!(finite(crankW) && crankW >= 0 && finite(tS) && tS >= 0))
    throw new Error("a power and a time are naught or more");
  return (crankW * tS) / MUSCLE / KCAL_J;
}

/** What `energyJ` costs from the socket, in Rappen. */
export function socketRp(energyJ: number): number {
  if (!(finite(energyJ) && energyJ >= 0)) throw new Error("an energy is naught or more");
  return (energyJ / KWH_J) * PRICE_RP_KWH;
}

/** How long `rider` takes to boil the cup with the heater alone. */
export function riderBoilS(cup: Cup, rider: Rider): number | null {
  const heater: Loads = { heater: true, bulb: false, led: false };
  const p = point(heater, cadenceFor(heater, RIDERS[rider][0]));
  return boilS(cup, cup.start_c, p.heater_w);
}

/** How long a kettle of `KETTLE_W` takes to boil the cup. */
export function kettleS(cup: Cup): number {
  return tauS(cup) * Math.log((hottestC(KETTLE_W) - cup.start_c) / (hottestC(KETTLE_W) - BOIL_C));
}

/** The page's numbers for `cup` and `loads` at `rpm`. */
export function figures(cup: Cup, loads: Loads, rpm: number): PedalFigures {
  checkCup(cup);
  const p = point(loads, rpm);
  const boil = loads.heater ? boilS(cup, cup.start_c, p.heater_w) : null;
  const householdW = (HOUSEHOLD_KWH * 1000) / YEAR_H;
  return {
    point: p,
    keeps_up: keepsUp(p.crank_w),
    heat_j: heatJ(cup),
    tau_s: tauS(cup),
    hottest_c: loads.heater ? hottestC(p.heater_w) : null,
    boil_s: boil,
    food_kcal: boil === null ? null : foodKcal(p.crank_w, boil),
    heater_j: boil === null ? null : p.heater_w * boil,
    socket_rp: socketRp(heatJ(cup)),
    kettle_s: kettleS(cup),
    riders_boil_s: {
      labourer: riderBoilS(cup, "labourer"),
      fit: riderBoilS(cup, "fit"),
      cyclist: riderBoilS(cup, "cyclist"),
    },
    rated_rpm: cadenceAtVolts(loads, LAMP_V),
    hour_kcal: foodKcal(p.crank_w, 3600.0),
    kwh_hours: p.loads_w > 0 ? KWH_J / p.loads_w / 3600 : null,
    hour_rp: socketRp(p.loads_w * 3600),
    household_riders: p.loads_w > 0 ? householdW / p.loads_w : null,
  };
}
