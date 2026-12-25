/**
 * Braking until the tank is empty, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/powered_descent.py` — free fall, full thrust and a held speed in closed form, the
 * planned flight leg by leg, the flight by hand step by step, the height the brake needs and the last moment for it —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader sets the plan or holds the engine's switch, and the drawing follows at once. A change to the model
 * is made in Python first.
 */

export const MOON_G = 1.625;
export const G0 = 9.80665;
export const SPECIFIC_S = 305.0;
export const EXHAUST_M_S = SPECIFIC_S * G0;
export const DRY_KG = 7020.0;
export const LEGS_M_S = 3.048;
export const END_M_S = 1.0;
export const LOWEST_M = 10.0;
export const HIGHEST_M = 500.0;
export const SLOWEST_M_S = 1.0;
export const FASTEST_M_S = 20.0;
export const WEAKEST_KN = 15.0;
export const STRONGEST_KN = 45.0;
export const LEAST_KG = 50.0;
export const MOST_KG = 1000.0;
export const LONGEST_STEP_S = 0.1;
export const HALVINGS = 60;

/** The engine's `Lander`: its start's height and speed downwards, its full thrust and what is in its tank. */
export interface Lander {
  height_m: number;
  speed_m_s: number;
  thrust_kn: number;
  fuel_kg: number;
}

/** The engine's `State`: the speed counts downwards. */
export interface State {
  t_s: number;
  height_m: number;
  speed_m_s: number;
  fuel_kg: number;
}

export type Engine = "off" | "full" | "hold";

/** The engine's `Leg`: a stretch of the flight with the engine in one way. */
export interface Leg {
  engine: Engine;
  start: State;
  lasts_s: number;
}

/** The engine's `Landing`: what a flight came to. */
export interface Landing {
  touch_m_s: number;
  soft: boolean;
  flight_s: number;
  used_kg: number;
  paid_m_s: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && lo <= x && x <= hi;

/** The engine's `Lander.__post_init__`: the same bounds, the same refusals. */
function checkLander(l: Lander): void {
  if (!within(l.height_m, LOWEST_M, HIGHEST_M)) throw new Error(`the lander starts ${LOWEST_M} to ${HIGHEST_M} m up`);
  if (!within(l.speed_m_s, SLOWEST_M_S, FASTEST_M_S))
    throw new Error(`it comes down at ${SLOWEST_M_S} to ${FASTEST_M_S} m/s`);
  if (!within(l.thrust_kn, WEAKEST_KN, STRONGEST_KN))
    throw new Error(`the engine pushes with ${WEAKEST_KN} to ${STRONGEST_KN} kN`);
  if (!within(l.fuel_kg, LEAST_KG, MOST_KG)) throw new Error(`the tank holds ${LEAST_KG} to ${MOST_KG} kg`);
}

export function begin(lander: Lander): State {
  checkLander(lander);
  return { t_s: 0, height_m: lander.height_m, speed_m_s: lander.speed_m_s, fuel_kg: lander.fuel_kg };
}

function after(lander: Lander, leg: Leg, t: number): State {
  const s = leg.start;
  const mass = DRY_KG + s.fuel_kg;
  if (leg.engine === "hold") {
    const fuel = Math.max(0, mass * Math.exp((-MOON_G * t) / EXHAUST_M_S) - DRY_KG);
    return { t_s: s.t_s + t, height_m: s.height_m - s.speed_m_s * t, speed_m_s: s.speed_m_s, fuel_kg: fuel };
  }
  const speed = s.speed_m_s + MOON_G * t;
  const fallen = s.speed_m_s * t + (MOON_G * t * t) / 2;
  if (leg.engine === "off" || t <= 0) {
    return { t_s: s.t_s + t, height_m: s.height_m - fallen, speed_m_s: speed, fuel_kg: s.fuel_kg };
  }
  const flow = (lander.thrust_kn * 1000) / EXHAUST_M_S;
  const left = mass - flow * t;
  const gained = EXHAUST_M_S * Math.log(mass / left);
  const lifted = EXHAUST_M_S * t - (left / flow) * gained;
  return {
    t_s: s.t_s + t,
    height_m: s.height_m - fallen + lifted,
    speed_m_s: speed - gained,
    fuel_kg: Math.max(0, s.fuel_kg - flow * t),
  };
}

function when(lander: Lander, leg: Leg, reached: "height_m" | "speed_m_s", level: number): number {
  let low = 0;
  let high = leg.lasts_s;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (low + high) / 2;
    if (after(lander, leg, mid)[reached] <= level) high = mid;
    else low = mid;
  }
  return high;
}

function burnFrom(lander: Lander, start: State): Leg {
  const lasts_s = (start.fuel_kg * EXHAUST_M_S) / (lander.thrust_kn * 1000);
  const whole: Leg = { engine: "full", start, lasts_s };
  if (after(lander, whole, lasts_s).speed_m_s > END_M_S) return whole;
  return { engine: "full", start, lasts_s: when(lander, whole, "speed_m_s", END_M_S) };
}

const fallS = (state: State, metres: number) =>
  (Math.sqrt(state.speed_m_s ** 2 + 2 * MOON_G * metres) - state.speed_m_s) / MOON_G;

export function fly(lander: Lander, ignitionM: number): Leg[] {
  if (!within(ignitionM, 0, HIGHEST_M)) {
    throw new Error(`the engine is lit between the ground and ${HIGHEST_M} m`);
  }
  let now = begin(lander);
  const legs: Leg[] = [];
  if (ignitionM < now.height_m) {
    const fall: Leg = { engine: "off", start: now, lasts_s: fallS(now, now.height_m - ignitionM) };
    legs.push(fall);
    now = after(lander, fall, fall.lasts_s);
    if (ignitionM === 0) return legs;
  }
  const burn = burnFrom(lander, now);
  const braked = after(lander, burn, burn.lasts_s);
  if (braked.height_m <= 0) {
    return [...legs, { engine: "full", start: now, lasts_s: when(lander, burn, "height_m", 0) }];
  }
  legs.push(burn);
  now = braked;
  if (now.speed_m_s <= END_M_S + 1e-9 && now.fuel_kg > 0) {
    const tankS = (EXHAUST_M_S / MOON_G) * Math.log((DRY_KG + now.fuel_kg) / DRY_KG);
    const hold: Leg = { engine: "hold", start: now, lasts_s: Math.min(tankS, now.height_m / now.speed_m_s) };
    legs.push(hold);
    if (hold.lasts_s < tankS) return legs;
    now = { ...after(lander, hold, tankS), fuel_kg: 0 };
  }
  legs.push({ engine: "off", start: now, lasts_s: fallS(now, now.height_m) });
  return legs;
}

export function moment(lander: Lander, legs: Leg[], t: number): { engine: Engine; state: State } {
  const last = legs[legs.length - 1];
  for (const leg of legs) {
    if (leg !== last && t < leg.start.t_s + leg.lasts_s) {
      return { engine: leg.engine, state: after(lander, leg, Math.max(0, t - leg.start.t_s)) };
    }
  }
  const end = after(lander, last, Math.min(last.lasts_s, Math.max(0, t - last.start.t_s)));
  return { engine: last.engine, state: { ...end, height_m: Math.max(0, end.height_m) } };
}

export function step(lander: Lander, state: State, on: boolean, dt: number): State {
  if (!within(dt, 0, LONGEST_STEP_S)) throw new Error(`a step by hand lasts up to ${LONGEST_STEP_S} s`);
  if (state.height_m <= 0) return state;
  const burning = on && state.fuel_kg > 0;
  const tankS = (state.fuel_kg * EXHAUST_M_S) / (lander.thrust_kn * 1000);
  const leg: Leg = { engine: burning ? "full" : "off", start: state, lasts_s: burning ? Math.min(dt, tankS) : dt };
  const end = after(lander, leg, leg.lasts_s);
  if (end.height_m <= 0) return { ...after(lander, leg, when(lander, leg, "height_m", 0)), height_m: 0 };
  if (leg.lasts_s < dt) return step(lander, { ...end, fuel_kg: 0 }, false, dt - leg.lasts_s);
  return end;
}

export function brakingM(lander: Lander, speedMS: number): number | null {
  if (!(Number.isFinite(speedMS) && speedMS >= END_M_S)) throw new Error(`it brakes from ${END_M_S} m/s or more`);
  const burn = burnFrom(lander, { t_s: 0, height_m: 0, speed_m_s: speedMS, fuel_kg: lander.fuel_kg });
  const end = after(lander, burn, burn.lasts_s);
  return end.speed_m_s <= END_M_S + 1e-9 ? -end.height_m : null;
}

export function latestM(lander: Lander): number | null {
  checkLander(lander);
  const enough = (height: number) => {
    const needed = brakingM(lander, Math.sqrt(lander.speed_m_s ** 2 + 2 * MOON_G * (lander.height_m - height)));
    return needed !== null && needed <= height;
  };
  if (!enough(lander.height_m)) return null;
  let low = 0;
  let high = lander.height_m;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (low + high) / 2;
    if (enough(mid)) high = mid;
    else low = mid;
  }
  return high;
}

/** Where the engine must be lit for the softest landing: the last moment, or, where no brake gets down to 1 m/s, the
 *  height between an empty tank in the air and a ground that comes too soon. */
export function gentlestM(lander: Lander): number {
  const latest = latestM(lander);
  if (latest !== null) return latest;
  const dry = (height: number) => planned(lander, height).used_kg >= lander.fuel_kg - 1e-9;
  if (!dry(lander.height_m)) return lander.height_m;
  let low = 0;
  let high = lander.height_m;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (low + high) / 2;
    if (dry(mid)) high = mid;
    else low = mid;
  }
  return high;
}

export function laterM(lander: Lander, ignitionM: number, lateS: number): number {
  if (!(ignitionM >= 0 && ignitionM <= lander.height_m && lateS >= 0)) {
    throw new Error("it falls past a height below the start, and later than there");
  }
  const speed = Math.sqrt(lander.speed_m_s ** 2 + 2 * MOON_G * (lander.height_m - ignitionM));
  return Math.max(0, ignitionM - speed * lateS - (MOON_G * lateS ** 2) / 2);
}

export function landing(lander: Lander, end: State): Landing {
  const mass = DRY_KG + lander.fuel_kg;
  const used = lander.fuel_kg - end.fuel_kg;
  return {
    touch_m_s: end.speed_m_s,
    soft: end.speed_m_s <= LEGS_M_S,
    flight_s: end.t_s,
    used_kg: used,
    paid_m_s: EXHAUST_M_S * Math.log(mass / (mass - used)),
  };
}

export function planned(lander: Lander, ignitionM: number): Landing {
  return landing(lander, moment(lander, fly(lander, ignitionM), Number.POSITIVE_INFINITY).state);
}

export function hoverKgS(lander: Lander): number {
  return ((DRY_KG + lander.fuel_kg) * MOON_G) / EXHAUST_M_S;
}
