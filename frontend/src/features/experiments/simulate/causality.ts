/**
 * Did it push, in the browser: a port of `backend/staunlabor/domain/experiments/causal_launch.py`: the study's judgements, the model fitted to them,
 * the film's two balls and the reader's own limit; held to it by `simulate.test.ts`.
 *
 * Why here: the balls move with the frames and the sliders answer at once. Closed forms, no time loop. A change to the model is made in Python first.
 */

const SPEED_CM_S = 9;
export const WAY_CM = 4.5;
export const BALL_CM = 1.5;
export const WAITS_MS = [0, 33, 67, 100, 133, 200, 267] as const;
export const ANGLES_DEG = [0, 7.5, 15, 22.5, 30, 45, 60] as const;
export const WAIT_MS = [0, 270] as const;
export const ANGLE_DEG = [0, 60] as const;
export const GROUPS = [2, 25, 75] as const;
/** A limit is told only if at most this share of coin-toss runs fits its own best limit as well. */
const GUESSED_MOST = 0.1;

/** Percent judged "caused" by group: a row for each angle, a column for each wait. */
export const JUDGED: Readonly<Record<number, readonly (readonly number[])[]>> = {
  2: [
    [94, 91, 91, 78, 53, 50, 47],
    [88, 91, 81, 53, 44, 41, 31],
    [88, 78, 81, 53, 31, 31, 31],
    [84, 78, 63, 50, 38, 19, 28],
    [81, 63, 59, 41, 38, 31, 19],
    [69, 63, 59, 28, 19, 16, 9],
    [63, 63, 56, 28, 19, 13, 9],
  ],
  25: [
    [96, 91, 71, 47, 52, 41, 32],
    [75, 61, 47, 19, 44, 19, 16],
    [61, 56, 41, 22, 25, 13, 9],
    [56, 69, 56, 25, 13, 3, 6],
    [56, 63, 31, 16, 13, 6, 16],
    [47, 31, 34, 13, 10, 9, 3],
    [50, 44, 25, 13, 13, 3, 6],
  ],
  75: [
    [96, 84, 72, 52, 31, 28, 16],
    [63, 75, 47, 32, 28, 16, 3],
    [63, 44, 22, 13, 19, 13, 9],
    [38, 32, 22, 25, 6, 6, 16],
    [48, 31, 6, 6, 13, 17, 13],
    [31, 28, 13, 6, 9, 16, 13],
    [20, 19, 9, 9, 9, 9, 6],
  ],
};

/** The engine's `Fit`. */
interface Fit {
  floor: number;
  start: number;
  wait_ms: number;
  angle_deg: number;
}

const FITS: Readonly<Record<number, Fit>> = {
  2: { floor: 0.157, start: 2.35, wait_ms: 60, angle_deg: 26.7 },
  25: { floor: 0.061, start: 1.45, wait_ms: 64.5, angle_deg: 26.8 },
  75: { floor: 0.112, start: 1.89, wait_ms: 45, angle_deg: 10.4 },
};

/** The engine's `Setup`: the wait after the touch, the angle between the two ways, the group by its share of direct pushes. */
export interface Setup {
  wait_ms: number;
  angle_deg: number;
  group: number;
}

/** The engine's `Figures`. */
export interface LaunchFigures {
  share: number;
  judged: number | null;
  limit_ms: number | null;
  behind_cm: number;
  lacking: number;
}

/** The engine's `Places`. */
export interface Places {
  blue_cm: number;
  red_cm: number;
  red_up_cm: number;
}

/** The engine's `OwnLimit`. */
export interface OwnLimit {
  above_ms: number | null;
  below_ms: number | null;
  fitting: number;
  guessed: number;
  clear: boolean;
}

/** One of the reader's answers: how long the red ball waited, and whether he saw a push. */
export interface Answer {
  wait_ms: number;
  pushed: boolean;
}

const between = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!between(s.wait_ms, WAIT_MS)) throw new Error("the red ball waits 0 to 270 ms");
  if (!between(s.angle_deg, ANGLE_DEG)) throw new Error("the red ball leaves at 0 to 60 degrees");
  if (!(s.group in FITS)) throw new Error("the groups saw 2, 25 or 75 percent direct pushes");
}

export function share(s: Setup): number {
  checkSetup(s);
  const fit = FITS[s.group];
  const odds = fit.start - s.wait_ms / fit.wait_ms - s.angle_deg / fit.angle_deg;
  return fit.floor + (1 - fit.floor) / (1 + Math.exp(-odds));
}

function limitMs(s: Setup): number | null {
  const fit = FITS[s.group];
  const limit = fit.wait_ms * (fit.start - s.angle_deg / fit.angle_deg - Math.log((0.5 - fit.floor) / 0.5));
  return limit >= 0 ? limit : null;
}

function judged(s: Setup): number | null {
  const row = (ANGLES_DEG as readonly number[]).indexOf(s.angle_deg);
  const column = (WAITS_MS as readonly number[]).indexOf(s.wait_ms);
  return row < 0 || column < 0 ? null : JUDGED[s.group][row][column] / 100;
}

export function figures(s: Setup): LaunchFigures {
  return {
    share: share(s),
    judged: judged(s),
    limit_ms: limitMs(s),
    behind_cm: (SPEED_CM_S * s.wait_ms) / 1000,
    lacking: 2 * Math.sin(radians(s.angle_deg) / 2),
  };
}

/** How long the film runs, s. */
export function filmS(s: Setup): number {
  checkSetup(s);
  return (2 * WAY_CM) / SPEED_CM_S + s.wait_ms / 1000;
}

/** The film at `t` seconds; still before its start and after its end. */
export function places(s: Setup, t: number): Places {
  checkSetup(s);
  if (!Number.isFinite(t)) throw new Error("the time is a number");
  const blue = Math.min(WAY_CM, Math.max(0, SPEED_CM_S * t));
  const red = Math.min(WAY_CM, Math.max(0, SPEED_CM_S * (t - s.wait_ms / 1000) - WAY_CM));
  const angle = radians(s.angle_deg);
  return { blue_cm: blue - WAY_CM - BALL_CM, red_cm: red * Math.cos(angle), red_up_cm: red * Math.sin(angle) };
}

/** Runs of tosses so far: how many more pushes than not, the most that was at any limit passed, and their share. */
type Runs = Map<string, { lead: number; most: number; chance: number }>;

function add(runs: Runs, lead: number, most: number, chance: number): void {
  const key = `${lead},${most}`;
  runs.set(key, { lead, most, chance: (runs.get(key)?.chance ?? 0) + chance });
}

/** The engine's `_guessed`: in what share of runs a coin tossed for each film leaves a best limit that fits at least `fitting` answers. */
function guessedShare(answers: readonly Answer[], fitting: number): number {
  let runs: Runs = new Map([["0,0", { lead: 0, most: 0, chance: 1 }]]);
  for (const wait of WAITS_MS) {
    for (const answer of answers) {
      if (answer.wait_ms !== wait) continue;
      const tossed: Runs = new Map();
      for (const { lead, most, chance } of runs.values()) {
        add(tossed, lead + 1, most, chance / 2);
        add(tossed, lead - 1, most, chance / 2);
      }
      runs = tossed;
    }
    const passed: Runs = new Map();
    for (const { lead, most, chance } of runs.values()) add(passed, lead, Math.max(most, lead), chance);
    runs = passed;
  }
  let share = 0;
  for (const { lead, most, chance } of runs.values()) {
    if ((answers.length - lead) / 2 + most >= fitting) share += chance;
  }
  return share;
}

/** The limit that contradicts the fewest answers; where several do equally well, the stretch from the lowest to the highest. Not `clear` where guessing does as well too often. */
export function ownLimit(answers: readonly Answer[]): OwnLimit {
  const place = (wait_ms: number) => (WAITS_MS as readonly number[]).indexOf(wait_ms);
  if (!answers.length || answers.some((a) => place(a.wait_ms) < 0)) throw new Error("answers to the study's waits");
  const against = Array.from(
    { length: WAITS_MS.length + 1 },
    (_, k) => answers.filter((a) => a.pushed !== place(a.wait_ms) < k).length,
  );
  const fewest = Math.min(...against);
  const first = against.indexOf(fewest);
  const last = against.lastIndexOf(fewest);
  const fitting = answers.length - fewest;
  const guessed = guessedShare(answers, fitting);
  return {
    above_ms: first > 0 ? WAITS_MS[first - 1] : null,
    below_ms: last < WAITS_MS.length ? WAITS_MS[last] : null,
    fitting,
    guessed,
    clear: guessed <= GUESSED_MOST,
  };
}
