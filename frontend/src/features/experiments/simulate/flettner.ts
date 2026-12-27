/**
 * The ship that sails with cylinders, in the browser: a line-for-line port of the engine's `flettner_rotor.py`, held to it
 * by `simulate/cases` (`simulate.test.ts`). The page asks this file, not a route: every slider step is one speed looked for
 * by halving, and the chart asks for one at each of its turns a minute. What the model is, where its numbers come from and
 * what it leaves out stands in the engine's docstring.
 */
import { copysign, degrees, radians } from "./python";

const AIR_KG_M3 = 1.225;
const ACROSS_M = 2.8;
const HEIGHT_M = 15;
const ROTORS = 2;
const TRIAL_KN = 7.85;
const TRIAL_HP = 134;
const EFFICIENCY = 0.5;
export const ROTOR_TRIAL_HP = 33.4;
export const KNOT_M_S = 1852 / 3600;
export const HP_W = 735.49875;
const LIFT = [-0.0046, 0.1145, -0.9817, 3.1309, -0.1039] as const;
const DRAG = [-0.0017, 0.0464, -0.4424, 1.7243, -1.641] as const;
const DRAG_STILL = 0.6375;
const POWER = [0.0001, -0.0004, 0.0143, -0.0168, 0.0234] as const;
export const LARGEST_RATIO = 5;
const FASTEST_M_S = 20;
const HALVINGS = 50;
const LEAST_N = 1e-6;
export const WIND_M_S = [2, 12] as const;
export const WIND_DEG = [0, 180] as const;
export const TURNS_MIN = [-150, 150] as const;

type State = "rotors" | "drag" | "held";

/** The engine's `Trip`: the wind and where it comes from (0 ahead, 180 astern), and the rotors' turns a minute. */
export interface Trip {
  wind_m_s: number;
  wind_deg: number;
  turns_min: number;
}

/** The engine's `Push`: the wind felt, the spin ratio, and the forces on both rotors. */
interface Push {
  felt_m_s: number;
  felt_deg: number;
  ratio: number | null;
  lift_n: number;
  drag_n: number;
  thrust_n: number;
  side_n: number;
}

/** The engine's `FlettnerFigures`. */
export interface FlettnerFigures {
  state: State;
  speed_kn: number;
  push: Push;
  surface_m_s: number;
  motor_w: number;
  propeller_w: number;
  least_deg: number | null;
}

const within = (v: number, [low, high]: readonly [number, number]) => Number.isFinite(v) && v >= low && v <= high;

/** The engine's `Trip.__post_init__`: the same bounds, the same refusals. */
function checkTrip(t: Trip): void {
  if (!within(t.wind_m_s, WIND_M_S)) throw new Error("the wind blows at 2 to 12 m/s");
  if (!within(t.wind_deg, WIND_DEG)) throw new Error("the wind comes from 0 to 180 degrees off the bow");
  if (!within(t.turns_min, TURNS_MIN)) throw new Error("the rotors turn -150 to 150 times a minute");
}

function surfaceMs(turnsMin: number): number {
  return (Math.PI * ACROSS_M * turnsMin) / 60;
}

const fit = (factors: readonly number[], ratio: number) => factors.reduce((total, f) => (total + f) * ratio, 0);

function coefficients(ratio: number): [number, number, number] {
  const held = Math.min(ratio, LARGEST_RATIO);
  const power = ratio > 0 ? fit(POWER, held) * (ratio / held) ** 3 : 0;
  return [Math.max(0, fit(LIFT, held)), DRAG_STILL + fit(DRAG, held), power];
}

function apparent(wind: number, windDeg: number, speed: number): [number, number] {
  const angle = radians(windDeg);
  const [ahead, athwart] = [wind * Math.cos(angle) + speed, wind * Math.sin(angle)];
  return [Math.hypot(ahead, athwart), degrees(Math.atan2(athwart, ahead))];
}

function areaPush(felt: number): number {
  return 0.5 * AIR_KG_M3 * ROTORS * ACROSS_M * HEIGHT_M * felt ** 2;
}

function push(trip: Trip, speed: number): Push {
  const [felt, angle] = apparent(trip.wind_m_s, trip.wind_deg, speed);
  if (felt === 0) {
    return { felt_m_s: 0, felt_deg: angle, ratio: null, lift_n: 0, drag_n: 0, thrust_n: 0, side_n: 0 };
  }
  const surface = surfaceMs(trip.turns_min);
  const ratio = Math.abs(surface) / felt;
  const [lift, drag] = coefficients(ratio);
  const [liftN, dragN] = [areaPush(felt) * copysign(lift, surface), areaPush(felt) * drag];
  const [sine, cosine] = [Math.sin(radians(angle)), Math.cos(radians(angle))];
  return {
    felt_m_s: felt,
    felt_deg: angle,
    ratio,
    lift_n: liftN,
    drag_n: dragN,
    thrust_n: liftN * sine - dragN * cosine,
    side_n: liftN * cosine + dragN * sine,
  };
}

function propellerW(speedKn: number): number {
  return TRIAL_HP * HP_W * (speedKn / TRIAL_KN) ** 3;
}

function resistanceN(speed: number): number {
  const trial = TRIAL_KN * KNOT_M_S;
  return ((EFFICIENCY * TRIAL_HP * HP_W) / trial) * (speed / trial) ** 2;
}

function sailingMs(trip: Trip): number {
  if (push(trip, 0).thrust_n <= LEAST_N) return 0;
  let [low, high] = [0, FASTEST_M_S];
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (push(trip, middle).thrust_n > resistanceN(middle)) low = middle;
    else high = middle;
  }
  return low;
}

export function figures(trip: Trip): FlettnerFigures {
  checkTrip(trip);
  const speed = sailingMs(trip);
  const at = push(trip, speed);
  const surface = surfaceMs(trip.turns_min);
  const [lift, drag] = coefficients(Math.abs(surface) / trip.wind_m_s);
  const turning: State = surface > 0 ? "rotors" : "drag";
  return {
    state: speed === 0 ? "held" : turning,
    speed_kn: speed / KNOT_M_S,
    push: at,
    surface_m_s: surface,
    motor_w: areaPush(at.felt_m_s) * at.felt_m_s * coefficients(at.ratio ?? 0)[2],
    propeller_w: propellerW(speed / KNOT_M_S),
    least_deg: surface > 0 ? degrees(Math.atan2(drag, lift)) : null,
  };
}
