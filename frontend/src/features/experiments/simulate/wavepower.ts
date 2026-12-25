/**
 * Power from the swell, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/wave_power_buoy.py` —
 * what a metre of crest carries, the buoy that goes up and down in the wave, what its generator takes, the brake that takes
 * most — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders while the buoy swings. The page's start comes with the defaults. A change to the
 * model is made in Python first.
 */

export const RHO = 1025.0;
export const G = 9.81;
export const WIDE_M = 10.0;
export const AREA_M2 = (Math.PI * WIDE_M ** 2) / 4;
export const ALONG_M = (2 * WIDE_M) / (3 * Math.PI);
export const MOST_SWING_M = 3.0;
export const HEIGHT_M: readonly [number, number] = [0.5, 5.0];
export const PERIOD_S: readonly [number, number] = [6.0, 12.0];
export const DRAFT_M: readonly [number, number] = [3.0, 35.0];
export const BRAKE: readonly [number, number] = [10.0, 2500.0];

/** The engine's `Buoy`: the wave's height, m, and period, s, the buoy's draught, m, and the brake, kN for each m/s. */
export interface Buoy {
  height_m: number;
  period_s: number;
  draft_m: number;
  brake: number;
}

/** The engine's `BuoyFigures`: kW and m of crest, periods in s, the push in kN, `waves` and `best_brake` in kN for each m/s. */
export interface BuoyFigures {
  flux_kw: number;
  length_m: number;
  own_s: number;
  tuned_m: number;
  push_kn: number;
  waves: number;
  swing_m: number;
  /** How long after the wave, as a share of a period. */
  late: number;
  within: boolean;
  power_kw: number;
  capture_m: number;
  most_m: number;
  best_brake: number;
}

const { PI, sqrt, exp, hypot, atan2, cos, max } = Math;

function check(buoy: Buoy): void {
  const bounds: [number, readonly [number, number], string][] = [
    [buoy.height_m, HEIGHT_M, "the wave is 0.5 to 5 m high"],
    [buoy.period_s, PERIOD_S, "a wave takes 6 to 12 s"],
    [buoy.draft_m, DRAFT_M, "the buoy reaches 3 to 35 m deep"],
    [buoy.brake, BRAKE, "the brake is 10 to 2500 kN for each m/s"],
  ];
  for (const [value, [low, high], says] of bounds) {
    if (!(low <= value && value <= high)) throw new Error(says);
  }
}

export function figures(buoy: Buoy): BuoyFigures {
  check(buoy);
  const omega = (2 * PI) / buoy.period_s;
  const k = omega ** 2 / G;
  const fluxKw = (RHO * G ** 2 * buoy.height_m ** 2 * buoy.period_s) / (32 * PI) / 1000;
  const push = (RHO * G * AREA_M2 * exp(-k * buoy.draft_m) * buoy.height_m) / 2 / 1000;
  const waves = (k * push ** 2) / (8 * fluxKw);
  // What the buoy's inertia and the water's lift leave over when they do not cancel.
  const stiff = (RHO * G * AREA_M2) / 1000;
  const mass = (RHO * AREA_M2 * (buoy.draft_m + ALONG_M)) / 1000;
  const over = omega * mass - stiff / omega;
  const speed = push / hypot(waves + buoy.brake, over);
  const powerKw = (buoy.brake * speed ** 2) / 2;
  const swing = speed / omega;
  // The brake that just keeps the buoy within its way, if it needs one.
  const room = (push / (omega * MOST_SWING_M)) ** 2 - over ** 2;
  const holding = room > 0 ? sqrt(room) - waves : 0;
  return {
    flux_kw: fluxKw,
    length_m: (2 * PI) / k,
    own_s: 2 * PI * sqrt((buoy.draft_m + ALONG_M) / G),
    tuned_m: 1 / k - ALONG_M,
    push_kn: push,
    waves,
    swing_m: swing,
    late: 0.25 + atan2(over, waves + buoy.brake) / (2 * PI),
    within: swing <= MOST_SWING_M * (1 + 1e-9),
    power_kw: powerKw,
    capture_m: powerKw / fluxKw,
    most_m: 1 / k,
    best_brake: max(hypot(waves, over), holding),
  };
}

/** The water's height at the buoy's place without the buoy, and the buoy's, m from rest, `t` seconds after a crest. */
export function heights(buoy: Buoy, t: number): [number, number] {
  if (!Number.isFinite(t)) throw new Error("a moment is a number of seconds");
  const shown = figures(buoy);
  const turn = (2 * PI * t) / buoy.period_s;
  return [(buoy.height_m / 2) * cos(turn), shown.swing_m * cos(turn - 2 * PI * shown.late)];
}
