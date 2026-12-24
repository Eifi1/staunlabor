/**
 * Power kept in a wheel, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/flywheel_store.py` — what a spinning ring of a material
 * holds, how much of a train's stop it takes, how fast it lets the train go again, and where the
 * energy is at every moment — held to it by `simulate.test.ts`.
 *
 * Why here: the train brakes and leaves while the reader changes the ring under it. A change to the
 * model is made in Python first.
 */

export type Material = "steel" | "aluminium" | "maraging" | "carbon";
/** Tensile strength, Pa, and density, kg/m³. */
export const MATERIALS: Readonly<Record<Material, readonly [strength: number, density: number]>> = {
  steel: [505e6, 8000],
  aluminium: [572e6, 2810],
  maraging: [2450e6, 8200],
  carbon: [1240e6, 1580],
};

export const RING_SHAPE = 0.5;
export const ROUND_TRIP = 0.85;
export const ONE_WAY = Math.sqrt(ROUND_TRIP);
export const BRAKE_M_S2 = 1.0;
export const STAND_S = 4.0;
export const ROLL_S = 3.0;
export const WALL = 0.1;
export const LEAST_RING_KG = 10.0;
export const MOST_RING_KG = 1000.0;
export const LEAST_RADIUS_M = 0.3;
export const MOST_RADIUS_M = 1.0;
export const LEAST_TENSION = 0.1;
export const MOST_TENSION = 1.0;
export const LEAST_TRAIN_T = 20.0;
export const MOST_TRAIN_T = 400.0;
export const LEAST_KMH = 10.0;
export const MOST_KMH = 100.0;

/** The engine's `Setup`: what the ring is of, its mass and radius, the share of the strength the
 *  tension may reach, and the train's mass, t, and speed, km/h. */
export interface Setup {
  material: Material;
  ring_kg: number;
  radius_m: number;
  tension: number;
  train_t: number;
  speed_kmh: number;
}

/** The engine's `FlywheelFigures`; energies in J. */
export interface FlywheelFigures {
  train_j: number;
  offered_j: number;
  room_j: number;
  stored_j: number;
  taken: number;
  strain: number;
  rim_m_s: number;
  rpm: number;
  burst_rpm: number;
  burst_j_kg: number;
  needed_kg: number;
  back_kmh: number;
  length_m: number;
}

/** The engine's `Moment`: the train's speed and way, and where its energy is, J. */
export interface Moment {
  speed_m_s: number;
  way_m: number;
  moving_j: number;
  wheel_j: number;
  brakes_j: number;
  lost_j: number;
}

/** Whether a word names one of the materials. */
export const isMaterial = (word: string): word is Material => Object.hasOwn(MATERIALS, word);

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const within = (v: number, least: number, most: number) => v >= least && v <= most;
  if (!isMaterial(s.material)) throw new RangeError(`the ring is of one of ${Object.keys(MATERIALS).join(", ")}`);
  if (!within(s.ring_kg, LEAST_RING_KG, MOST_RING_KG))
    throw new RangeError(`the ring weighs ${LEAST_RING_KG} to ${MOST_RING_KG} kg`);
  if (!within(s.radius_m, LEAST_RADIUS_M, MOST_RADIUS_M))
    throw new RangeError(`the ring's radius is ${LEAST_RADIUS_M} to ${MOST_RADIUS_M} m`);
  if (!within(s.tension, LEAST_TENSION, MOST_TENSION))
    throw new RangeError(`the tension may reach ${LEAST_TENSION} to ${MOST_TENSION} of the strength`);
  if (!within(s.train_t, LEAST_TRAIN_T, MOST_TRAIN_T))
    throw new RangeError(`the train weighs ${LEAST_TRAIN_T} to ${MOST_TRAIN_T} t`);
  if (!within(s.speed_kmh, LEAST_KMH, MOST_KMH))
    throw new RangeError(`the train runs at ${LEAST_KMH} to ${MOST_KMH} km/h`);
}

/** `σ/(2ρ)`: what a kilogram of a thin ring holds as it tears, J/kg. */
export function burstPerKg(material: Material): number {
  const [strength, density] = MATERIALS[material];
  return (RING_SHAPE * strength) / density;
}

/** `v` of `E = ½·m·v²`, m/s. */
export const rimSpeed = (energy_j: number, ring_kg: number) => Math.sqrt((2 * energy_j) / ring_kg);

/** Turns a minute of a rim at `rim_m_s`. */
export const rpm = (rim_m_s: number, radius_m: number) => ((rim_m_s / radius_m) * 60) / (2 * Math.PI);

/** The page's numbers for one stop and start. */
export function figures(s: Setup): FlywheelFigures {
  checkSetup(s);
  const density = MATERIALS[s.material][1];
  const speed = s.speed_kmh / 3.6;
  const train = 0.5 * s.train_t * 1000 * speed ** 2;
  const offered = ONE_WAY * train;
  const burst = burstPerKg(s.material);
  const room = s.tension * burst * s.ring_kg;
  const stored = Math.min(offered, room);
  const rim = rimSpeed(stored, s.ring_kg);
  return {
    train_j: train,
    offered_j: offered,
    room_j: room,
    stored_j: stored,
    taken: stored / offered,
    strain: stored / (burst * s.ring_kg),
    rim_m_s: rim,
    rpm: rpm(rim, s.radius_m),
    burst_rpm: rpm(Math.sqrt(2 * burst), s.radius_m),
    burst_j_kg: burst,
    needed_kg: offered / (s.tension * burst),
    back_kmh: 3.6 * Math.sqrt((2 * ONE_WAY * stored) / (s.train_t * 1000)),
    length_m: s.ring_kg / (density * 2 * Math.PI * s.radius_m * WALL * s.radius_m),
  };
}

/** One run: braking, standing, leaving, rolling on, s. */
export const roundSeconds = (s: Setup) => (s.speed_kmh + figures(s).back_kmh) / 3.6 / BRAKE_M_S2 + STAND_S + ROLL_S;

/** Where the train and its energy are `t` seconds after it began to brake. */
export function moment(s: Setup, t: number): Moment {
  if (!(t >= 0)) throw new RangeError("the time runs from naught on");
  const f = figures(s);
  const first = s.speed_kmh / 3.6;
  const mass = s.train_t * 1000;
  const braking = first / BRAKE_M_S2;
  const stop = first ** 2 / (2 * BRAKE_M_S2);
  if (t < braking) {
    const speed = first - BRAKE_M_S2 * t;
    const moving = 0.5 * mass * speed ** 2;
    const given = f.train_j - moving;
    const wheel = Math.min(ONE_WAY * given, f.room_j);
    const used = wheel / ONE_WAY;
    const way = first * t - 0.5 * BRAKE_M_S2 * t ** 2;
    return {
      speed_m_s: speed,
      way_m: way,
      moving_j: moving,
      wheel_j: wheel,
      brakes_j: given - used,
      lost_j: used - wheel,
    };
  }
  const brakes = f.train_j - f.stored_j / ONE_WAY;
  const last = f.back_kmh / 3.6;
  const since = Math.max(0, t - braking - STAND_S);
  const leaving = last / BRAKE_M_S2;
  const speed = Math.min(last, BRAKE_M_S2 * since);
  const moving = 0.5 * mass * speed ** 2;
  const wheel = Math.max(0, f.stored_j - moving / ONE_WAY);
  return {
    speed_m_s: speed,
    way_m: stop + 0.5 * BRAKE_M_S2 * Math.min(since, leaving) ** 2 + last * Math.max(0, since - leaving),
    moving_j: moving,
    wheel_j: wheel,
    brakes_j: brakes,
    lost_j: f.train_j - moving - wheel - brakes,
  };
}
