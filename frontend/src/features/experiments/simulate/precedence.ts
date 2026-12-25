/**
 * The first sound wins, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/precedence_effect.py` — what two loudspeakers saying the same are heard as, the second a
 * little later — held to it by `simulate.test.ts`.
 *
 * Why here: the picture and the sentences follow the sliders at once. A change to the model is made in Python first.
 */

import { erf } from "./hermann";

type Points = readonly (readonly [number, number])[];

const SOUND_M_S = 343;
export const DELAY_MS: [number, number] = [1, 200];
export const LEVEL_DB: [number, number] = [-10, 15];
export const SPEED: [number, number] = [3.5, 7.4];
/** Up to here the first loudspeaker alone is heard, ms. */
export const ONE_MS = 30;
/** Delay, ms, and the level, dB, at which the second loudspeaker sounds as loud as the first (Haas, figure 7). */
export const EQUAL_DB: [number, number][] = [
  [1, 4],
  [2.5, 8],
  [5, 10],
  [30, 10],
  [40, 8],
  [50, 6],
];
/** Level, dB, and critical delay, ms (Haas, figure 12); at `SILENT_DB` there is none. */
const CRITICAL_DB: Points = [
  [-6, 175],
  [-3, 108],
  [0, 68],
  [10, 60],
];
const SILENT_DB = -10;
/** Syllables a second and critical delay, ms (Haas, figure 11). */
const CRITICAL_SPEED: Points = [
  [3.5, 92],
  [5.3, 68],
  [7.4, 40],
];
const CRITICAL_MS = 68;
const WIDTH = 0.3;

/** What is heard: the first alone, both as loud, the second just to be made out, or an echo that disturbs. */
export type Kind = "one" | "both" | "edge" | "echo";

/** The engine's `Echo`: the second loudspeaker's delay, ms, its level against the first, dB, and the syllables a second. */
export interface Echo {
  delay_ms: number;
  level_db: number;
  speed: number;
}

/** The engine's `Figures`. */
export interface EchoFigures {
  kind: Kind;
  detour_m: number;
  louder_db: number;
  lag: number;
  disturbed: number;
  critical_ms: number | null;
  equal_db: number | null;
}

function checkEcho(echo: Echo): void {
  const bounds: [keyof Echo, [number, number]][] = [
    ["delay_ms", DELAY_MS],
    ["level_db", LEVEL_DB],
    ["speed", SPEED],
  ];
  for (const [name, [low, high]] of bounds) {
    const value = echo[name];
    if (!(value >= low && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** The straight lines through `points`, level beyond their ends. */
function between(points: Points, x: number): number {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i += 1) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return points[points.length - 1][1];
}

/** One over the critical delay, 1/ms; naught where no echo disturbs. */
function hurryOf(echo: Echo): number {
  const inverse = CRITICAL_DB.map(([level, ms]) => [level, 1 / ms] as const);
  const byLevel = between([[SILENT_DB, 0], ...inverse], echo.level_db);
  return (byLevel * CRITICAL_MS) / between(CRITICAL_SPEED, echo.speed);
}

function kindOf(echo: Echo, ratio: number, equal: number): Kind {
  // A whisker of room: 68 times one over 68 may fall a rounding short of one.
  if (ratio >= 1 - 1e-9) return "echo";
  if (echo.level_db >= equal) return "both";
  return echo.delay_ms <= ONE_MS ? "one" : "edge";
}

/** What two loudspeakers saying the same are heard as. */
export function figures(echo: Echo): EchoFigures {
  checkEcho(echo);
  const hurry = hurryOf(echo);
  const ratio = echo.delay_ms * hurry;
  // Beyond Haas's last delay this stays at his last level: that chooses the kind, but is not given as measured.
  const equal = between(EQUAL_DB, echo.delay_ms);
  return {
    kind: kindOf(echo, ratio, equal),
    detour_m: (SOUND_M_S * echo.delay_ms) / 1000,
    louder_db: 10 * Math.log10(1 + 10 ** (echo.level_db / 10)),
    lag: (echo.delay_ms * echo.speed) / 1000,
    disturbed: (1 + erf((ratio - 1) / (WIDTH * Math.SQRT2))) / 2,
    critical_ms: hurry * DELAY_MS[1] >= 1 ? 1 / hurry : null,
    equal_db: echo.delay_ms <= EQUAL_DB[EQUAL_DB.length - 1][0] ? equal : null,
  };
}
