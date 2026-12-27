/**
 * The first number pulls, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/anchoring.py` — the
 * wheel's number, the pull in a reader's own answers, two groups of invented people shown another number each, and the changes of
 * 236 students — held to it by `simulate.test.ts`.
 *
 * Why here: a reader's answers never leave the browser, and a slider moved answers at once. The generator (Mulberry32) works on
 * 32-bit integers, so a seed gives the same numbers here as in the engine. There is no route; a change is made in Python first.
 */

/** The questions of the page's own try, each asking for a per cent, and what is true, rounded. */
export const TRUTHS = { africa: 28, forest: 32, bones: 51, north: 67 };
/** The low and the high number of 1974, and the estimates of the group that saw each. */
export const WHEEL = [10, 65, 25, 45];
/** The die: how many took part, how far the asked price moved for one euro more on it, and that figure's standard error. */
export const DIE = [316, 0.019, 0.061];
/** How many students answered twice. */
export const STUDENTS = 236;
/** The number's distance from one's own estimate, per cent of it, and the mean change of the estimate for three questions each. */
const CHANGES: readonly (readonly [number, readonly number[]])[] = [
  [-80, [-33.43, -24.14, -20.96]],
  [-60, [-24.45, -25, -24.67]],
  [-40, [-16.13, -17.65, -17.06]],
  [-20, [-4.45, -5.8, -7.33]],
  [20, [11.49, 12.59, 8.6]],
  [40, [14.32, 23.85, 25.87]],
  [60, [35.03, 25.21, 34.04]],
  [80, [34.62, 41.38, 24.7]],
];
export const SIDES = ["both", "above", "below"] as const;
export type Side = (typeof SIDES)[number];

/** The invented people's own estimates: a bell curve's middle and spread, cut to 0 to 100. */
export const OWN_MIDDLE = 34;
const OWN_SPREAD = 15;
/** The page's sliders. */
export const LOW_MOST = 40;
export const HIGH_LEAST = 60;
export const PULL_MOST = 90;
export const PEOPLE_LEAST = 10;
export const PEOPLE_MOST = 500;
/** The bars the answers are counted in, from 0 to 100. */
export const BINS = 20;

/** The seed, how many are in each group, the low and the high number, and the pull, %. */
export interface Setup {
  seed: number;
  people: number;
  low: number;
  high: number;
  pull_pct: number;
}

/** What a reader said to one question: before the number, the number, after it. */
export interface Row {
  first: number;
  number: number;
  second: number;
}

/** One group's answers counted in bars, and their median. */
export interface Group {
  bars: number[];
  median: number;
}

/** Both groups, the pull their medians show, and what they lead back to without a number (null outside 0 to 100). */
export interface Groups {
  low: Group;
  high: Group;
  index: number;
  unprompted: number | null;
}

/** One distance of the students' table: the number's distance, the mean change, and the change as a share of the distance. */
export interface Step {
  distance: number;
  change: number;
  share: number;
}

/** The students' table on one side or both, and the mean size of all changes there. */
export interface Measured {
  steps: Step[];
  mean: number;
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Where the wheel stops for the question counted from 0: 0 to 100, each as likely as any other. */
export function wheel(seed: number, question: number): number {
  return Math.floor(101 * draw(seed, question));
}

/** The pull in a reader's rows, as a share; null if every number was the first estimate. */
export function ownPull(rows: readonly Row[]): number | null {
  const fits = (value: number) => value >= 0 && value <= 100;
  if (!rows.every(({ first, number, second }) => fits(first) && fits(number) && fits(second)))
    throw new RangeError("estimates and numbers of 0 to 100");
  const ways = rows.reduce((sum, { first, number }) => sum + (number - first) ** 2, 0);
  if (ways === 0) return null;
  return rows.reduce((sum, { first, number, second }) => sum + (second - first) * (number - first), 0) / ways;
}

/** The estimate a number would leave as it is, by the straight line through both groups; null outside 0 to 100. */
function unprompted(low: number, medianLow: number, pull: number): number | null {
  if (pull >= 1) return null;
  const own = (medianLow - pull * low) / (1 - pull);
  return own >= 0 && own <= 100 ? own : null;
}

function group({ seed, people, pull_pct }: Setup, which: number, number: number): Group {
  const answers: number[] = [];
  for (let person = 0; person < people; person++) {
    const at = 2 * (2 * person + which);
    // Box and Muller's way from two even draws to one of a bell curve.
    const far = Math.sqrt(-2 * Math.log(1 - draw(seed, at)));
    const drawn = OWN_MIDDLE + OWN_SPREAD * far * Math.cos(2 * Math.PI * draw(seed, at + 1));
    const own = Math.min(100, Math.max(0, drawn));
    answers.push(own + (pull_pct / 100) * (number - own));
  }
  answers.sort((a, b) => a - b);
  const bars = new Array<number>(BINS).fill(0);
  for (const value of answers) bars[Math.min(BINS - 1, Math.floor((value * BINS) / 100))] += 1;
  const half = Math.floor(people / 2);
  return { bars, median: people % 2 ? answers[half] : (answers[half - 1] + answers[half]) / 2 };
}

/** Two groups of invented people, one shown the low number, the other the high one. */
export function groups(setup: Setup): Groups {
  const { people, low, high, pull_pct } = setup;
  if (!(low >= 0 && low <= LOW_MOST && high >= HIGH_LEAST && high <= 100))
    throw new RangeError(`a low number of 0 to ${LOW_MOST} and a high one of ${HIGH_LEAST} to 100`);
  if (!(pull_pct >= 0 && pull_pct <= PULL_MOST)) throw new RangeError(`a pull of 0 to ${PULL_MOST} per cent`);
  if (!(people >= PEOPLE_LEAST && people <= PEOPLE_MOST && Number.isInteger(people)))
    throw new RangeError(`${PEOPLE_LEAST} to ${PEOPLE_MOST} people a group`);
  const [first, second] = [group(setup, 0, low), group(setup, 1, high)];
  const index = (second.median - first.median) / (high - low);
  return { low: first, high: second, index, unprompted: unprompted(low, first.median, index) };
}

/** The students' changes for numbers above their estimate, below it, or both. */
export function measured(side: Side): Measured {
  const steps = CHANGES.filter(([distance]) => side === "both" || distance > 0 === (side === "above")).map(
    ([distance, changes]) => {
      const change = changes.reduce((sum, value) => sum + value, 0) / changes.length;
      return { distance, change, share: change / distance };
    },
  );
  return { steps, mean: steps.reduce((sum, { change }) => sum + Math.abs(change), 0) / steps.length };
}
