/**
 * Speeding up or climbing, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/somatogravic_illusion.py` (the pull of gravity and inertia together, the lean
 * felt on top of the true pitch and its delay, and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the flight is the reader's, and every move of a slider is worked out anew. A change to the model is made in
 * Python first.
 */

import { G } from "./constants";

const NOTICED_MS2 = 0.2;
const ALL_FASTER_MS2 = 1.1;
const ALL_SLOWER_MS2 = -1.7;
const FADED_DEG = 1.0;

/** The engine's `Flight`. */
export interface Flight {
  accel_ms2: number;
  pitch_deg: number;
  push_s: number;
  tau_s: number;
  view: "none" | "horizon";
}

/** The engine's `FalseclimbFigures`. */
export interface FalseclimbFigures {
  vector_deg: number;
  strength_g: number;
  surplus_ms2: number;
  climb_deg: number | null;
  felt_end_deg: number;
  fades_s: number;
  gained_ms: number;
  noticed: "none" | "some" | "all";
}

const within = (value: number, low: number, high: number) => value >= low && value <= high;
const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The engine's `Flight.__post_init__`: the same bounds, the same refusals. */
function checkFlight(flight: Flight): void {
  if (!within(flight.accel_ms2, -20, 45)) throw new RangeError("the aircraft speeds up by -20 to 45 m/s²");
  if (!within(flight.pitch_deg, -45, 45)) throw new RangeError("the nose stands within 45 degrees of the horizon");
  if (!within(flight.push_s, 0.5, 60)) throw new RangeError("the push lasts 0.5 to 60 s");
  if (!within(flight.tau_s, 0.1, 30)) throw new RangeError("the feeling's delay is 0.1 to 30 s");
  if (flight.view !== "none" && flight.view !== "horizon") throw new RangeError("there is the horizon to see, or none");
}

const surplusMs2 = (flight: Flight) => flight.accel_ms2 + G * Math.sin(radians(flight.pitch_deg));

/** `ψ`: where the nose seems to stand by the pull alone, for a push along the cabin and a true pitch. */
export function vectorDeg(surplus: number, pitchDeg: number): number {
  return degrees(Math.atan2(surplus, G * Math.cos(radians(pitchDeg))));
}

/** `λ`: the lean felt on top of the true pitch, `t` seconds after the push set in. */
export function leanAtDeg(flight: Flight, t: number): number {
  checkFlight(flight);
  if (!(t >= 0 && t < Infinity)) throw new RangeError("the time runs from the start of the push");
  if (flight.view === "horizon") return 0;
  const whole = vectorDeg(surplusMs2(flight), flight.pitch_deg) - flight.pitch_deg;
  const built = whole * -Math.expm1(-Math.min(t, flight.push_s) / flight.tau_s);
  return built * Math.exp(-Math.max(0, t - flight.push_s) / flight.tau_s);
}

/** The page's numbers for one flight. */
export function figures(flight: Flight): FalseclimbFigures {
  const lean = leanAtDeg(flight, flight.push_s);
  const [a, surplus] = [flight.accel_ms2, surplusMs2(flight)];
  const across = G * Math.cos(radians(flight.pitch_deg));
  const everyone = a >= ALL_FASTER_MS2 || a <= ALL_SLOWER_MS2;
  return {
    vector_deg: vectorDeg(surplus, flight.pitch_deg),
    strength_g: Math.hypot(surplus, across) / G,
    surplus_ms2: surplus,
    climb_deg: Math.abs(surplus) <= G ? degrees(Math.asin(surplus / G)) : null,
    felt_end_deg: flight.pitch_deg + lean,
    fades_s: flight.tau_s * Math.log(Math.max(1, Math.abs(lean) / FADED_DEG)),
    gained_ms: a * flight.push_s,
    noticed: everyone ? "all" : Math.abs(a) > NOTICED_MS2 ? "some" : "none",
  };
}
