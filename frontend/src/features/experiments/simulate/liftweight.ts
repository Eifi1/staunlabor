/**
 * The lift lifts itself, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/elevator_counterweight.py` — what the motor takes or gives back, the hardest ride with a
 * counterweight, the grip of the groove and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: every slider changes the drawing at once, and the lift rides at 60 frames a second. Closed forms, no time loop. The
 * page's start comes with the defaults. A change to the model is made in Python first.
 */

export type Way = "up" | "down";

export const G = 9.80665;
export const RATED_KG = 800;
export const CAR_KG = 1000;
export const TRAVEL_M = 25;
export const SPEED_M_S = 1;
export const FRICTION = 0.1;
export const EFFICIENCY = 0.8;
export const START_G = 0.1;
export const MU = 0.1;
export const GROOVE_RAD = (40 * Math.PI) / 180;
export const WRAP_RAD = Math.PI - Math.atan((1150 - 560) / 700);
export const GRIP = Math.exp((MU / Math.sin(GROOVE_RAD / 2)) * WRAP_RAD);
export const START = (1 + START_G) / (1 - START_G);
export const LOAD_KG: readonly [number, number] = [0, RATED_KG];
export const WEIGHT_KG: readonly [number, number] = [0, 1800];

/** The engine's `Ride`: the people in the car, kg, the counterweight, kg, and which way. */
export interface Ride {
  load_kg: number;
  weight_kg: number;
  way: Way;
}

/** The engine's `RideFigures`. */
export interface RideFigures {
  pull_kg: number;
  power_w: number | null;
  ride_wh: number | null;
  round_wh: number | null;
  drum_w: number;
  worst_w: number;
  ratio: number | null;
  holds: boolean;
  lightest_kg: number;
  heaviest_kg: number;
}

/** The engine's `Ride.__post_init__`: the same bounds, the same refusals. */
function checkRide(ride: Ride): void {
  if (ride.way !== "up" && ride.way !== "down") throw new Error("the ride goes up or down");
  const bounds: [number, readonly [number, number], string][] = [
    [ride.load_kg, LOAD_KG, "the load is 0 to 800 kg"],
    [ride.weight_kg, WEIGHT_KG, "the counterweight is 0 to 1800 kg"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(message);
  }
}

/** What the motor takes while `pullKg` more go up than down; below naught it gives back. */
function motorW(pullKg: number): number {
  const shaft = (pullKg + FRICTION * RATED_KG) * G * SPEED_M_S;
  return shaft > 0 ? shaft / EFFICIENCY : shaft * EFFICIENCY;
}

/** The most any ride takes with this counterweight. */
export function worstW(weightKg: number): number {
  return Math.max(motorW(CAR_KG + RATED_KG - weightKg), motorW(weightKg - CAR_KG));
}

/** The page's numbers for one ride. */
export function figures(ride: Ride): RideFigures {
  checkRide(ride);
  const car = CAR_KG + ride.load_kg;
  const pull = car - ride.weight_kg;
  const up = ride.way === "up";
  const power = motorW(up ? pull : -pull);
  const back = motorW(up ? -pull : pull);
  const ratio = ride.weight_kg === 0 ? null : (Math.max(car, ride.weight_kg) / Math.min(car, ride.weight_kg)) * START;
  const holds = ratio !== null && ratio <= GRIP;
  const hours = TRAVEL_M / SPEED_M_S / 3600;
  return {
    pull_kg: pull,
    power_w: holds ? power : null,
    ride_wh: holds ? power * hours : null,
    round_wh: holds ? (power + back) * hours : null,
    drum_w: motorW(up ? car : -car),
    worst_w: worstW(ride.weight_kg),
    ratio,
    holds,
    lightest_kg: (car * START) / GRIP,
    heaviest_kg: (car * GRIP) / START,
  };
}
