/**
 * The rocket in stages, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rocket_stages.py` — the rocket
 * equation burn by burn, the empty stages dropped or kept, the Saturn V of
 * Apollo 11 and the largest payload that reaches an orbit — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the payload, the tanks and the exhaust, and the
 * rocket, its speed and the chart follow at once. Closed forms, no time loop.
 * A change to the model is made in Python first.
 */

export const ORBIT_KM_S = 9.4;
export const MOON_KM_S = 12.6;
export const G0 = 9.80665;
export const POUND_T = 0.00045359237;
export const LAUNCH_T = 100.0;
export const ROCKETS = ["model", "saturn"] as const;
export const TANKS = ["drop", "keep"] as const;
export const STAGES_MOST = 4;
export const STRUCTURE_LEAST = 0.03;
export const STRUCTURE_MOST = 0.25;
export const PAYLOAD_LEAST = 0.001;
export const PAYLOAD_MOST = 0.2;
export const EXHAUST_LEAST = 2.0;
export const EXHAUST_MOST = 5.0;
export const SATURN_STAGES = [
  [4660140.0, 374985.0, 263.0],
  [962812.0, 112314.0, 424.0],
  [225904.0, 40984.0, 424.0],
] as const;
export const SATURN_PAYLOAD_LB = 100736.0;

/** The engine's `Rocket`: which one, what becomes of its empty tanks, and the page's own rocket's make-up. */
export interface Rocket {
  rocket: (typeof ROCKETS)[number];
  tanks: (typeof TANKS)[number];
  stages: number;
  structure: number;
  payload: number;
  exhaust_km_s: number;
}

/** The engine's `Stage`: fuel burnt and what is left of it empty, in t, its exhaust speed in km/s. */
export interface Stage {
  fuel_t: number;
  empty_t: number;
  exhaust_km_s: number;
}

/** The engine's `StagingFigures`. */
export interface StagingFigures {
  launch_t: number;
  fuel_t: number;
  empty_t: number;
  payload_t: number;
  dropped_t: number;
  speeds_km_s: number[];
  total_km_s: number;
  kept_km_s: number;
  over_km_s: number;
}

/** The engine's `Moment`. */
export interface Moment {
  stage: number;
  left: number;
  speed_km_s: number;
  mass_t: number;
}

const within = (value: number, least: number, most: number) =>
  Number.isFinite(value) && value >= least && value <= most;

/** The engine's `Rocket.__post_init__`: the same bounds, the same refusals. */
export function checkRocket(r: Rocket): void {
  if (!ROCKETS.includes(r.rocket)) throw new Error("the rocket is the page's own or the Saturn V");
  if (!TANKS.includes(r.tanks)) throw new Error("empty tanks are dropped or kept");
  if (!Number.isInteger(r.stages) || !within(r.stages, 1, STAGES_MOST)) {
    throw new Error(`a rocket has 1 to ${STAGES_MOST} stages`);
  }
  if (!within(r.structure, STRUCTURE_LEAST, STRUCTURE_MOST)) {
    throw new Error(`tank and engines are ${STRUCTURE_LEAST} to ${STRUCTURE_MOST} of a stage`);
  }
  if (!within(r.payload, PAYLOAD_LEAST, PAYLOAD_MOST)) {
    throw new Error(`the payload is ${PAYLOAD_LEAST} to ${PAYLOAD_MOST} of the rocket`);
  }
  if (!within(r.exhaust_km_s, EXHAUST_LEAST, EXHAUST_MOST)) {
    throw new Error(`the exhaust leaves at ${EXHAUST_LEAST} to ${EXHAUST_MOST} km/s`);
  }
}

function burn(massT: number, fuelT: number, exhaustKmS: number): number {
  if (!(Number.isFinite(massT) && fuelT >= 0 && fuelT < massT)) throw new Error("a rocket burns less than it weighs");
  return exhaustKmS * Math.log(massT / (massT - fuelT));
}

export function stagesOf(r: Rocket): Stage[] {
  checkRocket(r);
  if (r.rocket === "saturn") {
    return SATURN_STAGES.map(([fuel, empty, impulse]) => ({
      fuel_t: fuel * POUND_T,
      empty_t: empty * POUND_T,
      exhaust_km_s: (impulse * G0) / 1000,
    }));
  }
  const carried = r.payload ** (1 / r.stages);
  return Array.from({ length: r.stages }, (_, k) => {
    const own = LAUNCH_T * carried ** k * (1 - carried);
    return { fuel_t: own * (1 - r.structure), empty_t: own * r.structure, exhaust_km_s: r.exhaust_km_s };
  });
}

export function payloadT(r: Rocket): number {
  return r.rocket === "saturn" ? SATURN_PAYLOAD_LB * POUND_T : LAUNCH_T * r.payload;
}

const sum = (values: number[]) => values.reduce((all, value) => all + value, 0);

export function moment(r: Rocket, burnt: number): Moment {
  const stages = stagesOf(r);
  if (!within(burnt, 0, stages.length)) throw new Error("burnt runs from 0 to the number of stages");
  const now = Math.min(stages.length - 1, Math.floor(burnt));
  let mass = sum(stages.map((s) => s.fuel_t + s.empty_t)) + payloadT(r);
  let speed = 0;
  for (const s of stages.slice(0, now)) {
    speed += burn(mass, s.fuel_t, s.exhaust_km_s);
    mass -= s.fuel_t + (r.tanks === "drop" ? s.empty_t : 0);
  }
  const part = burnt - now;
  const fuel = stages[now].fuel_t * part;
  speed += burn(mass, fuel, stages[now].exhaust_km_s);
  return { stage: now, left: 1 - part, speed_km_s: speed, mass_t: mass - fuel };
}

export function mostPayload(stages: number, structure: number, exhaustKmS: number, goalKmS = ORBIT_KM_S): number {
  if (stages === Infinity) return Math.exp(-goalKmS / (exhaustKmS * (1 - structure)));
  const carried = (Math.exp(-goalKmS / (stages * exhaustKmS)) - structure) / (1 - structure);
  return Math.max(0, carried) ** stages;
}

export function figures(r: Rocket): StagingFigures {
  const stages = stagesOf(r);
  const fuel = sum(stages.map((s) => s.fuel_t));
  const empty = sum(stages.map((s) => s.empty_t));
  const payload = payloadT(r);
  const launch = fuel + empty + payload;
  let kept = 0;
  let mass = launch;
  for (const s of stages) {
    kept += burn(mass, s.fuel_t, s.exhaust_km_s);
    mass -= s.fuel_t;
  }
  const speeds = stages.map((_, k) => moment(r, k + 1).speed_km_s);
  const total = speeds[speeds.length - 1];
  return {
    launch_t: launch,
    fuel_t: fuel,
    empty_t: empty,
    payload_t: payload,
    dropped_t: r.tanks === "drop" ? sum(stages.slice(0, -1).map((s) => s.empty_t)) : 0,
    speeds_km_s: speeds,
    total_km_s: total,
    kept_km_s: kept,
    over_km_s: total - ORBIT_KM_S,
  };
}
