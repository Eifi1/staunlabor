/**
 * Why the flag flaps, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/flapping_flag.py` — the
 * wind from which on a bulge grows, how fast it runs, beats and grows, what pushes it out, its height over the time — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the reader moves the wind while the flag flaps. The page's start comes with the defaults. A change to the model is
 * made in Python first.
 */

const AIR = 1.2;
export type Sheet = "paper" | "film" | "thick" | "cotton";
export const SHEETS: Record<Sheet, readonly [number, number]> = {
  paper: [3.4e-4, 80.0],
  film: [0.48e-3, 140.0],
  thick: [3.0e-3, 250.0],
  cotton: [9.77e-6, 138.0],
};
export const WIND_MS: readonly [number, number] = [0.0, 20.0];
export const LENGTH_CM: readonly [number, number] = [10.0, 40.0];
export const MASS_G: readonly [number, number] = [40.0, 400.0];
const START = 0.01;
const TOP = 0.12;

/** The engine's `Flag`. */
export interface Flag {
  wind_ms: number;
  length_cm: number;
  mass_g: number;
  sheet: Sheet;
}

/** The engine's `FlagFigures`: the threshold wind, m/s, the least push for 1 of the stiffness's pull, the bulges' speed, m/s, and
 *  beat, Hz, and how fast a bulge grows or swells and shrinks, 1/s. */
export interface FlagFigures {
  threshold_ms: number;
  least: number;
  wave_ms: number;
  beat_hz: number;
  grow: number;
  sway: number;
}

const { PI, sqrt, max, min, cos, cosh } = Math;

function check(flag: Flag): void {
  const bounds: [number, readonly [number, number], string][] = [
    [flag.wind_ms, WIND_MS, "the wind blows at 0 to 20 m/s"],
    [flag.length_cm, LENGTH_CM, "the flag is 10 to 40 cm long"],
    [flag.mass_g, MASS_G, "the sheet weighs 40 to 400 g per square metre"],
  ];
  for (const [value, [low, high], says] of bounds) {
    if (!(low <= value && value <= high)) throw new Error(says);
  }
  if (!Object.hasOwn(SHEETS, flag.sheet)) throw new Error("the flag is of paper, film, thick or cotton");
}

/** The page's numbers for this flag in this wind. */
export function figures(flag: Flag): FlagFigures {
  check(flag);
  const [stiff] = SHEETS[flag.sheet];
  const mass = flag.mass_g / 1000;
  const wind = flag.wind_ms;
  const k = (2 * PI) / (flag.length_cm / 100);
  const threshold = k * sqrt(stiff * (1 / mass + k / (2 * AIR)));
  // The air that swings with the sheet, and its share of all that swings.
  const air = (2 * AIR) / k;
  const wave = (wind * air) / (mass + air);
  const underRoot = (stiff * k ** 4 - ((mass * air) / (mass + air)) * (wind * k) ** 2) / (mass + air);
  return {
    threshold_ms: threshold,
    least: (wind / threshold) ** 2,
    wave_ms: wave,
    beat_hz: (wave * k) / (2 * PI),
    grow: sqrt(max(0, -underRoot)),
    sway: sqrt(max(0, underRoot)),
  };
}

/** What pushes a bulge out that runs at `share` of the wind's speed, for 1 of the stiffness's pull: the air, the inertia. */
export function push(flag: Flag, share: number): [number, number] {
  check(flag);
  if (!(share >= 0 && share <= 1)) throw new Error("the bulge runs at naught to the wind's own speed");
  const [stiff] = SHEETS[flag.sheet];
  const k = (2 * PI) / (flag.length_cm / 100);
  const pull = stiff * k ** 4;
  const air = (2 * AIR * k * (flag.wind_ms * (1 - share)) ** 2) / pull;
  return [air, ((flag.mass_g / 1000) * (k * flag.wind_ms * share) ** 2) / pull];
}

/** The bulge's height `t` seconds after the start, in flag lengths. */
export function bulge(shown: FlagFigures, t: number): number {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("time is counted from the first bulge");
  if (shown.grow === 0) return START * cos(shown.sway * t);
  // Beyond this exponent the height is far over the top, and cosh would overflow.
  return min(TOP, START * cosh(min(shown.grow * t, 20)));
}
