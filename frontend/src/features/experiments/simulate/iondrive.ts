/**
 * The push like two sheets of paper, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ion_thruster.py` — the ion engine from its voltage and power, the flight in
 * closed form, the moments when the ion ship is as fast as the chemical one and when it draws level, and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the race runs at 60 frames a second and the sliders redraw it at once. No time loop. A change to the model is
 * made in Python first.
 */

export const CHARGE_C = 1.602176634e-19;
export const UNIT_KG = 1.6605390666e-27;
export const XENON_U = 131.29;
export const G0 = 9.80665;
export const BEAM_SHARE = 0.958;
export const USED_SHARE = 0.796;
export const MAKING_V = 221.0;
export const CHEMICAL_N = 110 * 0.45359237 * G0;
export const CHEMICAL_M_S = 312 * G0;
export const SHEET_KG = 0.21 * 0.297 * 0.08;
export const DAY_S = 86_400.0;
export const LOWEST_V = 400.0;
export const HIGHEST_V = 2500.0;
export const WEAKEST_W = 1000.0;
export const STRONGEST_W = 5000.0;
export const LIGHTEST_KG = 300.0;
export const HEAVIEST_KG = 3000.0;
export const LEAST_KG = 50.0;
export const MOST_KG = 600.0;
export const PAST_CATCH = 1.3;
export const SMALL = 1e-3;

/** The engine's `Craft`: the ions' voltage, the engine's power, the ship without its propellant, the xenon. */
export interface Craft {
  voltage_v: number;
  power_w: number;
  ship_kg: number;
  xenon_kg: number;
}

/** What the flight needs of an engine. */
export interface Engine {
  exhaust_m_s: number;
  thrust_n: number;
}

/** A ship after some time. */
export interface Moment {
  speed_m_s: number;
  way_m: number;
  used_kg: number;
}

/** The engine's `Figures`. */
export interface IondriveFigures {
  ion_m_s: number;
  exhaust_m_s: number;
  beam_a: number;
  thrust_n: number;
  sheets: number;
  flow_kg_s: number;
  burn_s: number;
  end_m_s: number;
  chemical_burn_s: number;
  chemical_end_m_s: number;
  level_s: number;
  catch_s: number;
  chemical_need_kg: number;
  race_s: number;
}

export const CHEMICAL: Engine = { exhaust_m_s: CHEMICAL_M_S, thrust_n: CHEMICAL_N };

/** The engine's `Craft.__post_init__`: the same bounds, the same refusals. */
export function checkCraft(craft: Craft): void {
  const bounds: [number, number, number, string][] = [
    [craft.voltage_v, LOWEST_V, HIGHEST_V, "the voltage is 400 to 2500 V"],
    [craft.power_w, WEAKEST_W, STRONGEST_W, "the engine gets 1000 to 5000 W"],
    [craft.ship_kg, LIGHTEST_KG, HEAVIEST_KG, "the ship weighs 300 to 3000 kg"],
    [craft.xenon_kg, LEAST_KG, MOST_KG, "the tank holds 50 to 600 kg"],
  ];
  for (const [value, low, high, what] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(what);
  }
}

function ionSpeedMS(voltage: number): number {
  return Math.sqrt((2 * CHARGE_C * voltage) / (XENON_U * UNIT_KG));
}

function beamA(craft: Craft): number {
  return craft.power_w / (craft.voltage_v + MAKING_V);
}

export function ionEngine(craft: Craft): Engine {
  const speed = ionSpeedMS(craft.voltage_v);
  const ionsKgS = (beamA(craft) * XENON_U * UNIT_KG) / CHARGE_C;
  return { exhaust_m_s: BEAM_SHARE * USED_SHARE * speed, thrust_n: BEAM_SHARE * ionsKgS * speed };
}

function burnS(craft: Craft, engine: Engine): number {
  return (craft.xenon_kg * engine.exhaust_m_s) / engine.thrust_n;
}

function burntWay(x: number): number {
  if (x < SMALL) return x * x * (1 / 2 + x * (1 / 6 + x * (1 / 12 + x * (1 / 20 + x / 30))));
  return x + (1 - x) * Math.log1p(-x);
}

export function moment(craft: Craft, engine: Engine, t: number): Moment {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("the time is naught or more");
  const whole = craft.ship_kg + craft.xenon_kg;
  const emptyAt = burnS(craft, engine);
  const burning = Math.min(t, emptyAt);
  const used = (craft.xenon_kg * burning) / emptyAt;
  const x = used / whole;
  // From naught and not from −0, which would be written "-0".
  const speed = 0 - engine.exhaust_m_s * Math.log1p(-x);
  const way = ((engine.exhaust_m_s * whole * emptyAt) / craft.xenon_kg) * burntWay(x);
  return { speed_m_s: speed, way_m: way + speed * (t - burning), used_kg: used };
}

function levelS(craft: Craft): number {
  const engine = ionEngine(craft);
  const whole = craft.ship_kg + craft.xenon_kg;
  const burnt = -whole * Math.expm1((Math.log(craft.ship_kg / whole) * CHEMICAL_M_S) / engine.exhaust_m_s);
  return (burnt * engine.exhaust_m_s) / engine.thrust_n;
}

function catchS(craft: Craft): number {
  const engine = ionEngine(craft);
  const ahead = (t: number) => moment(craft, engine, t).way_m >= moment(craft, CHEMICAL, t).way_m;
  let low = levelS(craft);
  let high = 2 * low;
  while (!ahead(high)) {
    low = high;
    high = 2 * high;
  }
  for (let k = 0; k < 60; k++) {
    const middle = (low + high) / 2;
    if (ahead(middle)) high = middle;
    else low = middle;
  }
  return high;
}

export function figures(craft: Craft): IondriveFigures {
  checkCraft(craft);
  const engine = ionEngine(craft);
  const emptyAt = burnS(craft, engine);
  const end = moment(craft, engine, emptyAt).speed_m_s;
  const caught = catchS(craft);
  return {
    ion_m_s: ionSpeedMS(craft.voltage_v),
    exhaust_m_s: engine.exhaust_m_s,
    beam_a: beamA(craft),
    thrust_n: engine.thrust_n,
    sheets: engine.thrust_n / (SHEET_KG * G0),
    flow_kg_s: engine.thrust_n / engine.exhaust_m_s,
    burn_s: emptyAt,
    end_m_s: end,
    chemical_burn_s: burnS(craft, CHEMICAL),
    chemical_end_m_s: CHEMICAL_M_S * Math.log((craft.ship_kg + craft.xenon_kg) / craft.ship_kg),
    level_s: levelS(craft),
    catch_s: caught,
    chemical_need_kg: craft.ship_kg * Math.expm1(end / CHEMICAL_M_S),
    race_s: Math.max(emptyAt, PAST_CATCH * caught),
  };
}
