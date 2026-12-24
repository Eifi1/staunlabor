/**
 * The train that floats on current, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/inductrack_levitation.py` — the lift and
 * the drag of a Halbach array over shorted coils at a steady speed, the height at
 * which the lift is the weight, and the current in a coil anywhere along the
 * array — held to it by `simulate.test.ts`.
 *
 * Why here: the picture follows the speed at 60 frames a second. A change to the
 * model is made in Python first.
 */

export const MU0 = 4e-7 * Math.PI;
export const G = 9.80665;
export const FIELD_T = 1.0;
export const AREA_M2 = 2.0;
export const WHEEL_M = 0.03;
export const MOST_KMH = 500.0;
export const AIR_W = 8e6;

/** The engine's `Setup`: the car's mass, the time in which a coil's current falls to 37 %, a wave of the magnets. */
export interface Setup {
  mass_t: number;
  decay_ms: number;
  wave_m: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [number, number, number, string][] = [
    [s.mass_t, 10, 100, "the car's mass, t"],
    [s.decay_ms, 10, 200, "the current's decay, ms"],
    [s.wave_m, 0.2, 0.8, "the magnets' wave, m"],
  ];
  for (const [value, low, high, what] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(`${what}, is ${low} to ${high}`);
  }
}

function checkSpeed(speedKmh: number): void {
  if (!(speedKmh >= 0 && speedKmh <= MOST_KMH)) throw new Error(`the train runs at naught to ${MOST_KMH} km/h`);
}

const wavenumber = (s: Setup) => (2 * Math.PI) / s.wave_m;
const transitionMS = (s: Setup) => 1000 / (wavenumber(s) * s.decay_ms);

function limitN(s: Setup, gapM: number): number {
  return ((AREA_M2 * FIELD_T ** 2) / MU0) * Math.exp(-2 * wavenumber(s) * gapM);
}

export function currentShare(s: Setup, speedKmh: number, xM: number): number {
  checkSetup(s);
  checkSpeed(speedKmh);
  if (speedKmh === 0) return 0;
  const behind = transitionMS(s) / (speedKmh / 3.6);
  const phase = wavenumber(s) * xM;
  return (behind * Math.cos(phase) - Math.sin(phase)) / (1 + behind ** 2);
}

/** The engine's `MaglevFigures`. */
export interface MaglevFigures {
  transition_kmh: number;
  liftoff_kmh: number | null;
  most_t: number;
  lift_share: number;
  lift_n: number;
  carried: number;
  floats: boolean;
  gap_cm: number;
  top_cm: number | null;
  drag_n: number;
  air_n: number;
  power_kw: number;
  hump_n: number;
  hump_kmh: number;
  bounce_hz: number | null;
}

function humpOf(s: Setup, liftoff: number | null, transition: number): [number, number] {
  const at = liftoff === null ? transition : Math.min(liftoff, transition);
  return [(limitN(s, WHEEL_M) * at * transition) / (at ** 2 + transition ** 2), at];
}

export function figures(s: Setup, speedKmh: number): MaglevFigures {
  checkSetup(s);
  checkSpeed(speedKmh);
  const v = speedKmh / 3.6;
  const k = wavenumber(s);
  const transition = transitionMS(s);
  const weight = 1000 * s.mass_t * G;
  const most = limitN(s, WHEEL_M);
  const share = v ** 2 / (v ** 2 + transition ** 2);
  const can = most > weight;
  const liftoff = can ? transition / Math.sqrt(most / weight - 1) : null;
  const floats = most * share > weight;
  const lift = floats ? weight : most * share;
  const gap = WHEEL_M + (floats ? Math.log((most * share) / weight) / (2 * k) : 0);
  const drag = v > 0 ? (lift * transition) / v : 0;
  const [hump, humpAt] = humpOf(s, liftoff, transition);
  return {
    transition_kmh: 3.6 * transition,
    liftoff_kmh: liftoff === null ? null : 3.6 * liftoff,
    most_t: most / G / 1000,
    lift_share: share,
    lift_n: lift,
    carried: lift / weight,
    floats,
    gap_cm: 100 * gap,
    top_cm: can ? 100 * (WHEEL_M + Math.log(most / weight) / (2 * k)) : null,
    drag_n: drag,
    air_n: (AIR_W * (speedKmh / MOST_KMH) ** 2) / (MOST_KMH / 3.6),
    power_kw: (drag * v) / 1000,
    hump_n: hump,
    hump_kmh: 3.6 * humpAt,
    bounce_hz: floats ? Math.sqrt(2 * k * G) / (2 * Math.PI) : null,
  };
}
